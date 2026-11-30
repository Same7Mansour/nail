import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/common/PageHeader";
import Loader from "@/components/ui/Loader";
import { getPosts, getVideos } from "@/services/publicService";
import { extractErrorMessage, formatDate } from "@/utils/helpers";

function PatientContentPage() {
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
        title="Posts and video resources"
        description="Patients can read public posts and watch public video records. The current backend does not provide patient create APIs for posts or videos."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Create post" subtitle="Backend limitation">
          <p className="text-sm leading-6 text-slate-600">
            Patient post creation is not available in the current backend. Only admins can create posts through `/api/posts`.
          </p>
        </Card>
        <Card title="Submit video" subtitle="Backend limitation">
          <p className="text-sm leading-6 text-slate-600">
            Patient video submission is not available in the current backend. Only admins can create video records through `/api/videos`.
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Public posts" subtitle="Loaded from the public posts endpoint.">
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

        <Card title="Public videos" subtitle="Loaded from the public videos endpoint.">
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

export default PatientContentPage;
