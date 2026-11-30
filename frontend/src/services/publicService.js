import { api } from "@/services/api";
export { getPosts, getVideos } from "@/services/contentService";

export async function getLandingStats() {
  const response = await api.get("/public/landing-stats");
  return response.data;
}
