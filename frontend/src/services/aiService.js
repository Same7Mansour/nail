import { api } from "@/services/api";

export async function analyzeAiText(text) {
  const response = await api.post("/ai/analyze", { text });
  return response.data?.data || response.data;
}

export async function startAiChat(analysisContext = null) {
  const response = await api.post("/ai/chat/start", { analysisContext });
  return response.data?.data || response.data;
}

export async function sendAiChatMessage(conversationId, message) {
  const response = await api.post("/ai/chat/message", {
    conversationId,
    message,
  });
  return response.data?.data || response.data;
}

export async function getAiChatConversation(conversationId) {
  const response = await api.get(`/ai/chat/${conversationId}`);
  return response.data?.data || response.data;
}

export async function predictAiImage(file) {
  const payload = new FormData();
  payload.append("image", file);

  const response = await api.post("/ai/predict", payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data?.data || response.data;
}
