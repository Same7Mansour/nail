import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import Card from "@/components/ui/Card";
import Loader from "@/components/ui/Loader";
import StatusBadge from "@/components/ui/StatusBadge";
import { uploadsBaseUrl } from "@/services/api";
import { getMyAnalysisHistory } from "@/services/analysisService";
import {
  buildUploadUrl,
  extractErrorMessage,
  formatDate,
  normaliseAnalysisResult,
} from "@/utils/helpers";

function AnalysisHistoryCard({ analysis }) {
  const result = normaliseAnalysisResult(analysis);
  const imageSrc = buildUploadUrl(uploadsBaseUrl, analysis.imageUrl);

  return (
    <article className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="grid gap-0 md:grid-cols-[180px_1fr]">
        <div className="bg-slate-100">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt="Nail analysis"
              className="h-full min-h-[180px] w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[180px] items-center justify-center px-6 text-center text-sm text-slate-500">
              No image preview
            </div>
          )}
        </div>

        <div className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                Analysis ID
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-950">{analysis._id}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={analysis.status} />
              <StatusBadge status={result.aiStatus} />
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-slate-500">
                Predicted disease
              </p>
              <p className="mt-3 text-base font-semibold text-slate-950">{result.predictedDisease}</p>
            </div>
            <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-slate-500">
                Confidence
              </p>
              <p className="mt-3 text-base font-semibold text-emerald-700">{result.confidenceLabel}</p>
            </div>
            <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-slate-500">
                Submitted
              </p>
              <p className="mt-3 text-base font-semibold text-slate-950">
                {formatDate(analysis.createdAt, { withTime: true })}
              </p>
            </div>
          </div>

          {result.topPredictions.length ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {result.topPredictions.map((item, index) => (
                <span
                  key={`${analysis._id}-${item.label}-${index}`}
                  className="inline-flex rounded-full bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 ring-1 ring-emerald-100"
                >
                  {item.label} {item.confidence.toFixed(item.confidence % 1 === 0 ? 0 : 2)}%
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to={`/patient/analysis/${analysis._id}`}
              className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Open Full Details
            </Link>
            <Link
              to="/patient/appointments"
              className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-medium text-slate-900 ring-1 ring-slate-200 transition hover:bg-slate-50"
            >
              Book Appointment
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function AnalysisHistoryPage() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalyses = async () => {
      try {
        const response = await getMyAnalysisHistory();
        setAnalyses(response.analyses || []);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load analysis history"));
      } finally {
        setLoading(false);
      }
    };

    loadAnalyses();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="History"
        title="Analysis history"
        description="Review every stored AI screening, open the full detail page, and continue to appointment booking when needed."
      />

      {loading ? (
        <Card title="Loading history">
          <div className="rounded-[28px] border border-slate-200 bg-slate-50 px-6 py-10">
            <Loader label="Loading your saved analyses..." />
          </div>
        </Card>
      ) : null}

      {!loading && error ? (
        <Card title="History unavailable">
          <div className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        </Card>
      ) : null}

      {!loading && !error && !analyses.length ? (
        <EmptyState
          title="No analyses saved yet"
          description="Upload your first nail image to generate an AI result, save it in history, and continue to the medical follow-up flow."
        />
      ) : null}

      {!loading && !error && analyses.length ? (
        <div className="space-y-5">
          {analyses.map((analysis) => (
            <AnalysisHistoryCard key={analysis._id} analysis={analysis} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default AnalysisHistoryPage;
