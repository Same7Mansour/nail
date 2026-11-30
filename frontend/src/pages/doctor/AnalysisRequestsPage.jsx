import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Card from "@/components/ui/Card";
import Table from "@/components/ui/Table";
import StatusBadge from "@/components/ui/StatusBadge";
import PageHeader from "@/components/common/PageHeader";
import { getPendingAnalyses } from "@/services/analysisService";
import { extractErrorMessage, formatDate } from "@/utils/helpers";

function AnalysisRequestsPage() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalyses = async () => {
      try {
        const response = await getPendingAnalyses();
        setAnalyses(response.analyses || []);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load pending analyses"));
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
      key: "imageUrl",
      header: "Image",
      render: (analysis) => <span className="text-xs text-slate-500">{analysis.imageUrl}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (analysis) => <StatusBadge status={analysis.status} />,
    },
    {
      key: "createdAt",
      header: "Submitted",
      render: (analysis) => formatDate(analysis.createdAt, { withTime: true }),
    },
    {
      key: "actions",
      header: "Actions",
      render: (analysis) => (
        <Link to={`/doctor/analyses/${analysis._id}`} className="font-medium text-brand-700">
          Review
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analysis requests"
        title="Pending review queue"
        description="This table reflects `/api/analysis/pending` and sends doctors to the review form."
      />

      <Card title="Pending analyses" subtitle="Only pending items are shown here.">
        {error ? <p className="mb-4 text-sm text-rose-600">{error}</p> : null}
        <Table
          columns={columns}
          data={analyses}
          loading={loading}
          emptyMessage="No pending analyses were returned."
        />
      </Card>
    </div>
  );
}

export default AnalysisRequestsPage;
