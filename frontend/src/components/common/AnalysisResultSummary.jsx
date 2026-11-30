import { Link } from "react-router-dom";
import StatusBadge from "@/components/ui/StatusBadge";
import { uploadsBaseUrl } from "@/services/api";
import {
  buildUploadUrl,
  formatDate,
  normaliseAnalysisResult,
} from "@/utils/helpers";

function InfoCard({ label, value, muted = false }) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-500">
        {label}
      </p>
      <p className={`mt-3 text-sm font-semibold ${muted ? "text-slate-600" : "text-slate-950"}`}>
        {value}
      </p>
    </div>
  );
}

function ActionLink({ to, children, variant = "primary" }) {
  const variants = {
    primary: "bg-emerald-400 text-slate-950 hover:bg-emerald-300",
    secondary: "bg-white text-slate-900 ring-1 ring-slate-200 hover:bg-slate-50",
    ghost: "bg-slate-100 text-slate-700 hover:bg-slate-200",
  };

  return (
    <Link
      to={to}
      className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium transition ${variants[variant]}`}
    >
      {children}
    </Link>
  );
}

function AnalysisResultSummary({
  analysis,
  imageSrc,
  showActions = true,
  successTitle = "AI analysis completed",
}) {
  const result = normaliseAnalysisResult(analysis);
  const resolvedImageSrc = imageSrc || buildUploadUrl(uploadsBaseUrl, analysis?.imageUrl);

  return (
    <section className="overflow-hidden rounded-[36px] border border-slate-200 bg-[linear-gradient(135deg,rgba(240,249,244,0.96),rgba(255,255,255,0.98))] shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
      <div className="border-b border-slate-200 bg-slate-950 px-6 py-5 text-white sm:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-200">
              AI clinical support
            </p>
            <h2 className="mt-2 text-2xl font-semibold">{successTitle}</h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              This result is stored in your analysis history and can be shared with a doctor during follow-up.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={analysis?.status || "pending"} />
            <StatusBadge status={result.aiStatus} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-6 sm:p-8 xl:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-[30px] border border-slate-200 bg-slate-100">
            {resolvedImageSrc ? (
              <img
                src={resolvedImageSrc}
                alt="Uploaded nail analysis"
                className="h-[320px] w-full object-cover"
              />
            ) : (
              <div className="flex h-[320px] items-center justify-center px-6 text-center text-sm text-slate-500">
                Image preview is not available for this analysis.
              </div>
            )}
          </div>

          <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-900">Medical disclaimer</p>
            <p className="mt-2 text-sm leading-6 text-amber-800">
              {result.disclaimer}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <InfoCard label="Predicted disease" value={result.predictedDisease} />
            <InfoCard label="Confidence" value={result.confidenceLabel} />
            <InfoCard
              label="Analysis ID"
              value={analysis?._id || "-"}
              muted
            />
            <InfoCard
              label="Date and time"
              value={formatDate(analysis?.createdAt, { withTime: true })}
              muted
            />
          </div>

          {result.conditionDetails ? (
            <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="rounded-[30px] border border-slate-200 bg-white/90 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                  Condition overview
                </p>
                <h3 className="mt-3 text-xl font-semibold text-slate-950">
                  {result.conditionDetails.displayName || result.predictedDisease}
                </h3>
                <p className="mt-4 text-sm leading-7 text-slate-600">
                  {result.conditionDetails.description}
                </p>
              </div>

              <div className="space-y-4">
                <div className="rounded-[30px] border border-slate-200 bg-white/90 p-5 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                    General advice
                  </p>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {result.conditionDetails.generalAdvice}
                  </p>
                </div>
                <div className={`rounded-[30px] border p-5 shadow-sm ${
                  result.conditionDetails.urgent
                    ? "border-rose-200 bg-rose-50"
                    : "border-emerald-200 bg-emerald-50"
                }`}>
                  <p className={`text-xs font-semibold uppercase tracking-[0.28em] ${
                    result.conditionDetails.urgent ? "text-rose-700" : "text-emerald-700"
                  }`}>
                    Doctor recommendation
                  </p>
                  <p className={`mt-3 text-sm leading-7 ${
                    result.conditionDetails.urgent ? "text-rose-800" : "text-emerald-800"
                  }`}>
                    {result.conditionDetails.doctorRecommendation}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          <div className="rounded-[30px] border border-slate-200 bg-white/90 p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                  Top 3 predictions
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Ranked by model confidence from the stored analysis result.
                </p>
              </div>
              <div className="text-xs font-medium text-slate-500">
                Clinical status: <span className="capitalize text-slate-800">{analysis?.status || "pending"}</span>
              </div>
            </div>

            {result.topPredictions.length ? (
              <div className="mt-5 space-y-3">
                {result.topPredictions.map((item, index) => (
                  <div
                    key={`${item.label}-${index}`}
                    className="rounded-[24px] border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                          Option {index + 1}
                        </p>
                        <p className="mt-2 text-base font-semibold text-slate-950">
                          {item.label}
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-emerald-700">
                        {item.confidence.toFixed(item.confidence % 1 === 0 ? 0 : 2)}%
                      </p>
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-[linear-gradient(90deg,#34d399,#0f766e)]"
                        style={{ width: `${Math.max(8, Math.min(item.confidence, 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-[24px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                AI predictions are not available for this record yet.
              </div>
            )}
          </div>

          {showActions ? (
            <div className="rounded-[30px] border border-slate-200 bg-white/90 p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                Next steps
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <ActionLink to="/patient/appointments">Book Appointment</ActionLink>
                <ActionLink to="/patient/messages" variant="secondary">Contact Doctor</ActionLink>
                <ActionLink to="/patient/analysis/history" variant="ghost">View History</ActionLink>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default AnalysisResultSummary;
