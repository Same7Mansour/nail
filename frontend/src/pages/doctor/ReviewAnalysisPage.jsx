import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import PageHeader from "@/components/common/PageHeader";
import { getAllAnalyses, reviewAnalysis } from "@/services/analysisService";
import { uploadsBaseUrl } from "@/services/api";
import {
  buildUploadUrl,
  extractErrorMessage,
  formatDate,
  normaliseAnalysisReview,
} from "@/utils/helpers";

function ReviewAnalysisPage() {
  const navigate = useNavigate();
  const { analysisId } = useParams();
  const [analysis, setAnalysis] = useState(null);
  const [form, setForm] = useState({
    doctorNotes: "",
    predictedDisease: "",
    confidence: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadAnalysis = async () => {
      try {
        const response = await getAllAnalyses();
        const match = (response.analyses || []).find((item) => item._id === analysisId);
        if (!match) {
          setError("Analysis not found. The backend currently does not expose a dedicated single-analysis endpoint.");
        } else {
          const review = normaliseAnalysisReview(match);
          setAnalysis(match);
          setForm({
            doctorNotes: review.notes === "-" ? "" : review.notes,
            predictedDisease: review.disease === "-" ? "" : review.disease,
            confidence: review.confidence === "-" ? "" : review.confidence.replace("%", ""),
          });
        }
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load analysis"));
      } finally {
        setLoading(false);
      }
    };

    loadAnalysis();
  }, [analysisId]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await reviewAnalysis(analysisId, {
        doctorNotes: form.doctorNotes,
        predictedDisease: form.predictedDisease,
        confidence: form.confidence === "" ? undefined : Number(form.confidence),
      });
      setMessage(response.message || "Analysis reviewed successfully");
      setAnalysis(response.analysis);
      setTimeout(() => navigate("/doctor/analyses"), 800);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to review analysis"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loader label="Loading analysis review..." />;
  }

  const imageSrc = buildUploadUrl(uploadsBaseUrl, analysis?.imageUrl);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Review analysis"
        title="Doctor review form"
      />

      {error ? <Card title="Review unavailable"><p className="text-sm text-rose-600">{error}</p></Card> : null}

      {analysis ? (
        <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <Card title="Analysis details" subtitle="Context returned from the analysis list endpoint.">
            <div className="space-y-4">
              <img
                src={imageSrc}
                alt="Analysis to review"
                className="h-80 w-full rounded-3xl object-cover"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Patient</p>
                  <p className="mt-2 text-sm text-slate-700">
                    {analysis.patient?.name || analysis.patient?.email || "-"}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Submitted</p>
                  <p className="mt-2 text-sm text-slate-700">
                    {formatDate(analysis.createdAt, { withTime: true })}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 sm:col-span-2">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Survey</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        Previous disease: {analysis.hadPreviousNailDisease ? "Yes" : "No"}
                      </p>
                      {analysis.previousDiseaseDetails ? (
                        <p className="mt-1 text-sm text-slate-500">{analysis.previousDiseaseDetails}</p>
                      ) : null}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        Family history: {analysis.hasFamilyHistory ? "Yes" : "No"}
                      </p>
                      {analysis.familyHistoryDetails ? (
                        <p className="mt-1 text-sm text-slate-500">{analysis.familyHistoryDetails}</p>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 sm:col-span-2">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">AI prediction</p>
                  {analysis.aiPredictionStatus === "completed" ? (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-sm font-medium text-slate-700">
                          Predicted disease: {analysis.aiPredictedDisease || "-"}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-700">
                          Confidence: {analysis.aiConfidence ?? "-"}%
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-amber-700">
                      {analysis.aiPredictionError || "AI prediction is not available for this analysis."}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </Card>

          <Card title="Review form" subtitle="The backend currently always marks the analysis as reviewed on submit.">
            <form className="space-y-4" onSubmit={onSubmit}>
              <Input
                label="Predicted disease"
                name="predictedDisease"
                value={form.predictedDisease}
                onChange={onChange}
              />
              <Input
                label="Confidence"
                name="confidence"
                type="number"
                min="0"
                max="100"
                value={form.confidence}
                onChange={onChange}
              />
              <Input
                label="Doctor notes"
                name="doctorNotes"
                as="textarea"
                rows="8"
                value={form.doctorNotes}
                onChange={onChange}
              />
              {error ? <p className="text-sm text-rose-600">{error}</p> : null}
              {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
              <Button type="submit" loading={saving}>
                Submit review
              </Button>
            </form>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export default ReviewAnalysisPage;
