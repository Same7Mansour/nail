import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import PageHeader from "@/components/common/PageHeader";
import { getAllAnalyses, getPendingAnalyses } from "@/services/analysisService";
import { extractErrorMessage, formatDate, normaliseAnalysisReview } from "@/utils/helpers";

function AnalysesOverviewPage() {
  const [allAnalyses, setAllAnalyses] = useState([]);
  const [pendingAnalyses, setPendingAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalyses = async () => {
      try {
        const [allResponse, pendingResponse] = await Promise.all([
          getAllAnalyses(),
          getPendingAnalyses(),
        ]);
        setAllAnalyses(allResponse.analyses || []);
        setPendingAnalyses(pendingResponse.analyses || []);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load analyses"));
      } finally {
        setLoading(false);
      }
    };

    loadAnalyses();
  }, []);

  const columns = [
    {
      key: "patient",
      header: "Patient",
      render: (analysis) => (
        <div>
          <p className="font-medium text-slate-700">{analysis.patient?.name || "-"}</p>
          <p className="text-xs text-slate-500">{analysis.patient?.email || ""}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (analysis) => <StatusBadge status={analysis.status} />,
    },
    {
      key: "review",
      header: "Review",
      render: (analysis) => {
        const review = normaliseAnalysisReview(analysis);
        return (
          <div>
            <p className="text-sm text-slate-700">{review.disease}</p>
            <p className="text-xs text-slate-500">{review.confidence}</p>
          </div>
        );
      },
    },
    {
      key: "createdAt",
      header: "Submitted",
      render: (analysis) => formatDate(analysis.createdAt, { withTime: true }),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analyses overview"
        title="All analysis records"
        description="Admin can inspect both the full analysis list and the current pending queue."
      />

      {error ? <Card title="Overview unavailable"><p className="text-sm text-rose-600">{error}</p></Card> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="All analyses">
          <p className="text-3xl font-semibold text-ink">{allAnalyses.length}</p>
        </Card>
        <Card title="Pending analyses">
          <p className="text-3xl font-semibold text-ink">{pendingAnalyses.length}</p>
        </Card>
      </div>

      <Card title="Analysis records">
        <Table
          columns={columns}
          data={allAnalyses}
          loading={loading}
          emptyMessage="No analyses were returned."
        />
      </Card>
    </div>
  );
}

export default AnalysesOverviewPage;
