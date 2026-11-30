import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AnalysisResultSummary from "@/components/common/AnalysisResultSummary";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import PageHeader from "@/components/common/PageHeader";
import { uploadAnalysis } from "@/services/analysisService";
import { saveLatestAnalysisContext } from "@/utils/aiChatStorage";
import { extractErrorMessage } from "@/utils/helpers";

function formatRemainingTime(remainingTimeMs) {
  const totalSeconds = Math.max(Math.ceil(remainingTimeMs / 1000), 0);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function formatNextAllowedAt(nextAllowedAt) {
  if (!nextAllowedAt) return "";

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(nextAllowedAt));
}

function calculateUnlockProgress(remainingTimeMs, windowHours = 24) {
  const totalWindowMs = Math.max(Number(windowHours) * 60 * 60 * 1000, 1);
  const elapsedWindowMs = totalWindowMs - Math.max(remainingTimeMs, 0);
  return Math.min(100, Math.max(0, (elapsedWindowMs / totalWindowMs) * 100));
}

function UploadAnalysisPage() {
  const [file, setFile] = useState(null);
  const [survey, setSurvey] = useState({
    hadPreviousNailDisease: "no",
    previousDiseaseDetails: "",
    hasFamilyHistory: "no",
    familyHistoryDetails: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploadLimit, setUploadLimit] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    setPreviewUrl(nextPreviewUrl);

    return () => URL.revokeObjectURL(nextPreviewUrl);
  }, [file]);

  useEffect(() => {
    if (result?.aiPredictionStatus === "completed") {
      saveLatestAnalysisContext(result);
    }
  }, [result]);

  useEffect(() => {
    if (!uploadLimit?.nextAllowedAt) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      const remainingTimeMs = Math.max(
        new Date(uploadLimit.nextAllowedAt).getTime() - Date.now(),
        0
      );

      setUploadLimit((current) => {
        if (!current?.nextAllowedAt) {
          return current;
        }

        return {
          ...current,
          remainingTimeMs,
        };
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [uploadLimit?.nextAllowedAt]);

  const onSurveyChange = (event) => {
    const { name, value } = event.target;
    setSurvey((current) => ({ ...current, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (!file) {
      setError("Please choose an image before uploading.");
      return;
    }

    setSaving(true);
    setError("");
    setResult(null);
    setUploadLimit(null);

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("hadPreviousNailDisease", String(survey.hadPreviousNailDisease === "yes"));
      formData.append("previousDiseaseDetails", survey.previousDiseaseDetails);
      formData.append("hasFamilyHistory", String(survey.hasFamilyHistory === "yes"));
      formData.append("familyHistoryDetails", survey.familyHistoryDetails);

      const response = await uploadAnalysis(formData);

      setResult({
        ...response.analysis,
        aiPrediction: response.aiPrediction,
      });
    } catch (err) {
      const statusCode = err?.response?.status;
      const responseMessage = err?.response?.data?.message || "Upload limit reached";
      const responseError =
        err?.response?.data?.error ||
        "You can upload up to 3 images every 24 hours to support better accuracy and more organized health follow-up.";
      const limitDetails = err?.response?.data?.details;

      if (statusCode === 429 && limitDetails?.nextAllowedAt) {
        setUploadLimit({
          title: responseMessage,
          warning: responseError,
          nextAllowedAt: limitDetails.nextAllowedAt,
          remainingTimeMs: Number(limitDetails.remainingTimeMs || 0),
          windowHours: Number(limitDetails.windowHours || 24),
        });
        setError("");
        return;
      }

      setError(extractErrorMessage(err, "Unable to upload analysis"));
    } finally {
      setSaving(false);
    }
  };

  const isUploadBlocked = Boolean(uploadLimit && uploadLimit.remainingTimeMs > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analysis upload"
        title="Submit a nail image for AI-assisted nail screening"
        description="Upload a clear nail photo, add the short medical background, and review the AI result before contacting a doctor."
      />

      <Card title="Upload image">
        <form className="space-y-4" onSubmit={onSubmit}>
          <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed border-brand-200 bg-brand-50/50 px-6 text-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Selected nail"
                className="mb-4 h-40 w-40 rounded-3xl object-cover shadow-sm"
              />
            ) : null}
            <span className="text-lg font-medium text-brand-800">
              {file ? file.name : "Choose a nail image"}
            </span>
            <span className="mt-2 text-sm text-slate-500">
              PNG, JPG, JPEG, or any image type accepted by the backend filter.
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </label>

          <div className="grid gap-4 rounded-[28px] border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2">
            <Input
              label="Have you had a nail disease before?"
              name="hadPreviousNailDisease"
              as="select"
              value={survey.hadPreviousNailDisease}
              onChange={onSurveyChange}
              options={[
                { label: "No", value: "no" },
                { label: "Yes", value: "yes" },
              ]}
            />
            <Input
              label="Is there family history of this disease?"
              name="hasFamilyHistory"
              as="select"
              value={survey.hasFamilyHistory}
              onChange={onSurveyChange}
              options={[
                { label: "No", value: "no" },
                { label: "Yes", value: "yes" },
              ]}
            />

            {survey.hadPreviousNailDisease === "yes" ? (
              <div className="sm:col-span-2">
                <Input
                  label="Previous disease details"
                  name="previousDiseaseDetails"
                  as="textarea"
                  rows="4"
                  value={survey.previousDiseaseDetails}
                  onChange={onSurveyChange}
                  placeholder="Write the previous condition or any earlier diagnosis"
                />
              </div>
            ) : null}

            {survey.hasFamilyHistory === "yes" ? (
              <div className="sm:col-span-2">
                <Input
                  label="Family history details"
                  name="familyHistoryDetails"
                  as="textarea"
                  rows="4"
                  value={survey.familyHistoryDetails}
                  onChange={onSurveyChange}
                  placeholder="Mention who had it in the family or any hereditary notes"
                />
              </div>
            ) : null}
          </div>

          {uploadLimit ? (
            <div className="rounded-[28px] border border-amber-300 bg-[linear-gradient(135deg,#fff8e6_0%,#fff2d1_100%)] px-5 py-5 text-sm text-amber-950 shadow-[0_18px_40px_rgba(245,158,11,0.12)]">
              <div className="flex items-start gap-4">
                <div className="relative mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                  {uploadLimit.remainingTimeMs > 0 ? (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-2xl bg-amber-200 opacity-60" />
                  ) : null}
                  <svg viewBox="0 0 24 24" fill="none" className="relative h-6 w-6" aria-hidden="true">
                    <path
                      d="M12 8v5m0 3.2h.01M4.8 18.5h14.4c1.5 0 2.5-1.7 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0L3.1 15.5c-.8 1.3.2 3 1.7 3Z"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-semibold">{uploadLimit.title}</p>
                    <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700">
                      Warning
                    </span>
                  </div>
                  <p className="mt-2 leading-6 text-amber-900">{uploadLimit.warning}</p>
                  <div className="mt-4 rounded-2xl bg-white/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
                          Time remaining
                        </p>
                        <p className="mt-2 text-2xl font-semibold text-amber-950">
                          {formatRemainingTime(uploadLimit.remainingTimeMs)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
                          Next upload window
                        </p>
                        <p className="mt-2 text-sm font-medium text-amber-900">
                          {uploadLimit.remainingTimeMs > 0
                            ? formatNextAllowedAt(uploadLimit.nextAllowedAt)
                            : "Available now"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-amber-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 transition-[width] duration-1000"
                        style={{
                          width: `${calculateUnlockProgress(
                            uploadLimit.remainingTimeMs,
                            uploadLimit.windowHours
                          )}%`,
                        }}
                      />
                    </div>
                    <p className="mt-3 text-xs text-amber-800">
                      {uploadLimit.remainingTimeMs > 0
                        ? `Uploads unlock automatically after ${uploadLimit.windowHours} hours.`
                        : "Your upload window is available again."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <Button type="submit" loading={saving} disabled={isUploadBlocked}>
            {isUploadBlocked ? "Upload temporarily locked" : "Upload analysis"}
          </Button>
        </form>
      </Card>

      {saving ? (
        <Card title="Analyzing image" subtitle="The image is being uploaded and processed by the AI model.">
          <div className="rounded-[28px] border border-slate-200 bg-slate-50 px-6 py-10">
            <Loader label="Running AI image analysis..." />
          </div>
        </Card>
      ) : null}

      {result ? (
        <div className="space-y-6">
          <div className="rounded-[28px] border border-emerald-200 bg-emerald-50 px-5 py-4">
            <p className="text-sm font-semibold text-emerald-900">Analysis saved successfully</p>
            <p className="mt-2 text-sm text-emerald-800">
              Your AI result is now stored in history and ready for follow-up with a doctor.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to={`/patient/analysis/${result._id}`}
                className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Open Full Result
              </Link>
              <Link
                to="/patient/analysis/history"
                className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-medium text-slate-900 ring-1 ring-slate-200 transition hover:bg-slate-50"
              >
                Go to History
              </Link>
            </div>
          </div>

          {result.aiPredictionStatus === "completed" ? (
            <AnalysisResultSummary analysis={result} imageSrc={previewUrl} />
          ) : (
            <Card title="AI result unavailable" subtitle="The upload was saved, but the AI engine could not return a result for this request.">
              <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-5">
                <p className="text-sm font-medium text-amber-900">
                  {result.aiPredictionError || result.aiPrediction?.error || "AI analysis is temporarily unavailable."}
                </p>
                <p className="mt-3 text-sm text-amber-800">
                  This result is AI-generated and not a medical diagnosis. Please consult a doctor.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to="/patient/appointments"
                    className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
                  >
                    Book Appointment
                  </Link>
                  <Link
                    to="/patient/messages"
                    className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-medium text-slate-900 ring-1 ring-slate-200 transition hover:bg-slate-50"
                  >
                    Contact Doctor
                  </Link>
                </div>
              </div>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default UploadAnalysisPage;
