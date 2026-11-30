import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Table from "@/components/ui/Table";
import PageHeader from "@/components/common/PageHeader";
import { getPatients } from "@/services/doctorService";
import {
  createReport,
  deleteReport,
  getDoctorReports,
  updateReport,
} from "@/services/reportService";
import { extractErrorMessage, formatDate } from "@/utils/helpers";

const initialForm = {
  patient: "",
  analysis: "",
  result: "",
  notes: "",
  date: "",
};

function DoctorReportsPage() {
  const [reports, setReports] = useState([]);
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingReport, setEditingReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const patientOptions = [
    { label: "Select patient", value: "" },
    ...patients.map((patient) => ({
      label: `${patient.fullName || patient.name} (${patient.email})`,
      value: patient._id,
    })),
  ];

  const loadData = async () => {
    try {
      const [reportsResponse, patientsResponse] = await Promise.all([
        getDoctorReports(),
        getPatients(),
      ]);
      setReports(reportsResponse.reports || []);
      setPatients(patientsResponse.patients || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load doctor reports"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingReport(null);
  };

  const preparePayload = () => ({
    patient: form.patient,
    analysis: form.analysis.trim() ? form.analysis.trim() : undefined,
    result: form.result,
    notes: form.notes,
    date: form.date || undefined,
  });

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editingReport) {
        const response = await updateReport(editingReport._id, preparePayload());
        setMessage(response.message || "Report updated successfully");
      } else {
        const response = await createReport(preparePayload());
        setMessage(response.message || "Report created successfully");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to save report"));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (report) => {
    setEditingReport(report);
    setForm({
      patient: report.patient?._id || "",
      analysis: report.analysis?._id || "",
      result: report.result || "",
      notes: report.notes || "",
      date: report.date ? new Date(report.date).toISOString().slice(0, 16) : "",
    });
  };

  const handleDelete = async (report) => {
    const confirmed = window.confirm("Delete this report?");
    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await deleteReport(report._id);
      setMessage(response.message || "Report deleted successfully");
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to delete report"));
    }
  };

  const columns = [
    {
      key: "patient",
      header: "Patient",
      render: (report) => (
        <div>
          <p className="font-medium text-slate-700">
            {report.patient?.fullName || report.patient?.name || "-"}
          </p>
          <p className="text-xs text-slate-500">{report.patient?.email || ""}</p>
        </div>
      ),
    },
    {
      key: "analysis",
      header: "Analysis",
      render: (report) => report.analysis?._id || "No linked analysis",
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
    {
      key: "actions",
      header: "Actions",
      render: (report) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => startEdit(report)}>
            Edit
          </Button>
          <Button variant="danger" onClick={() => handleDelete(report)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reports"
        title="Doctor reports"
        description="Doctors can create, update, and delete their own reports through `/api/reports`."
      />

      <Card title="Create report" subtitle="At least one of result, notes, or analysis id is required by the backend.">
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
          <Input
            label="Patient"
            name="patient"
            as="select"
            value={form.patient}
            onChange={onChange}
            options={patientOptions}
            required
          />
          <Input
            label="Analysis ID"
            name="analysis"
            value={form.analysis}
            onChange={onChange}
            placeholder="Optional analysis id"
          />
          <Input
            label="Date"
            name="date"
            type="datetime-local"
            value={form.date}
            onChange={onChange}
          />
          <div />
          <div className="sm:col-span-2">
            <Input
              label="Result"
              name="result"
              as="textarea"
              rows="4"
              value={form.result}
              onChange={onChange}
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              label="Notes"
              name="notes"
              as="textarea"
              rows="4"
              value={form.notes}
              onChange={onChange}
            />
          </div>
          <div className="sm:col-span-2">
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          </div>
          <div className="sm:col-span-2 flex gap-3">
            <Button type="submit" loading={saving}>
              {editingReport ? "Update report" : "Create report"}
            </Button>
            {editingReport ? (
              <Button type="button" variant="secondary" onClick={resetForm}>
                Cancel edit
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <Card title="My reports" subtitle="Reports created by the currently logged-in doctor.">
        <Table
          columns={columns}
          data={reports}
          loading={loading}
          emptyMessage="No reports are available yet."
        />
      </Card>

      <Modal
        open={Boolean(editingReport)}
        title="Editing report"
        onClose={resetForm}
      >
        <p className="text-sm text-slate-600">
          The main report form is already filled with this report's values. Update the fields there, then press
          <span className="font-medium text-slate-900"> Update report</span>.
        </p>
      </Modal>
    </div>
  );
}

export default DoctorReportsPage;
