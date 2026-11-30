import json
import os
import random
from collections import Counter
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
os.environ.setdefault("KERAS_HOME", str(PROJECT_ROOT / ".keras-cache"))

import tensorflow as tf
from tensorflow.keras import Model, layers
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint, ReduceLROnPlateau


DEFAULT_TRAIN_DIR = Path(os.getenv("AI_TRAIN_DIR", r"D:\data\train"))
DEFAULT_VALIDATION_DIR = Path(os.getenv("AI_VALIDATION_DIR", r"D:\data\validation"))
DEFAULT_TEST_DIR = os.getenv("AI_TEST_DIR", "").strip()
MODEL_OUTPUT_PATH = Path(os.getenv("AI_MODEL_OUTPUT_PATH", PROJECT_ROOT / "nail disease.h5"))
LABELS_OUTPUT_PATH = Path(os.getenv("AI_LABELS_OUTPUT_PATH", PROJECT_ROOT / "nail_health_labels.json"))
INPUT_SIZE = (224, 224)
BATCH_SIZE = int(os.getenv("AI_BATCH_SIZE", "8"))
INITIAL_EPOCHS = int(os.getenv("AI_INITIAL_EPOCHS", "6"))
FINE_TUNE_EPOCHS = int(os.getenv("AI_FINE_TUNE_EPOCHS", "8"))
UNFREEZE_LAYERS = int(os.getenv("AI_UNFREEZE_LAYERS", "40"))
TEST_SPLIT_RATIO = float(os.getenv("AI_TEST_SPLIT_RATIO", "0.5"))
LABEL_SMOOTHING = float(os.getenv("AI_LABEL_SMOOTHING", "0.0"))
SEED = 42


def ensure_directory(path: Path) -> None:
    if not path.exists():
        raise FileNotFoundError(f"Required dataset directory was not found: {path}")


def count_images(root: Path) -> dict[str, int]:
    counts = {}
    for class_dir in sorted([entry for entry in root.iterdir() if entry.is_dir()]):
        counts[class_dir.name] = len([file for file in class_dir.iterdir() if file.is_file()])
    return counts


def list_image_files(root: Path) -> tuple[list[str], list[int], list[str]]:
    class_dirs = sorted([entry for entry in root.iterdir() if entry.is_dir()])
    class_names = [entry.name for entry in class_dirs]
    label_lookup = {name: index for index, name in enumerate(class_names)}
    image_extensions = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

    file_paths: list[str] = []
    labels: list[int] = []

    for class_dir in class_dirs:
        for file_path in sorted(class_dir.rglob("*")):
            if file_path.is_file() and file_path.suffix.lower() in image_extensions:
                file_paths.append(str(file_path))
                labels.append(label_lookup[class_dir.name])

    return file_paths, labels, class_names


def split_validation_for_test(validation_dir: Path) -> tuple[list[str], list[int], list[str], list[int], list[str]]:
    class_dirs = sorted([entry for entry in validation_dir.iterdir() if entry.is_dir()])
    class_names = [entry.name for entry in class_dirs]
    label_lookup = {name: index for index, name in enumerate(class_names)}
    image_extensions = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

    validation_paths: list[str] = []
    validation_labels: list[int] = []
    test_paths: list[str] = []
    test_labels: list[int] = []

    for class_dir in class_dirs:
        files = [
            file_path for file_path in sorted(class_dir.rglob("*"))
            if file_path.is_file() and file_path.suffix.lower() in image_extensions
        ]

        if len(files) < 2:
            raise ValueError(
                f"Validation class '{class_dir.name}' needs at least 2 images to create validation and test splits."
            )

        shuffled_files = files[:]
        random.Random(f"{SEED}-{class_dir.name}").shuffle(shuffled_files)

        test_count = max(1, int(round(len(shuffled_files) * TEST_SPLIT_RATIO)))
        if test_count >= len(shuffled_files):
            test_count = len(shuffled_files) - 1

        class_test_files = shuffled_files[:test_count]
        class_validation_files = shuffled_files[test_count:]
        label_index = label_lookup[class_dir.name]

        validation_paths.extend([str(path) for path in class_validation_files])
        validation_labels.extend([label_index] * len(class_validation_files))
        test_paths.extend([str(path) for path in class_test_files])
        test_labels.extend([label_index] * len(class_test_files))

    return validation_paths, validation_labels, test_paths, test_labels, class_names


