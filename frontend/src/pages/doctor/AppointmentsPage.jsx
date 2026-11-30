import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Table from "@/components/ui/Table";
import StatusBadge from "@/components/ui/StatusBadge";
import PageHeader from "@/components/common/PageHeader";
import { APPOINTMENT_STATUSES } from "@/utils/constants";
import { getDoctorAppointments, updateAppointmentStatus } from "@/services/appointmentService";
import { extractErrorMessage, formatDate } from "@/utils/helpers";

function DoctorAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ status: "pending", notes: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadAppointments = async () => {
    try {
      const response = await getDoctorAppointments();
      setAppointments(response.appointments || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load appointments"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  const openModal = (appointment) => {
    setSelected(appointment);
    setForm({
      status: appointment.status,
      notes: appointment.notes || "",
    });
  };

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!selected) return;

    setSaving(true);
    setError("");

    try {
      await updateAppointmentStatus(selected._id, form);
      setSelected(null);
      await loadAppointments();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to update appointment"));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "patient",
      header: "Patient",
      render: (appointment) => (
        <div>
          <p className="font-medium text-slate-700">
            {appointment.patient?.fullName || appointment.patient?.name || "-"}
          </p>
          <p className="text-xs text-slate-500">{appointment.patient?.email || ""}</p>
        </div>
      ),
    },
    {
      key: "appointmentDate",
      header: "Date",
      render: (appointment) => formatDate(appointment.appointmentDate, { withTime: true }),
    },
    {
      key: "status",
      header: "Status",
      render: (appointment) => <StatusBadge status={appointment.status} />,
    },
    {
      key: "notes",
      header: "Notes",
      render: (appointment) => appointment.notes || "-",
    },
    {
      key: "actions",
      header: "Actions",
      render: (appointment) => (
        <Button variant="secondary" onClick={() => openModal(appointment)}>
          Update status
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Appointments"
        title="Doctor appointments"
        description="Doctors can review their appointment queue and update appointment status through the backend status endpoint."
      />

      {error ? <Card title="Appointments unavailable"><p className="text-sm text-rose-600">{error}</p></Card> : null}

      <Card title="My appointments" subtitle="Appointments from `/api/appointments/doctor`.">
        <Table
          columns={columns}
          data={appointments}
          loading={loading}
          emptyMessage="No appointments were found."
        />
      </Card>

      <Modal
        open={Boolean(selected)}
        title="Update appointment status"
        onClose={() => setSelected(null)}
      >
        <form className="space-y-4" onSubmit={onSubmit}>
          <Input
            label="Status"
            name="status"
            as="select"
            value={form.status}
            onChange={onChange}
            options={APPOINTMENT_STATUSES.map((status) => ({
              label: status.charAt(0).toUpperCase() + status.slice(1),
              value: status,
            }))}
          />
          <Input
            label="Notes"
            name="notes"
            as="textarea"
            rows="5"
            value={form.notes}
            onChange={onChange}
          />
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <Button type="submit" loading={saving}>
            Save changes
          </Button>
        </form>
      </Modal>
    </div>
  );
}

export default DoctorAppointmentsPage;
