import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Table from "@/components/ui/Table";
import Loader from "@/components/ui/Loader";
import PageHeader from "@/components/common/PageHeader";
import { uploadsBaseUrl } from "@/services/api";
import { getPatientDetails, getPatients } from "@/services/doctorService";
import { extractErrorMessage, formatDate, resolveProfileImageSrc } from "@/utils/helpers";

function PatientsListPage() {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientDetails, setPatientDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPatients = async () => {
      try {
        const response = await getPatients();
        setPatients(response.patients || []);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load patients"));
      } finally {
        setLoading(false);
      }
    };

    loadPatients();
  }, []);

  const openPatient = async (patient) => {
    setSelectedPatient(patient);
    setPatientDetails(null);
    setDetailsLoading(true);

    try {
      const response = await getPatientDetails(patient._id);
      setPatientDetails(response);
    } catch (err) {
      setPatientDetails({ error: extractErrorMessage(err, "Unable to load patient details") });
    } finally {
      setDetailsLoading(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Patient",
      render: (patient) => (
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
            {resolveProfileImageSrc(uploadsBaseUrl, patient.profileImage, "patient") ? (
              <img
                src={resolveProfileImageSrc(uploadsBaseUrl, patient.profileImage, "patient")}
                alt={patient.fullName || patient.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-sm font-semibold text-slate-400">
                {(patient.fullName || patient.name || "?").charAt(0)}
              </span>
            )}
          </div>
          <div>
            <p className="font-medium text-slate-700 dark:text-white">{patient.fullName || patient.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-300">{patient.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      render: (patient) => patient.phone || "-",
    },
    {
      key: "gender",
      header: "Gender",
      render: (patient) => patient.gender || "-",
    },
    {
      key: "createdAt",
      header: "Joined",
      render: (patient) => formatDate(patient.createdAt),
    },
    {
      key: "actions",
      header: "Actions",
      render: (patient) => (
        <Button variant="secondary" onClick={() => openPatient(patient)}>
          View details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Patients"
        title="Patient records"
        description="Doctors and admins can access the patient listing provided by `/api/doctor/patients`."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Total patients">
          <p className="text-3xl font-semibold text-ink">{patients.length}</p>
        </Card>
        <Card title="Completed profiles">
          <p className="text-3xl font-semibold text-ink">
            {patients.filter((patient) => patient.profileCompleted).length}
          </p>
        </Card>
        <Card title="With profile photo">
          <p className="text-3xl font-semibold text-ink">
            {patients.filter((patient) => patient.profileImage).length}
          </p>
        </Card>
      </div>

      <Card title="Patients list" subtitle="Names, contact fields, and profile info returned from the backend.">
        {error ? <p className="mb-4 text-sm text-rose-600">{error}</p> : null}
        <Table
          columns={columns}
          data={patients}
          loading={loading}
          emptyMessage="No patients are available."
        />
      </Card>

      <Modal
        open={Boolean(selectedPatient)}
        title={selectedPatient ? `${selectedPatient.fullName || selectedPatient.name} details` : "Patient details"}
        onClose={() => setSelectedPatient(null)}
      >
        {detailsLoading ? <Loader label="Loading patient details..." /> : null}
        {!detailsLoading && patientDetails?.error ? (
          <p className="text-sm text-rose-600">{patientDetails.error}</p>
        ) : null}
        {!detailsLoading && patientDetails && !patientDetails.error ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-[24px] bg-slate-50 p-4 dark:bg-slate-900">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[22px] bg-slate-100 dark:bg-slate-800">
                {resolveProfileImageSrc(uploadsBaseUrl, patientDetails.patientProfile?.profileImage, "patient") ? (
                  <img
                    src={resolveProfileImageSrc(uploadsBaseUrl, patientDetails.patientProfile?.profileImage, "patient")}
                    alt={patientDetails.patientProfile?.fullName || patientDetails.patientProfile?.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-semibold text-slate-400">
                    {(patientDetails.patientProfile?.fullName || patientDetails.patientProfile?.name || "?").charAt(0)}
                  </span>
                )}
              </div>
              <div>
                <p className="text-xl font-semibold text-slate-900 dark:text-white">
                  {patientDetails.patientProfile?.fullName || patientDetails.patientProfile?.name}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-300">
                  {patientDetails.patientProfile?.email}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                  {patientDetails.patientProfile?.phone || "No phone provided"}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Analysis count</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{patientDetails.analysisCount}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Latest analysis</p>
                <p className="mt-2 text-sm text-slate-700">
                  {patientDetails.latestAnalysis
                    ? formatDate(patientDetails.latestAnalysis.createdAt, { withTime: true })
                    : "No analyses yet"}
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Medical history</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                {patientDetails.patientProfile?.medicalHistory || "No medical history provided."}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Recent analyses</p>
              <div className="mt-3 space-y-3">
                {(patientDetails.analyses || []).slice(0, 5).map((analysis) => (
                  <div key={analysis._id} className="rounded-2xl border border-white bg-white px-4 py-3">
                    <div className="flex items-center justify-between gap-4">
                      <span className="truncate text-xs text-slate-500">{analysis.imageUrl}</span>
                      <span className="text-xs font-medium capitalize text-slate-700">{analysis.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default PatientsListPage;
