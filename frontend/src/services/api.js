import axios from "axios";

export const serverUrl = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || `${serverUrl}/api`,
});

api.interceptors.request.use((config) => {
  const session = localStorage.getItem("nail-health-session");

  if (session) {
    const parsed = JSON.parse(session);
    if (parsed?.token) {
      config.headers.Authorization = `Bearer ${parsed.token}`;
    }
  }

  return config;
});

export const uploadsBaseUrl = serverUrl;
