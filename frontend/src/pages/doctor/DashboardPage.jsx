import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import Loader from "@/components/ui/Loader";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import PageHeader from "@/components/common/PageHeader";
import { uploadsBaseUrl } from "@/services/api";
import { getDoctorDashboard } from "@/services/doctorService";
import { buildUploadUrl, extractErrorMessage, formatDate, resolveProfileImageSrc } from "@/utils/helpers";

function DoctorDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activityFilter, setActivityFilter] = useState("all");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await getDoctorDashboard();
        setData(response);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load dashboard"));
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const stats = useMemo(() => {
    return [
      {
        label: "Pending analyses",
        value: data?.pendingCount || 0,
        detail: "Cases waiting for review right now.",
        accent: "from-amber-500 via-orange-400 to-rose-400",
      },
      {
        label: "Reviewed analyses",
        value: data?.reviewedCount || 0,
        detail: "Cases already completed by the doctor workspace.",
        accent: "from-emerald-500 via-emerald-400 to-teal-400",
      },
      {
        label: "Total patients",
        value: data?.totalPatients || 0,
        detail: "Patients currently visible across doctor tools.",
        accent: "from-sky-500 via-cyan-400 to-teal-400",
      },
    ];
  }, [data]);

  if (loading) {
    return <Loader label="Loading doctor dashboard..." />;
  }

  const recentAnalyses = (data?.recentAnalyses || []).filter((analysis) => {
    if (activityFilter === "all") return true;
    return analysis.status === activityFilter;
  });

  const columns = [
    {
      key: "patient",
      header: "Patient",
      render: (analysis) => (
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-slate-100">
            {resolveProfileImageSrc(uploadsBaseUrl, analysis.patient?.profileImage, "patient") ? (
              <img
                src={resolveProfileImageSrc(uploadsBaseUrl, analysis.patient?.profileImage, "patient")}
                alt={analysis.patient?.name || "Patient"}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-xs font-semibold text-slate-400">
                {(analysis.patient?.name || "?").charAt(0)}
              </span>
            )}
          </div>
          <div>
            <p className="font-medium text-slate-700 dark:text-white">{analysis.patient?.name || "-"}</p>
            <p className="text-xs text-slate-500 dark:text-slate-300">{analysis.patient?.email || ""}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (analysis) => <StatusBadge status={analysis.status} />,
    },
    {
      key: "createdAt",
      header: "Created",
      render: (analysis) => formatDate(analysis.createdAt, { withTime: true }),
    },
  ];

  const pendingColumns = [
    {
      key: "image",
      header: "Image",
      render: (analysis) => (
        <img
          src={buildUploadUrl(uploadsBaseUrl, analysis.imageUrl)}
          alt="Pending analysis"
          className="h-16 w-16 rounded-2xl object-cover"
        />
      ),
    },
    {
      key: "patient",
      header: "Patient",
      render: (analysis) => (
        <div>
          <p className="font-medium text-slate-700 dark:text-white">{analysis.patient?.name || "-"}</p>
          <p className="text-xs text-slate-500 dark:text-slate-300">{analysis.patient?.email || ""}</p>
        </div>
      ),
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
        <Link
          to={`/doctor/analyses/${analysis._id}`}
          className="inline-flex rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Review
        </Link>
      ),
    },
  ];

  const reviewedColumns = [
    {
      key: "image",
      header: "Image",
      render: (analysis) => (
        <img
          src={buildUploadUrl(uploadsBaseUrl, analysis.imageUrl)}
          alt="Reviewed analysis"
          className="h-16 w-16 rounded-2xl object-cover"
        />
      ),
    },
    {
      key: "patient",
      header: "Patient",
      render: (analysis) => (
        <div>
          <p className="font-medium text-slate-700 dark:text-white">{analysis.patient?.name || "-"}</p>
          <p className="text-xs text-slate-500 dark:text-slate-300">{analysis.patient?.email || ""}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (analysis) => <StatusBadge status={analysis.status} />,
    },
    {
      key: "updatedAt",
      header: "Reviewed",
      render: (analysis) => formatDate(analysis.updatedAt, { withTime: true }),
    },
    {
      key: "actions",
      header: "Review",
      render: (analysis) => (
        <Link to={`/doctor/analyses/${analysis._id}`} className="font-medium text-emerald-700">
          Open review
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Doctor dashboard"
        title="Review workload, pending cases, and patient activity"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/doctor/analyses"
              className="inline-flex rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              View all analyses
            </Link>
            <Link
              to="/doctor/patients"
              className="inline-flex rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Open patients
            </Link>
          </div>
        }
      />

      {error ? <Card title="Dashboard unavailable"><p className="text-sm text-rose-600">{error}</p></Card> : null}

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`overflow-hidden rounded-[30px] bg-gradient-to-br ${stat.accent} p-[1px] shadow-[0_20px_45px_rgba(15,23,42,0.08)]`}
          >
            <div className="h-full rounded-[29px] bg-white/95 p-5 dark:bg-slate-950/95">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-300">{stat.label}</p>
              <p className="mt-3 text-4xl font-semibold text-slate-950 dark:text-white">{stat.value}</p>
              <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-300">{stat.detail}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card title="Daily momentum" subtitle="Track how much of the review queue is already moving forward.">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[24px] bg-slate-50 p-5 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-300">Reviewed share</p>
              <p className="mt-3 text-4xl font-semibold text-slate-950 dark:text-white">
                {data?.pendingCount || data?.reviewedCount
                  ? Math.round(((data?.reviewedCount || 0) / ((data?.pendingCount || 0) + (data?.reviewedCount || 0))) * 100)
                  : 0}
                %
              </p>
              <div className="mt-4 h-3 rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                  style={{
                    width: `${data?.pendingCount || data?.reviewedCount
                      ? Math.round(((data?.reviewedCount || 0) / ((data?.pendingCount || 0) + (data?.reviewedCount || 0))) * 100)
                      : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-[24px] bg-slate-50 p-5 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-300">Next best actions</p>
              <div className="mt-4 space-y-3">
                <Link
                  to="/doctor/analyses"
                  className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-emerald-50 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800"
                >
                  Review pending queue
                  <span>{data?.pendingAnalyses?.length || 0}</span>
                </Link>
                <Link
                  to="/doctor/reports"
                  className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-emerald-50 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800"
                >
                  Check issued reports
                  <span>{data?.reviewedAnalyses?.length || 0}</span>
                </Link>
              </div>
            </div>
          </div>
        </Card>

        <Card title="Recent activity filter" subtitle="Focus on new work or recently completed reviews.">
          <div className="flex flex-wrap gap-2">
            {[
              { value: "all", label: "All" },
              { value: "pending", label: "Pending" },
              { value: "reviewed", label: "Reviewed" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setActivityFilter(option.value)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  activityFilter === option.value
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            {recentAnalyses.slice(0, 5).map((analysis) => (
              <div
                key={analysis._id}
                className="flex items-center justify-between rounded-[22px] border border-slate-100 bg-slate-50 px-4 py-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <p className="font-medium text-slate-700 dark:text-white">{analysis.patient?.name || "Unknown patient"}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    {formatDate(analysis.createdAt, { withTime: true })}
                  </p>
                </div>
                <StatusBadge status={analysis.status} />
              </div>
            ))}
            {!recentAnalyses.length ? (
              <p className="text-sm text-slate-500 dark:text-slate-300">No activity matches this filter.</p>
            ) : null}
          </div>
        </Card>
      </div>

      <Card title="Recent analyses" subtitle="Latest records returned by the doctor dashboard endpoint.">
        <Table
          columns={columns}
          data={recentAnalyses}
          emptyMessage="No analyses were returned."
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Pending analyses">
          <Table
            columns={pendingColumns}
            data={data?.pendingAnalyses || []}
            emptyMessage="No pending analyses right now."
          />
        </Card>

        <Card title="Reviewed analyses">
          <Table
            columns={reviewedColumns}
            data={data?.reviewedAnalyses || []}
            emptyMessage="No reviewed analyses yet."
          />
        </Card>
      </div>
    </div>
  );
}

export default DoctorDashboardPage;
