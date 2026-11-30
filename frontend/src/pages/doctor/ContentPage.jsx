import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Loader from "@/components/ui/Loader";
import PageHeader from "@/components/common/PageHeader";
import { getPosts, getVideos } from "@/services/publicService";
import { extractErrorMessage, formatDate } from "@/utils/helpers";

function DoctorContentPage() {
  const [posts, setPosts] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadContent = async () => {
      try {
        const [postsResponse, videosResponse] = await Promise.all([
          getPosts(),
          getVideos(),
        ]);
        setPosts(postsResponse.posts || []);
        setVideos(videosResponse.videos || []);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load public content"));
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Public posts and videos"
        description="Doctors can consume the public content feed, but doctor post creation is not available in the current backend."
      />

      <Card title="Backend limitation" subtitle="What the API supports today">
        <p className="text-sm leading-6 text-slate-600">
          Doctor post creation is not available in the current backend. Posts and videos can only be created by admins through `/api/posts` and `/api/videos`.
        </p>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Posts" subtitle="Public posts feed.">
          {loading ? <Loader /> : null}
          {!loading && error ? <p className="text-sm text-rose-600">{error}</p> : null}
          {!loading && !error && (
            <div className="space-y-4">
              {posts.map((post) => (
                <div key={post._id} className="rounded-[24px] border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm leading-6 text-slate-700">{post.content}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    {formatDate(post.publishAt || post.date || post.createdAt)}
                  </p>
                </div>
              ))}
              {!posts.length ? <p className="text-sm text-slate-500">No posts found.</p> : null}
            </div>
          )}
        </Card>

        <Card title="Videos" subtitle="Public video records feed.">
          {loading ? <Loader /> : null}
          {!loading && error ? <p className="text-sm text-rose-600">{error}</p> : null}
          {!loading && !error && (
            <div className="space-y-4">
              {videos.map((video) => (
                <div key={video._id} className="rounded-[24px] border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-700">{video.filePath}</p>
                  <p className="mt-3 text-xs text-slate-500">{formatDate(video.date)}</p>
                </div>
              ))}
              {!videos.length ? <p className="text-sm text-slate-500">No videos found.</p> : null}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default DoctorContentPage;
