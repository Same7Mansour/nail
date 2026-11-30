import { useEffect, useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import PageHeader from "@/components/common/PageHeader";
import { uploadsBaseUrl } from "@/services/api";
import {
  deleteDoctorUser,
  deletePatientUser,
  getAdminDashboard,
  getAdminUsers,
  promotePatientToDoctor,
} from "@/services/adminService";
import { extractErrorMessage, formatDate, resolveProfileImageSrc } from "@/utils/helpers";

function UsersManagementPage() {
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [promotionTarget, setPromotionTarget] = useState(null);
  const [promotionForm, setPromotionForm] = useState({
    specialization: "General nail care",
    experienceYears: "0",
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [dashboardResponse, usersResponse] = await Promise.all([
        getAdminDashboard(),
        getAdminUsers(),
      ]);

      setDashboard(dashboardResponse);
      setUsers([
        ...(usersResponse.patients || []).map((patient) => ({
          ...patient,
          userType: "patient",
        })),
        ...(usersResponse.doctors || []).map((doctor) => ({
          ...doctor,
          userType: "doctor",
        })),
      ]);
      setAdmins(usersResponse.admins || []);
      setError("");
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load user management data"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.userType === roleFilter;
      const matchesQuery =
        !normalizedQuery ||
        String(user.fullName || user.name || "").toLowerCase().includes(normalizedQuery) ||
        String(user.email || "").toLowerCase().includes(normalizedQuery) ||
        String(user.specialization || "").toLowerCase().includes(normalizedQuery);

      return matchesRole && matchesQuery;
    });
  }, [query, roleFilter, users]);

  const onDelete = async (user) => {
    const confirmed = window.confirm(
      `Delete ${user.fullName || user.name} (${user.userType}) from user management?`
    );

    if (!confirmed) {
      return;
    }

    setSubmitting(true);
    setActionMessage("");

    try {
      if (user.userType === "doctor") {
        await deleteDoctorUser(user._id);
      } else {
        await deletePatientUser(user._id);
      }

      setActionMessage(`${user.userType === "doctor" ? "Doctor" : "Patient"} deleted successfully.`);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to delete user."));
    } finally {
      setSubmitting(false);
    }
  };

  const onPromote = async (event) => {
    event.preventDefault();
    if (!promotionTarget) return;

    setSubmitting(true);
    setError("");
    setActionMessage("");

    try {
      const response = await promotePatientToDoctor(promotionTarget._id, promotionForm);
      setActionMessage(response.message || "Patient promoted successfully.");
      setPromotionTarget(null);
      setPromotionForm({
        specialization: "General nail care",
        experienceYears: "0",
      });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to promote patient."));
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: "image",
      header: "Image",
      render: (user) => (
        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-slate-100">
          {resolveProfileImageSrc(uploadsBaseUrl, user.profileImage, user.userType) ? (
            <img
              src={resolveProfileImageSrc(uploadsBaseUrl, user.profileImage, user.userType)}
              alt={user.fullName || user.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              None
            </span>
          )}
        </div>
      ),
    },
    {
      key: "name",
      header: "User",
      render: (user) => (
        <div>
          <p className="font-medium text-slate-700 dark:text-white">{user.fullName || user.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-300">{user.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (user) => <StatusBadge status={user.userType} />,
    },
    {
      key: "verification",
      header: "Email",
      render: (user) => (
        <StatusBadge status={user.isEmailVerified ? "confirmed" : "pending"} />
      ),
    },
    {
      key: "phone",
      header: "Phone",
      render: (user) => user.phone || "-",
    },
    {
      key: "specialization",
      header: "Specialization",
      render: (user) => user.specialization || "-",
    },
    {
      key: "createdAt",
      header: "Created",
      render: (user) => formatDate(user.createdAt),
    },
    {
      key: "actions",
      header: "Actions",
      render: (user) => (
        <div className="flex flex-wrap gap-2">
          {user.userType === "patient" ? (
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => {
                setPromotionTarget(user);
                setPromotionForm({
                  specialization: "General nail care",
                  experienceYears: "0",
                });
              }}
            >
              Promote to doctor
            </Button>
          ) : null}
          <Button
            type="button"
            variant="danger"
            disabled={submitting}
            onClick={() => onDelete(user)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const adminColumns = [
    {
      key: "name",
      header: "Admin",
      render: (admin) => (
        <div>
          <p className="font-medium text-slate-700 dark:text-white">{admin.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-300">{admin.email}</p>
        </div>
      ),
    },
    {
      key: "emailVerification",
      header: "Email",
      render: (admin) => <StatusBadge status={admin.isEmailVerified ? "confirmed" : "pending"} />,
    },
    {
      key: "createdAt",
      header: "Created",
      render: (admin) => formatDate(admin.createdAt),
    },
  ];

  const stats = [
    {
      label: "Total users",
      value: dashboard?.stats?.totalUsers || 0,
      tone: "from-slate-900 via-slate-800 to-slate-700",
    },
    {
      label: "Patients",
      value: dashboard?.stats?.totalPatients || 0,
      tone: "from-emerald-500 via-emerald-400 to-teal-400",
    },
    {
      label: "Doctors",
      value: dashboard?.stats?.totalDoctors || 0,
      tone: "from-sky-500 via-cyan-400 to-teal-400",
    },
    {
      label: "Awaiting verification",
      value: dashboard?.stats?.unverifiedUsers || 0,
      tone: "from-amber-500 via-orange-400 to-rose-400",
    },
  ];

  return (
    <>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Users management"
          title="Control access across patients, doctors, and admins"
          actions={
            <Button type="button" variant="secondary" onClick={loadData} disabled={loading || submitting}>
              Refresh
            </Button>
          }
        />

        {error ? <Card title="Action issue"><p className="text-sm text-rose-600">{error}</p></Card> : null}
        {actionMessage ? <Card title="Latest action"><p className="text-sm text-emerald-700">{actionMessage}</p></Card> : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={`overflow-hidden rounded-[28px] bg-gradient-to-br ${stat.tone} p-[1px] shadow-[0_18px_35px_rgba(15,23,42,0.08)]`}
            >
              <div className="h-full rounded-[27px] bg-white/95 p-5 dark:bg-slate-950/95">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-300">{stat.label}</p>
                <p className="mt-3 text-4xl font-semibold text-slate-950 dark:text-white">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <Card title="Active user directory" subtitle="Search, filter, promote, and remove accounts from one place.">
            <div className="mb-5 grid gap-3 md:grid-cols-[1fr_auto]">
              <Input
                label="Search"
                name="query"
                placeholder="Search by name, email, or specialization"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className="flex flex-wrap gap-2 self-end">
                {[
                  { value: "all", label: "All" },
                  { value: "patient", label: "Patients" },
                  { value: "doctor", label: "Doctors" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRoleFilter(option.value)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      roleFilter === option.value
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <Table
              columns={columns}
              data={filteredUsers}
              loading={loading}
              emptyMessage="No users match the current filters."
            />
          </Card>

          <div className="space-y-4">
            <Card title="Admin accounts" subtitle="Current administrators with their verification status.">
              <Table
                columns={adminColumns}
                data={admins}
                loading={loading}
                emptyMessage="No admin accounts are available."
              />
            </Card>

            <Card title="Quick notes">
              <div className="space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                <p>Promoting a patient creates a doctor account using the same email and password.</p>
                <p>Promoted patients disappear from the patient list and can continue signing in through the doctor portal.</p>
                <p>Delete actions remove the selected user from the current management view immediately after refresh.</p>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(promotionTarget)}
        title={`Promote ${promotionTarget?.fullName || promotionTarget?.name || "patient"} to doctor`}
        onClose={() => setPromotionTarget(null)}
      >
        <form className="space-y-4" onSubmit={onPromote}>
          <p className="text-sm leading-6 text-slate-500 dark:text-slate-300">
            This will create a doctor account with the same login credentials and move the user out of the patient portal.
          </p>
          <Input
            label="Specialization"
            name="specialization"
            value={promotionForm.specialization}
            onChange={(event) =>
              setPromotionForm((current) => ({ ...current, specialization: event.target.value }))
            }
            required
          />
          <Input
            label="Experience years"
            name="experienceYears"
            type="number"
            min="0"
            value={promotionForm.experienceYears}
            onChange={(event) =>
              setPromotionForm((current) => ({ ...current, experienceYears: event.target.value }))
            }
            required
          />
          <Button type="submit" loading={submitting}>
            Confirm promotion
          </Button>
        </form>
      </Modal>
    </>
  );
}

export default UsersManagementPage;
