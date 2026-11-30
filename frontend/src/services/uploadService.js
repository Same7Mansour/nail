import { api } from "@/services/api";

export async function uploadImage(file) {
  const payload = new FormData();
  payload.append("image", file);

  const response = await api.post("/upload", payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
}
