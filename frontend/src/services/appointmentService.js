import { api } from "@/services/api";

export async function createAppointment(payload) {
  const response = await api.post("/appointments", payload);
  return response.data;
}

export async function getMyAppointments() {
  const response = await api.get("/appointments/my");
  return response.data;
}

export async function getDoctorAppointments() {
  const response = await api.get("/appointments/doctor");
  return response.data;
}

export async function getAllAppointments() {
  const response = await api.get("/appointments");
  return response.data;
}

export async function updateAppointmentStatus(id, payload) {
  const response = await api.put(`/appointments/${id}/status`, payload);
  return response.data;
}
