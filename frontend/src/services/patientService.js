import { api } from "@/services/api";

export async function getMyProfile() {
  const response = await api.get("/patient/profile");
  return response.data;
}

export async function createProfile(payload) {
  const response = await api.post("/patient/profile", payload);
  return response.data;
}

export async function updateProfile(payload) {
  const response = await api.put("/patient/profile", payload);
  return response.data;
}

export async function getDoctors() {
  const response = await api.get("/patient/doctors");
  return response.data;
}

export async function getNearbyDoctors({ lat, lng, radiusKm = 10 }) {
  const response = await api.get("/patient/doctors/nearby", {
    params: { lat, lng, radiusKm },
  });
  return response.data;
}
