import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { uploadsBaseUrl } from "@/services/api";
import { hasCustomProfileImage, resolveProfileImageSrc } from "@/utils/helpers";

function ProfileImageField({
  role,
  value,
  onUploaded,
  onRemoved,
  uploadImage,
  label = "Profile image",
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const previewUrl = resolveProfileImageSrc(uploadsBaseUrl, value, role);
  const hasCustomImage = hasCustomProfileImage(value);

  const handlePick = () => {
    inputRef.current?.click();
  };

  const handleChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const response = await uploadImage(file);
      onUploaded(response.imageUrl);
    } catch (uploadError) {
      setError(uploadError?.response?.data?.message || uploadError?.message || "Unable to upload image");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div className="field-shell">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-100">{label}</span>
      <div className="flex flex-col gap-4 rounded-[28px] border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800 sm:flex-row sm:items-center">
        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-[24px] bg-white shadow-sm dark:bg-slate-900">
          {previewUrl ? (
            <img src={previewUrl} alt={label} className="h-full w-full object-cover" />
          ) : (
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-300">No Image</span>
          )}
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="secondary" onClick={handlePick} loading={uploading}>
              Upload from device
            </Button>
            {hasCustomImage ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setError("");
                  onRemoved?.();
                }}
              >
                Restore default image
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-300">
            {hasCustomImage
              ? "You can keep your uploaded image or restore the default profile image at any time."
              : "A default profile image is used automatically until you upload your own image."}
          </p>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleChange} className="hidden" />
    </div>
  );
}

export default ProfileImageField;
