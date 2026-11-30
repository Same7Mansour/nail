import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Loader from "@/components/ui/Loader";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import PageHeader from "@/components/common/PageHeader";
import { getPatientReports } from "@/services/reportService";
import { extractErrorMessage, formatDate } from "@/utils/helpers";

function PatientReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadReports = async () => {
      try {
        const response = await getPatientReports();
        setReports(response.reports || []);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load patient reports"));
      } finally {
        setLoading(false);
      }
    };

    loadReports();
  }, []);

  if (loading) {
    return <Loader label="Loading patient reports..." />;
  }

  const columns = [
    {
      key: "doctor",
      header: "Doctor",
      render: (report) => (
        <div>
          <p className="font-medium text-slate-700">{report.doctor?.name || "-"}</p>
          <p className="text-xs text-slate-500">
            {report.doctor?.specialization || report.doctor?.email || ""}
          </p>
        </div>
      ),
    },
    {
      key: "analysis",
      header: "Analysis",
      render: (report) => (
        <div>
          <p className="text-sm text-slate-700">{report.analysis?._id || "No linked analysis"}</p>
          {report.analysis?.status ? (
            <div className="mt-2">
              <StatusBadge status={report.analysis.status} />
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: "result",
      header: "Result",
      render: (report) => report.result || "-",
    },
    {
      key: "notes",
      header: "Notes",
      render: (report) => report.notes || "-",
    },
    {
      key: "date",
      header: "Date",
      render: (report) => formatDate(report.date || report.createdAt, { withTime: true }),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reports"
        title="Your medical reports"
        description="Patients can view their own reports through `/api/reports/patient/my`. The current backend does not allow patients to create reports."
      />

      <Card title="Backend limitation" subtitle="What the API supports today">
        <p className="text-sm leading-6 text-slate-600">
          Patient report creation is not available in the current backend. This page shows the reports that doctors or admins created for your account.
        </p>
      </Card>

      <Card title="My reports" subtitle="Reports linked to the logged-in patient account.">
        {error ? <p className="mb-4 text-sm text-rose-600">{error}</p> : null}
        <Table
          columns={columns}
          data={reports}
          emptyMessage="No patient reports are available yet."
        />
      </Card>
    </div>
  );
}

export default PatientReportsPage;
