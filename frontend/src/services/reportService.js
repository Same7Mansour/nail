import { api } from "@/services/api";

export async function getAllReports() {
  const response = await api.get("/reports");
  return response.data;
}

export async function getDoctorReports() {
  const response = await api.get("/reports/doctor/my");
  return response.data;
}

export async function getPatientReports() {
  const response = await api.get("/reports/patient/my");
  return response.data;
}

export async function createReport(payload) {
  const response = await api.post("/reports", payload);
  return response.data;
}

export async function updateReport(id, payload) {
  const response = await api.put(`/reports/${id}`, payload);
  return response.data;
}

export async function deleteReport(id) {
  const response = await api.delete(`/reports/${id}`);
  return response.data;
}
