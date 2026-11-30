import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from .conditions import get_condition_details


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MODEL_FILENAMES = [
    "nail disease.h5",
    "nail health.h5",
]
DEFAULT_LABELS_PATH = PROJECT_ROOT / "nail_health_labels.json"
IMAGE_SIZE = (224, 224)


class InferenceConfigurationError(RuntimeError):
    """Raised when the AI model is not configured correctly."""


def load_labels(labels_path: Path) -> list[str] | None:
    if not labels_path.exists():
        return None

    data = json.loads(labels_path.read_text(encoding="utf-8"))
    if isinstance(data, list):
        return [str(item) for item in data]

    if isinstance(data, dict):
        if isinstance(data.get("classes"), list):
            return [str(item) for item in data["classes"]]

        if isinstance(data.get("labels"), list):
            return [str(item) for item in data["labels"]]

        if all(isinstance(value, int) for value in data.values()):
            ordered = sorted(data.items(), key=lambda item: item[1])
            return [str(item[0]) for item in ordered]

    raise InferenceConfigurationError("Labels file format is not supported")


def resolve_model_path() -> Path:
    configured_path = os.getenv("AI_MODEL_PATH")
    if configured_path:
        return Path(configured_path)

    for filename in DEFAULT_MODEL_FILENAMES:
        candidate = PROJECT_ROOT / filename
        if candidate.exists():
            return candidate

    return PROJECT_ROOT / DEFAULT_MODEL_FILENAMES[0]


def resolve_labels_path() -> Path:
    return Path(os.getenv("AI_LABELS_PATH", DEFAULT_LABELS_PATH))


@lru_cache(maxsize=1)
def load_model() -> Any:
    model_path = resolve_model_path()
    if not model_path.exists():
        raise InferenceConfigurationError(
            f"AI model file not found at {model_path}. The notebook saves the trained model as 'nail disease.h5'. Place that file inside ai-model or set AI_MODEL_PATH."
        )

    try:
        from tensorflow.keras.models import load_model as keras_load_model
    except Exception as error:
        raise InferenceConfigurationError(
            "TensorFlow is not installed. Install the packages from requirements-ai.txt for the active Python environment."
        ) from error

    return keras_load_model(model_path)


def preprocess_image(image_path: Path) -> np.ndarray:
    image = Image.open(image_path).convert("RGB").resize(IMAGE_SIZE)
    # Keep preprocessing aligned with the training notebook, which did not rescale by 1/255.
    image_array = np.asarray(image, dtype="float32")
    return np.expand_dims(image_array, axis=0)


def predict_image(image_path: Path) -> dict[str, Any]:
    labels = load_labels(resolve_labels_path())
    probabilities = load_model().predict(preprocess_image(image_path), verbose=0)[0].tolist()
    predicted_index = int(np.argmax(probabilities))

    if labels and len(labels) != len(probabilities):
        labels = None

    predicted_label = labels[predicted_index] if labels else f"Class {predicted_index}"
    ranked_predictions = sorted(
        enumerate(probabilities),
        key=lambda item: item[1],
        reverse=True,
    )[:3]

    top_predictions = [
        {
            "label": labels[index] if labels else f"Class {index}",
            "confidence": round(float(score) * 100, 2),
        }
        for index, score in ranked_predictions
    ]

    return {
        "predictedDisease": predicted_label,
        "confidence": round(float(probabilities[predicted_index]) * 100, 2),
        "topPredictions": top_predictions,
        "conditionDetails": get_condition_details(predicted_label),
        "source": "fastapi",
    }


def build_text_response(text: str) -> dict[str, Any]:
    content = text.strip()
    lowered = content.lower()

    suggestions = [
        "Upload a clear nail photo for AI prediction.",
        "Book a doctor if symptoms are painful, spreading, or persistent.",
        "Keep nails clean and dry and avoid sharing tools.",
    ]

    if not content:
        reply = "Write your question and I will help with nail analysis guidance and app navigation."
    elif "register" in lowered or "login" in lowered:
        reply = "Use the register page to create an account, then sign in from the login page to access analysis and appointments."
    elif "analysis" in lowered or "upload" in lowered or "image" in lowered:
        reply = "You can upload a nail image for AI analysis. Use a bright, close, focused photo of a single nail for the best result."
    elif "appointment" in lowered or "doctor" in lowered:
        reply = "After reviewing the AI result, you can continue with a doctor appointment for confirmation and treatment guidance."
    else:
        reply = (
            "I can help with nail image analysis, common next steps, and how to use the app. "
            "AI results are supportive only and do not replace a clinician."
        )

    return {
        "reply": reply,
        "suggestions": suggestions,
        "disclaimer": "This assistant provides app guidance and supportive health information, not a final medical diagnosis.",
    }
