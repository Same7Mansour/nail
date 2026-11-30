import { api } from "@/services/api";

export async function getConversations(params = {}) {
  const response = await api.get("/conversations", { params });
  return response.data;
}

export async function getConversationDetails(conversationId) {
  const response = await api.get(`/conversations/${conversationId}`);
  return response.data;
}

export async function createConversation(payload) {
  const response = await api.post("/conversations", payload);
  return response.data;
}

export async function purchaseConsultation(payload) {
  const response = await api.post("/conversations/purchase", payload);
  return response.data;
}

export async function sendConversationMessage(conversationId, payload) {
  const response = await api.post(`/conversations/${conversationId}/messages`, payload);
  return response.data;
}

export async function reportConversation(conversationId, payload) {
  const response = await api.post(`/conversations/${conversationId}/report`, payload);
  return response.data;
}

export async function updateConversationPayment(conversationId, payload) {
  const response = await api.patch(`/conversations/${conversationId}/payment`, payload);
  return response.data;
}

export async function updateConversationStatus(conversationId, payload) {
  const response = await api.patch(`/conversations/${conversationId}/status`, payload);
  return response.data;
}

export async function reviewConversation(conversationId, payload) {
  const response = await api.patch(`/conversations/${conversationId}/admin-review`, payload);
  return response.data;
}
