import { api } from "@/services/api";

export async function getDoctorDashboard() {
  const response = await api.get("/doctor/dashboard");
  return response.data;
}

export async function getPatients() {
  const response = await api.get("/doctor/patients");
  return response.data;
}

export async function getPatientDetails(patientId) {
  const response = await api.get(`/doctor/patients/${patientId}`);
  return response.data;
}

export async function getMyDoctorProfile() {
  const response = await api.get("/doctor/profile");
  return response.data;
}

export async function updateMyDoctorProfile(payload) {
  const response = await api.put("/doctor/profile", payload);
  return response.data;
}