def build_dataset(file_paths: list[str], labels: list[int], class_count: int, shuffle: bool):
    if shuffle:
        pairs = list(zip(file_paths, labels, strict=False))
        random.Random(SEED).shuffle(pairs)
        file_paths = [pair[0] for pair in pairs]
        labels = [pair[1] for pair in pairs]

    path_ds = tf.data.Dataset.from_tensor_slices(file_paths)
    label_ds = tf.data.Dataset.from_tensor_slices(labels)
    dataset = tf.data.Dataset.zip((path_ds, label_ds))

    def load_image(path, label):
        image = tf.io.read_file(path)
        image = tf.io.decode_image(image, channels=3, expand_animations=False)
        image = tf.image.resize(image, INPUT_SIZE)
        image = tf.cast(image, tf.float32)
        label = tf.one_hot(label, depth=class_count)
        return image, label

    dataset = dataset.map(load_image, num_parallel_calls=tf.data.AUTOTUNE)
    dataset = dataset.batch(BATCH_SIZE).prefetch(tf.data.AUTOTUNE)
    return dataset


def build_datasets(train_dir: Path, validation_dir: Path, test_dir: Path | None = None):
    train_paths, train_labels, class_names = list_image_files(train_dir)
    if test_dir is not None:
        validation_paths, validation_labels, validation_class_names = list_image_files(validation_dir)
        test_paths, test_labels, test_class_names = list_image_files(test_dir)

        if class_names != validation_class_names or class_names != test_class_names:
            raise ValueError(
                "Train, validation, and test classes do not match. "
                f"Train={class_names}, validation={validation_class_names}, test={test_class_names}"
            )
    else:
        validation_paths, validation_labels, test_paths, test_labels, validation_class_names = split_validation_for_test(validation_dir)

        if class_names != validation_class_names:
            raise ValueError(
                f"Train and validation classes do not match. Train={class_names}, validation={validation_class_names}"
            )

    class_count = len(class_names)
    autotune = tf.data.AUTOTUNE

    train_dataset = build_dataset(train_paths, train_labels, class_count, shuffle=True).cache().prefetch(buffer_size=autotune)
    validation_dataset = build_dataset(validation_paths, validation_labels, class_count, shuffle=False).cache().prefetch(buffer_size=autotune)
    test_dataset = build_dataset(test_paths, test_labels, class_count, shuffle=False).cache().prefetch(buffer_size=autotune)

    return train_dataset, validation_dataset, test_dataset, class_names, train_labels


def compute_class_weights(labels: list[int], class_names: list[str]) -> dict[int, float]:
    counts = Counter(labels)
    total = sum(counts.values())
    class_count = len(class_names)

    return {
        index: round(total / (class_count * max(counts.get(index, 1), 1)), 4)
        for index in range(class_count)
    }


def build_model(num_classes: int) -> tuple[Model, Model]:
    inputs = tf.keras.Input(shape=(INPUT_SIZE[0], INPUT_SIZE[1], 3))
    augmentation = tf.keras.Sequential([
        layers.RandomFlip("horizontal"),
        layers.RandomRotation(0.06),
        layers.RandomZoom(0.12),
        layers.RandomContrast(0.1),
    ], name="data_augmentation")

    x = augmentation(inputs)

    base_model = tf.keras.applications.EfficientNetB0(
        include_top=False,
        weights="imagenet",
        input_shape=(INPUT_SIZE[0], INPUT_SIZE[1], 3),
    )
    base_model.trainable = False

    x = base_model(x, training=False)
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.35)(x)
    x = layers.Dense(256, activation="relu")(x)
    x = layers.Dropout(0.25)(x)
    outputs = layers.Dense(num_classes, activation="softmax")(x)

    model = tf.keras.Model(inputs, outputs, name="nail_efficientnet_b0")
    return model, base_model


def compile_model(model: Model, learning_rate: float) -> None:
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=LABEL_SMOOTHING),
        metrics=[
            "accuracy",
            tf.keras.metrics.TopKCategoricalAccuracy(k=3, name="top_3_accuracy"),
        ],
    )


def save_labels(class_names: list[str], output_path: Path) -> list[str]:
    labels = list(class_names)
    output_path.write_text(json.dumps(labels, indent=2), encoding="utf-8")
    return labels


def build_callbacks(output_path: Path):
    return [
        EarlyStopping(
            monitor="val_accuracy",
            patience=4,
            restore_best_weights=True,
        ),
        ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.4,
            patience=2,
            min_lr=1e-6,
            verbose=1,
        ),
        ModelCheckpoint(
            filepath=str(output_path),
            monitor="val_accuracy",
            save_best_only=True,
            verbose=1,
        ),
    ]


def metrics_from_evaluation(model: Model, dataset, prefix: str) -> dict[str, float]:
    values = model.evaluate(dataset, verbose=0, return_dict=True)
    return {
        f"{prefix}_loss": float(values.get("loss", 0)),
        f"{prefix}_accuracy": float(values.get("accuracy", 0)),
        f"{prefix}_top_3_accuracy": float(values.get("top_3_accuracy", 0)),
    }


