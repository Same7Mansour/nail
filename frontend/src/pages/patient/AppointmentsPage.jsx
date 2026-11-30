import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Table from "@/components/ui/Table";
import StatusBadge from "@/components/ui/StatusBadge";
import PageHeader from "@/components/common/PageHeader";
import ClinicsMap from "@/components/common/ClinicsMap";
import { createAppointment, getMyAppointments } from "@/services/appointmentService";
import { getNearbyDoctors } from "@/services/patientService";
import { extractErrorMessage, formatDate } from "@/utils/helpers";

const initialForm = {
  doctor: "",
  appointmentDate: "",
  notes: "",
};

const objectIdPattern = /^[a-f\d]{24}$/i;

function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [location, setLocation] = useState(null);
  const [radiusKm, setRadiusKm] = useState(10);
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [doctorsError, setDoctorsError] = useState("");

  const loadAppointments = async () => {
    try {
      const response = await getMyAppointments();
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

  const loadDoctors = async (coords = location) => {
    if (!Number.isFinite(coords?.lat) || !Number.isFinite(coords?.lng)) return;
    setDoctorsLoading(true);
    setDoctorsError("");

    try {
      const response = await getNearbyDoctors({
        lat: coords.lat,
        lng: coords.lng,
        radiusKm,
      });
      setDoctors(response.doctors || []);
    } catch (err) {
      setDoctorsError(extractErrorMessage(err, "Unable to load nearby doctors"));
    } finally {
      setDoctorsLoading(false);
    }
  };

  const requestMyLocation = () => {
    if (!navigator.geolocation) {
      setDoctorsError("Geolocation is not supported in this browser.");
      return;
    }

    setDoctorsError("");
    setDoctorsLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coords = {
          lat: Number(position.coords.latitude),
          lng: Number(position.coords.longitude),
        };
        setLocation(coords);
        await loadDoctors(coords);
      },
      (geoError) => {
        setDoctorsLoading(false);
        setDoctorsError(geoError?.message || "Unable to access your location.");
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const onDoctorSelect = (doctor) => {
    setSelectedDoctor(doctor);
    setForm((current) => ({ ...current, doctor: doctor?._id || "" }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (!form.doctor || !objectIdPattern.test(form.doctor)) {
        setError("Choose a doctor from the map or the nearby doctors list before creating the appointment.");
        return;
      }

      if (!selectedDoctor?.acceptingAppointments) {
        setError("This doctor is not accepting appointments right now.");
        return;
      }

      if (!form.appointmentDate) {
        setError("Choose an appointment date first.");
        return;
      }

      const response = await createAppointment(form);
      setMessage(response.message || "Appointment created successfully");
      setForm(initialForm);
      setSelectedDoctor(null);
      await loadAppointments();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to create appointment"));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "doctor",
      header: "Doctor",
      render: (appointment) => (
        <div>
          <p className="font-medium text-slate-700">{appointment.doctor?.name || appointment.doctor || "-"}</p>
          <p className="text-xs text-slate-500">{appointment.doctor?.specialization || appointment.doctor?.email || ""}</p>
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
  ];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Appointments" title="Appointments" />

      <Card title="Nearby clinics">
        <div className="grid gap-4 lg:grid-cols-[1fr,420px]">
          <div className="space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[160px]">
                <Input
                  label="Radius (km)"
                  type="number"
                  min="1"
                  name="radiusKm"
                  value={radiusKm}
                  onChange={(event) => setRadiusKm(Number(event.target.value) || 10)}
                />
              </div>
              <Button type="button" onClick={requestMyLocation} loading={doctorsLoading}>
                Use my location
              </Button>
              {location ? (
                <Button type="button" variant="secondary" onClick={() => loadDoctors(location)} loading={doctorsLoading}>
                  Refresh
                </Button>
              ) : null}
            </div>

            {doctorsError ? <p className="text-sm text-rose-600">{doctorsError}</p> : null}

            <ClinicsMap
              center={location}
              radiusKm={radiusKm}
              doctors={doctors}
              selectedDoctorId={selectedDoctor?._id}
              onSelectDoctor={onDoctorSelect}
              className={doctorsLoading ? "opacity-70" : ""}
            />
          </div>

          <div className="space-y-3">
            <div className="rounded-[28px] border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                Selected doctor
              </p>
              {selectedDoctor ? (
                <div className="mt-3 space-y-2">
                  <p className="text-lg font-semibold text-slate-950">{selectedDoctor.name}</p>
                  <p className="text-sm text-slate-600">{selectedDoctor.specialization || selectedDoctor.email}</p>
                  {selectedDoctor.clinicAddress ? (
                    <p className="text-sm text-slate-600">{selectedDoctor.clinicAddress}</p>
                  ) : null}
                  {selectedDoctor.workingHours ? (
                    <p className="text-sm text-slate-600">Hours: {selectedDoctor.workingHours}</p>
                  ) : null}
                  <div>
                    <StatusBadge status={selectedDoctor.acceptingAppointments ? "confirmed" : "cancelled"} />
                  </div>
                  {!selectedDoctor.acceptingAppointments ? (
                    <p className="text-sm text-rose-600">
                      This doctor is currently unavailable for new appointments.
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-600">Select a doctor from the map to create an appointment.</p>
              )}
            </div>

            {doctorsLoading ? (
              <div className="rounded-[28px] border border-slate-200 bg-white p-5 text-sm text-slate-600">
                Loading doctors...
              </div>
            ) : (
              <div className="rounded-[28px] border border-slate-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-950">Nearby doctors</p>
                <div className="mt-3 max-h-[210px] space-y-2 overflow-y-auto pr-1">
                  {(doctors || []).slice(0, 20).map((doctor) => (
                    <button
                      key={doctor._id}
                      type="button"
                      onClick={() => onDoctorSelect(doctor)}
                      className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                        selectedDoctor?._id === doctor._id
                          ? "border-emerald-300 bg-emerald-50"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900">{doctor.name}</p>
                      <p className="text-xs text-slate-600">{doctor.specialization || doctor.email}</p>
                      {doctor.workingHours ? (
                        <p className="mt-1 text-xs text-slate-500">Hours: {doctor.workingHours}</p>
                      ) : null}
                    </button>
                  ))}
                  {doctors?.length ? null : (
                    <p className="text-sm text-slate-500">No doctors found in this area yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card title="Create appointment">
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
          <Input
            label="Selected doctor"
            name="doctorName"
            value={selectedDoctor?.name || ""}
            placeholder="Select a doctor from the map"
            disabled
            required
          />
          <Input
            label="Appointment date"
            name="appointmentDate"
            type="datetime-local"
            value={form.appointmentDate}
            onChange={onChange}
            min={new Date(Date.now() + 5 * 60 * 1000).toISOString().slice(0, 16)}
            required
          />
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
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
              Doctor ID
            </p>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
              {form.doctor || "Will appear automatically after selecting a doctor."}
            </div>
          </div>
          <div className="sm:col-span-2">
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          </div>
          <div className="sm:col-span-2">
            <Button
              type="submit"
              loading={saving}
              disabled={!selectedDoctor || !selectedDoctor.acceptingAppointments}
            >
              Create appointment
            </Button>
          </div>
        </form>
      </Card>

      <Card title="My appointments" subtitle="Appointments retrieved from `/api/appointments/my`.">
        <Table
          columns={columns}
          data={appointments}
          loading={loading}
          emptyMessage="No appointments found yet."
        />
      </Card>
    </div>
  );
}

export default PatientAppointmentsPage;
