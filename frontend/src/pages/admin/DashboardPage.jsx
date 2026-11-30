import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import Loader from "@/components/ui/Loader";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import PageHeader from "@/components/common/PageHeader";
import { getAdminDashboard } from "@/services/adminService";
import { uploadsBaseUrl } from "@/services/api";
import { getPosts, getVideos } from "@/services/publicService";
import { getAllReports } from "@/services/reportService";
import { buildUploadUrl, extractErrorMessage, formatDate } from "@/utils/helpers";

function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [reports, setReports] = useState([]);
  const [posts, setPosts] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [dashboardResponse, reportsResponse, postsResponse, videosResponse] =
          await Promise.all([
            getAdminDashboard(),
            getAllReports(),
            getPosts(),
            getVideos(),
          ]);
        setData(dashboardResponse);
        setReports(reportsResponse.reports || []);
        setPosts(postsResponse.posts || []);
        setVideos(videosResponse.videos || []);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load admin dashboard"));
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const stats = useMemo(() => {
    return [
      {
        label: "Platform users",
        value: data?.stats?.totalUsers || 0,
        accent: "from-slate-900 via-slate-800 to-slate-700",
        detail: `${data?.stats?.totalAdmins || 0} admins supervising the workspace`,
      },
      {
        label: "Analyses processed",
        value: data?.stats?.totalAnalyses || 0,
        accent: "from-emerald-500 via-emerald-400 to-teal-400",
        detail: `${data?.stats?.reviewedAnalyses || 0} reviewed and ${data?.stats?.pendingAnalyses || 0} pending`,
      },
      {
        label: "Reports issued",
        value: data?.stats?.totalReports || 0,
        accent: "from-sky-500 via-cyan-400 to-teal-400",
        detail: `${reports.length} report records loaded in this view`,
      },
      {
        label: "Verification backlog",
        value: data?.stats?.unverifiedUsers || 0,
        accent: "from-amber-500 via-orange-400 to-rose-400",
        detail: `${data?.verification?.patientsPendingVerification || 0} patients and ${data?.verification?.doctorsPendingVerification || 0} doctors`,
      },
    ];
  }, [data, reports.length]);

  if (loading) {
    return <Loader label="Loading admin dashboard..." />;
  }

  const analysisColumns = [
    {
      key: "patient",
      header: "Patient",
      render: (analysis) => (
        <div>
          <p className="font-medium text-slate-700 dark:text-white">{analysis.patient?.name || "Removed user"}</p>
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
      key: "createdAt",
      header: "Submitted",
      render: (analysis) => formatDate(analysis.createdAt, { withTime: true }),
    },
  ];

  const reportColumns = [
    {
      key: "patient",
      header: "Patient",
      render: (report) => (
        <div>
          <p className="font-medium text-slate-700 dark:text-white">
            {report.patient?.fullName || report.patient?.name || "Removed user"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-300">{report.patient?.email || ""}</p>
        </div>
      ),
    },
    {
      key: "doctor",
      header: "Doctor",
      render: (report) => (
        <div>
          <p className="font-medium text-slate-700 dark:text-white">{report.doctor?.name || "Removed user"}</p>
          <p className="text-xs text-slate-500 dark:text-slate-300">{report.doctor?.email || ""}</p>
        </div>
      ),
    },
    {
      key: "result",
      header: "Result",
      render: (report) => report.result || "-",
    },
    {
      key: "date",
      header: "Date",
      render: (report) => formatDate(report.date || report.createdAt, { withTime: true }),
    },
  ];

  const appointmentCards = (data?.appointmentsByStatus || []).map((entry) => ({
    label: entry._id,
    value: entry.count,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Platform overview with live user and content signals"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/users"
              className="inline-flex rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              Open user management
            </Link>
            <Link
              to="/admin/content"
              className="inline-flex rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Manage content
            </Link>
          </div>
        }
      />

      {error ? <Card title="Dashboard unavailable"><p className="text-sm text-rose-600">{error}</p></Card> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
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

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card
          title="Operational pulse"
          subtitle="A quick read on review velocity, appointment load, and verification work."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[26px] bg-slate-50 p-5 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-300">Review completion rate</p>
              <p className="mt-3 text-4xl font-semibold text-slate-950 dark:text-white">
                {data?.stats?.totalAnalyses
                  ? Math.round(((data?.stats?.reviewedAnalyses || 0) / data.stats.totalAnalyses) * 100)
                  : 0}
                %
              </p>
              <div className="mt-4 h-3 rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                  style={{
                    width: `${data?.stats?.totalAnalyses
                      ? Math.round(((data?.stats?.reviewedAnalyses || 0) / data.stats.totalAnalyses) * 100)
                      : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-[26px] bg-slate-50 p-5 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-300">Appointment statuses</p>
              <div className="mt-4 space-y-3">
                {appointmentCards.length ? (
                  appointmentCards.map((entry) => (
                    <div key={entry.label} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 dark:bg-slate-950">
                      <p className="text-sm font-medium capitalize text-slate-700 dark:text-white">{entry.label}</p>
                      <p className="text-lg font-semibold text-slate-950 dark:text-white">{entry.value}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-300">No appointment status data yet.</p>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Card title="Recent user onboarding" subtitle="Latest patient and doctor accounts created in the workspace.">
          <div className="space-y-4">
            {[...(data?.recentUsers?.patients || []), ...(data?.recentUsers?.doctors || [])]
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              .slice(0, 6)
              .map((user) => (
                <div
                  key={`${user._id}-${user.email}`}
                  className="flex items-center justify-between rounded-[22px] border border-slate-100 bg-slate-50 px-4 py-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-medium text-slate-700 dark:text-white">{user.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-300">{user.email}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={user.isEmailVerified ? "confirmed" : "pending"} />
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-300">{formatDate(user.createdAt)}</p>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      </div>

      <Card title="Latest analyses" subtitle="Recent cases entering the platform.">
        <Table
          columns={analysisColumns}
          data={data?.latestAnalyses || []}
          emptyMessage="No analyses were returned."
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Latest reports">
          <Table
            columns={reportColumns}
            data={reports.slice(0, 5)}
            emptyMessage="No reports were returned."
          />
        </Card>

        <Card title="Content activity" subtitle="Published posts and videos visible on the landing page.">
          <div className="grid gap-4">
            <div className="rounded-[24px] bg-slate-50 p-4 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-300">Posts</p>
              <p className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">{posts.length}</p>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
                Latest: {posts[0]?.title || "No posts yet"}
              </p>
            </div>
            <div className="rounded-[24px] bg-slate-50 p-4 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-300">Videos</p>
              <p className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">{videos.length}</p>
              {videos[0]?.filePath ? (
                <video
                  src={buildUploadUrl(uploadsBaseUrl, videos[0].filePath)}
                  className="mt-4 h-40 w-full rounded-[20px] bg-slate-100 object-cover"
                  muted
                  playsInline
                  controls
                />
              ) : (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">No videos yet.</p>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default AdminDashboardPage;