def main() -> None:
    train_dir = DEFAULT_TRAIN_DIR
    validation_dir = DEFAULT_VALIDATION_DIR
    test_dir = Path(DEFAULT_TEST_DIR) if DEFAULT_TEST_DIR else None

    ensure_directory(train_dir)
    ensure_directory(validation_dir)
    if test_dir is not None:
        ensure_directory(test_dir)

    print("Training dataset counts:", count_images(train_dir))
    print("Validation dataset counts:", count_images(validation_dir))
    if test_dir is not None:
        print("Test dataset counts:", count_images(test_dir))
    else:
        print(f"Test dataset: derived automatically from validation with ratio={TEST_SPLIT_RATIO}")

    train_dataset, validation_dataset, test_dataset, class_names, train_labels = build_datasets(train_dir, validation_dir, test_dir)
    class_weights = compute_class_weights(train_labels, class_names)
    labels = save_labels(class_names, LABELS_OUTPUT_PATH)

    print("Class labels:", labels)
    print("Class weights:", class_weights)

    model, base_model = build_model(len(class_names))
    compile_model(model, learning_rate=1e-3)
    model.summary()

    callbacks = build_callbacks(MODEL_OUTPUT_PATH)

    initial_history = model.fit(
        train_dataset,
        validation_data=validation_dataset,
        epochs=INITIAL_EPOCHS,
        callbacks=callbacks,
        class_weight=class_weights,
        verbose=1,
    )

    if UNFREEZE_LAYERS > 0:
        base_model.trainable = True
        for layer in base_model.layers[:-UNFREEZE_LAYERS]:
            layer.trainable = False

        # Keep batch norm layers frozen during fine-tuning for more stable CPU training.
        for layer in base_model.layers:
            if isinstance(layer, layers.BatchNormalization):
                layer.trainable = False

        compile_model(model, learning_rate=1e-4)

        fine_tune_history = model.fit(
            train_dataset,
            validation_data=validation_dataset,
            epochs=INITIAL_EPOCHS + FINE_TUNE_EPOCHS,
            initial_epoch=initial_history.epoch[-1] + 1 if initial_history.epoch else 0,
            callbacks=callbacks,
            class_weight=class_weights,
            verbose=1,
        )
    else:
        fine_tune_history = None

    model.save(MODEL_OUTPUT_PATH)

    final_history = fine_tune_history.history if fine_tune_history is not None else initial_history.history
    val_accuracy_series = (
        initial_history.history.get("val_accuracy", []) +
        (fine_tune_history.history.get("val_accuracy", []) if fine_tune_history is not None else [])
    )
    train_metrics = metrics_from_evaluation(model, train_dataset, "train")
    validation_metrics = metrics_from_evaluation(model, validation_dataset, "validation")
    test_metrics = metrics_from_evaluation(model, test_dataset, "test")

    final_metrics = {
        "architecture": "EfficientNetB0",
        "batch_size": BATCH_SIZE,
        "initial_epochs": INITIAL_EPOCHS,
        "fine_tune_epochs": FINE_TUNE_EPOCHS,
        "unfreeze_layers": UNFREEZE_LAYERS,
        "label_smoothing": LABEL_SMOOTHING,
        "best_validation_accuracy": float(max(val_accuracy_series) if val_accuracy_series else 0),
        "last_epoch_train_accuracy": float(final_history.get("accuracy", [0])[-1]),
        "last_epoch_validation_accuracy": float(final_history.get("val_accuracy", [0])[-1]),
        "last_epoch_train_loss": float(final_history.get("loss", [0])[-1]),
        "last_epoch_validation_loss": float(final_history.get("val_loss", [0])[-1]),
        "last_epoch_validation_top_3_accuracy": float(final_history.get("val_top_3_accuracy", [0])[-1]),
        **train_metrics,
        **validation_metrics,
        **test_metrics,
        "test_source": str(test_dir) if test_dir is not None else "split-from-validation",
        "test_split_ratio": None if test_dir is not None else TEST_SPLIT_RATIO,
        "class_weights": class_weights,
    }

    metrics_path = PROJECT_ROOT / "training_metrics.json"
    metrics_path.write_text(json.dumps(final_metrics, indent=2), encoding="utf-8")

    print(f"Model saved to: {MODEL_OUTPUT_PATH}")
    print(f"Labels saved to: {LABELS_OUTPUT_PATH}")
    print(f"Metrics saved to: {metrics_path}")
    print("Final metrics:", final_metrics)


if __name__ == "__main__":
    tf.keras.utils.set_random_seed(SEED)
    tf.config.experimental.enable_op_determinism()
    main()
