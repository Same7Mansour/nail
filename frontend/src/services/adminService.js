import { api } from "@/services/api";

export async function getAdminDashboard() {
  const response = await api.get("/admin/dashboard");
  return response.data;
}

export async function getAdminUsers() {
  const response = await api.get("/admin/users");
  return response.data;
}

export async function deletePatientUser(patientId) {
  const response = await api.delete(`/admin/users/patients/${patientId}`);
  return response.data;
}

export async function deleteDoctorUser(doctorId) {
  const response = await api.delete(`/admin/users/doctors/${doctorId}`);
  return response.data;
}

export async function promotePatientToDoctor(patientId, payload) {
  const response = await api.post(`/admin/users/patients/${patientId}/promote`, payload);
  return response.data;
}
