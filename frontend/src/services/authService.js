import { api } from "@/services/api";

const authPaths = {
  admin: {
    login: "/auth/admin/login",
    register: "/auth/admin/register",
  },
  doctor: {
    login: "/doctor/login",
    register: "/doctor/register",
  },
  patient: {
    login: "/patient/login",
    register: "/patient/register",
  },
};

export async function login(role, payload) {
  const response = await api.post(authPaths[role].login, payload);
  return response.data;
}

export async function register(role, payload) {
  const response = await api.post(authPaths[role].register, payload);
  return response.data;
}

export async function forgotPassword(role, payload) {
  const response = await api.post(`/auth/${role}/forgot-password`, payload);
  return response.data;
}

export async function resetPassword(role, payload) {
  const response = await api.post(`/auth/${role}/reset-password`, payload);
  return response.data;
}

export async function verifyEmail(role, token) {
  const response = await api.get(`/auth/${role}/verify-email`, {
    params: { token },
  });
  return response.data;
}

export async function authenticateWithGoogle(role, payload) {
  const response = await api.post(`/auth/google/${role}`, payload);
  return response.data;
}
