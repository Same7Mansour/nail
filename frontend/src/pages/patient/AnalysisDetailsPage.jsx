import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AnalysisResultSummary from "@/components/common/AnalysisResultSummary";
import Card from "@/components/ui/Card";
import Loader from "@/components/ui/Loader";
import PageHeader from "@/components/common/PageHeader";
import { getMyAnalysisById } from "@/services/analysisService";
import { saveLatestAnalysisContext } from "@/utils/aiChatStorage";
import { extractErrorMessage } from "@/utils/helpers";

function SurveyTile({ label, value, details }) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-500">
        {label}
      </p>
      <p className="mt-3 text-base font-semibold text-slate-950">{value}</p>
      {details ? (
        <p className="mt-3 text-sm leading-6 text-slate-600">{details}</p>
      ) : null}
    </div>
  );
}

function AnalysisDetailsPage() {
  const { analysisId } = useParams();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalysis = async () => {
      try {
        const response = await getMyAnalysisById(analysisId);
        setAnalysis(response.analysis || null);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load analysis details"));
      } finally {
        setLoading(false);
      }
    };

    loadAnalysis();
  }, [analysisId]);

  useEffect(() => {
    if (analysis?.aiPredictionStatus === "completed") {
      saveLatestAnalysisContext(analysis);
    }
  }, [analysis]);

  if (loading) {
    return (
      <Card title="Loading analysis details">
        <div className="rounded-[28px] border border-slate-200 bg-slate-50 px-6 py-10">
          <Loader label="Loading analysis details..." />
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analysis details"
        title="Full AI result"
        description="Review the saved screening result, then continue to follow-up and appointment booking if needed."
      />

      {error ? (
        <Card title="Details unavailable">
          <div className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
          <Link
            to="/patient/analysis/history"
            className="mt-5 inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Back to History
          </Link>
        </Card>
      ) : null}

      {analysis ? (
        <>
          <AnalysisResultSummary analysis={analysis} />

          <Card
            title="Medical background"
            subtitle="These answers were submitted with the image and stored with the analysis record."
          >
            <div className="grid gap-4 lg:grid-cols-2">
              <SurveyTile
                label="Previous disease"
                value={analysis.hadPreviousNailDisease ? "Yes" : "No"}
                details={analysis.previousDiseaseDetails}
              />
              <SurveyTile
                label="Family history"
                value={analysis.hasFamilyHistory ? "Yes" : "No"}
                details={analysis.familyHistoryDetails}
              />
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
}

export default AnalysisDetailsPage;
