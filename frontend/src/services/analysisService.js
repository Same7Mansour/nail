import { api } from "@/services/api";

export async function uploadAnalysis(formData) {
  const response = await api.post("/analysis", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  const payload = response.data;
  if (payload?.data) {
    return {
      success: payload.success,
      message: payload.message,
      ...payload.data,
    };
  }

  return payload;
}

export async function getMyAnalyses() {
  const response = await api.get("/analysis/my");
  return response.data;
}

export async function getMyAnalysisHistory() {
  const response = await api.get("/analysis/my-history");
  return response.data;
}

export async function getMyAnalysisById(id) {
  const response = await api.get(`/analysis/my/${id}`);
  const payload = response.data;
  return payload?.data ? payload.data : payload;
}

export async function getPendingAnalyses() {
  const response = await api.get("/analysis/pending");
  return response.data;
}

export async function getAllAnalyses() {
  const response = await api.get("/analysis");
  return response.data;
}

export async function reviewAnalysis(id, payload) {
  const response = await api.put(`/analysis/${id}/review`, payload);
  return response.data;
}
