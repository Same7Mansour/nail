import { api } from "@/services/api";

export async function getPosts() {
  const response = await api.get("/posts");
  return response.data;
}

export async function getAdminPosts() {
  const response = await api.get("/posts/admin/all");
  return response.data;
}

export async function getVideos() {
  const response = await api.get("/videos");
  return response.data;
}

export async function createPost(payload) {
  const response = await api.post("/posts", payload);
  return response.data;
}

export async function updatePost(id, payload) {
  const response = await api.put(`/posts/${id}`, payload);
  return response.data;
}

export async function deletePost(id) {
  const response = await api.delete(`/posts/${id}`);
  return response.data;
}

export async function createVideo(payload) {
  const isFormData = payload instanceof FormData;
  const response = await api.post(
    "/videos",
    payload,
    isFormData
      ? {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      : undefined
  );
  return response.data;
}

export async function updateVideo(id, payload) {
  const isFormData = payload instanceof FormData;
  const response = await api.put(
    `/videos/${id}`,
    payload,
    isFormData
      ? {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      : undefined
  );
  return response.data;
}

export async function deleteVideo(id) {
  const response = await api.delete(`/videos/${id}`);
  return response.data;
}
