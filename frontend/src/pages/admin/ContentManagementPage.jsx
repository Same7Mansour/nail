import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Table from "@/components/ui/Table";
import PageHeader from "@/components/common/PageHeader";
import { uploadsBaseUrl } from "@/services/api";
import {
  createPost,
  createVideo,
  deletePost,
  deleteVideo,
  getAdminPosts,
  getVideos,
  updatePost,
  updateVideo,
} from "@/services/contentService";
import { buildUploadUrl, extractErrorMessage, formatDate } from "@/utils/helpers";

const initialPostForm = {
  title: "",
  content: "",
  date: "",
  expiresAt: "",
};

const initialVideoForm = {
  videoFile: null,
  date: "",
};

function AdminContentManagementPage() {
  const [posts, setPosts] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [postForm, setPostForm] = useState(initialPostForm);
  const [videoForm, setVideoForm] = useState(initialVideoForm);
  const [editingPost, setEditingPost] = useState(null);
  const [editingVideo, setEditingVideo] = useState(null);
  const [savingPost, setSavingPost] = useState(false);
  const [savingVideo, setSavingVideo] = useState(false);
  const [pageError, setPageError] = useState("");
  const [pageMessage, setPageMessage] = useState("");
  const [postError, setPostError] = useState("");
  const [postMessage, setPostMessage] = useState("");
  const [videoError, setVideoError] = useState("");
  const [videoMessage, setVideoMessage] = useState("");

  const loadContent = async () => {
    try {
      const [postsResponse, videosResponse] = await Promise.all([getAdminPosts(), getVideos()]);
      setPosts(postsResponse.posts || []);
      setVideos(videosResponse.videos || []);
    } catch (err) {
      setPageError(extractErrorMessage(err, "Unable to load admin content"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, []);

  const onPostChange = (event) => {
    const { name, value } = event.target;
    setPostForm((current) => ({ ...current, [name]: value }));
  };

  const onVideoChange = (event) => {
    const { name, value } = event.target;
    setVideoForm((current) => ({ ...current, [name]: value }));
  };

  const onVideoFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setVideoForm((current) => ({ ...current, videoFile: file }));
  };

  const resetPostForm = () => {
    setPostForm(initialPostForm);
    setEditingPost(null);
  };

  const resetVideoForm = () => {
    setVideoForm(initialVideoForm);
    setEditingVideo(null);
  };

  const handlePostSubmit = async (event) => {
    event.preventDefault();
    setSavingPost(true);
    setPostError("");
    setPostMessage("");
    setPageError("");
    setPageMessage("");

    try {
      if (postForm.date && postForm.expiresAt && new Date(postForm.expiresAt) <= new Date(postForm.date)) {
        setPostError("Deadline must be after the publish date.");
        setSavingPost(false);
        return;
      }

      const payload = {
        title: postForm.title,
        content: postForm.content,
        date: postForm.date || undefined,
        expiresAt: postForm.expiresAt || null,
      };

      const response = editingPost
        ? await updatePost(editingPost._id, payload)
        : await createPost(payload);

      setPostMessage(response.message || "Post saved successfully");
      resetPostForm();
      await loadContent();
    } catch (err) {
      setPostError(extractErrorMessage(err, "Unable to save post"));
    } finally {
      setSavingPost(false);
    }
  };

  const handleVideoSubmit = async (event) => {
    event.preventDefault();
    setSavingVideo(true);
    setVideoError("");
    setVideoMessage("");
    setPageError("");
    setPageMessage("");

    try {
      const payload = new FormData();

      if (videoForm.videoFile) {
        payload.append("video", videoForm.videoFile);
      }

      if (videoForm.date) {
        payload.append("date", videoForm.date);
      }

      const response = editingVideo
        ? await updateVideo(editingVideo._id, payload)
        : await createVideo(payload);

      setVideoMessage(response.message || "Video saved successfully");
      resetVideoForm();
      await loadContent();
    } catch (err) {
      setVideoError(extractErrorMessage(err, "Unable to save video"));
    } finally {
      setSavingVideo(false);
    }
  };

  const startPostEdit = (post) => {
    setEditingPost(post);
    setPostForm({
      title: post.title || "",
      content: post.content || "",
      date: (post.publishAt || post.date) ? new Date(post.publishAt || post.date).toISOString().slice(0, 16) : "",
      expiresAt: post.expiresAt ? new Date(post.expiresAt).toISOString().slice(0, 16) : "",
    });
  };

  const startVideoEdit = (video) => {
    setEditingVideo(video);
    setVideoForm({
      videoFile: null,
      date: video.date ? new Date(video.date).toISOString().slice(0, 16) : "",
    });
  };

  const handleDeletePost = async (post) => {
    const confirmed = window.confirm("Delete this post?");
    if (!confirmed) return;

    setPageError("");
    setPageMessage("");

    try {
      const response = await deletePost(post._id);
      setPageMessage(response.message || "Post deleted successfully");
      await loadContent();
    } catch (err) {
      setPageError(extractErrorMessage(err, "Unable to delete post"));
    }
  };

  const handleDeleteVideo = async (video) => {
    const confirmed = window.confirm("Delete this video?");
    if (!confirmed) return;

    setPageError("");
    setPageMessage("");

    try {
      const response = await deleteVideo(video._id);
      setPageMessage(response.message || "Video deleted successfully");
      await loadContent();
    } catch (err) {
      setPageError(extractErrorMessage(err, "Unable to delete video"));
    }
  };

  const postColumns = [
    {
      key: "title",
      header: "Title",
      render: (post) => post.title || "-",
    },
    {
      key: "content",
      header: "Content",
      render: (post) => post.content,
    },
    {
      key: "admin",
      header: "Created by",
      render: (post) => post.admin?.name || post.admin?.email || "-",
    },
    {
      key: "publishAt",
      header: "Publish from",
      render: (post) => formatDate(post.publishAt || post.date || post.createdAt, { withTime: true }),
    },
    {
      key: "expiresAt",
      header: "Deadline",
      render: (post) => formatDate(post.expiresAt, { withTime: true }),
    },
    {
      key: "status",
      header: "Status",
      render: (post) => {
        const now = Date.now();
        const publishAt = new Date(post.publishAt || post.date || post.createdAt).getTime();
        const expiresAt = post.expiresAt ? new Date(post.expiresAt).getTime() : null;
        const statusLabel = expiresAt !== null && expiresAt <= now
          ? "Expired"
          : publishAt > now
            ? "Scheduled"
            : "Active";
        const statusClass = statusLabel === "Expired"
          ? "bg-rose-100 text-rose-700"
          : statusLabel === "Scheduled"
            ? "bg-amber-100 text-amber-700"
            : "bg-emerald-100 text-emerald-700";

        return (
          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusClass}`}>
            {statusLabel}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (post) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => startPostEdit(post)}>
            Edit
          </Button>
          <Button variant="danger" onClick={() => handleDeletePost(post)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const videoColumns = [
    {
      key: "admin",
      header: "Created by",
      render: (video) => video.admin?.name || video.admin?.email || "-",
    },
    {
      key: "date",
      header: "Date",
      render: (video) => formatDate(video.date || video.createdAt, { withTime: true }),
    },
    {
      key: "actions",
      header: "Actions",
      render: (video) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => startVideoEdit(video)}>
            Edit
          </Button>
          <Button variant="danger" onClick={() => handleDeleteVideo(video)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Posts and videos"
      />

      {pageError ? (
        <Card title="Action failed">
          <p className="text-sm text-rose-600">{pageError}</p>
        </Card>
      ) : null}

      {pageMessage ? (
        <Card title="Action completed">
          <p className="text-sm text-emerald-700">{pageMessage}</p>
        </Card>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={editingPost ? "Edit post" : "Create post"}>
          <form className="space-y-4" onSubmit={handlePostSubmit}>
            <Input
              label="Post title"
              name="title"
              value={postForm.title}
              onChange={onPostChange}
              required
            />
            <Input
              label="Post content"
              name="content"
              as="textarea"
              rows="6"
              value={postForm.content}
              onChange={onPostChange}
              required
            />
            <Input
              label="Publish from"
              name="date"
              type="datetime-local"
              value={postForm.date}
              onChange={onPostChange}
            />
            <Input
              label="Deadline"
              name="expiresAt"
              type="datetime-local"
              value={postForm.expiresAt}
              onChange={onPostChange}
            />
            {postError ? <p className="text-sm text-rose-600">{postError}</p> : null}
            {postMessage ? <p className="text-sm text-emerald-700">{postMessage}</p> : null}
            <div className="flex gap-3">
              <Button type="submit" loading={savingPost}>
                {editingPost ? "Update post" : "Create post"}
              </Button>
              {editingPost ? (
                <Button type="button" variant="secondary" onClick={resetPostForm}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        </Card>

        <Card title={editingVideo ? "Edit video" : "Upload video"}>
          <form className="space-y-4" onSubmit={handleVideoSubmit}>
            <label className="field-shell">
              <span className="text-sm font-medium text-slate-700">Video file</span>
              <input
                type="file"
                accept="video/*"
                onChange={onVideoFileChange}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
              />
            </label>
            <Input
              label="Date"
              name="date"
              type="datetime-local"
              value={videoForm.date}
              onChange={onVideoChange}
            />
            {videoError ? <p className="text-sm text-rose-600">{videoError}</p> : null}
            {videoMessage ? <p className="text-sm text-emerald-700">{videoMessage}</p> : null}
            <div className="flex gap-3">
              <Button type="submit" loading={savingVideo}>
                {editingVideo ? "Update video" : "Upload video"}
              </Button>
              {editingVideo ? (
                <Button type="button" variant="secondary" onClick={resetVideoForm}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Posts">
          <Table
            columns={postColumns}
            data={posts}
            loading={loading}
            emptyMessage="No posts are available."
          />
        </Card>

        <Card title="Videos" subtitle="A cleaner gallery view with improved player controls.">
          {loading ? (
            <Table columns={videoColumns} data={[]} loading />
          ) : !videos.length ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
              No videos are available.
            </div>
          ) : (
            <div className="grid gap-4">
              {videos.map((video) => (
                <article key={video._id} className="video-shell p-3">
                  <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-center">
                    <div className="rounded-[24px] bg-slate-100 p-1 dark:bg-slate-950">
                      <video
                        src={buildUploadUrl(uploadsBaseUrl, video.filePath)}
                        className="video-player aspect-[4/3]"
                        playsInline
                        preload="metadata"
                        controls
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-700">
                            Video asset
                          </p>
                          <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                            {video.admin?.name || video.admin?.email || "Admin upload"}
                          </p>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                            Uploaded {formatDate(video.date || video.createdAt, { withTime: true })}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button variant="secondary" onClick={() => startVideoEdit(video)}>
                            Edit
                          </Button>
                          <Button variant="danger" onClick={() => handleDeleteVideo(video)}>
                            Delete
                          </Button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-[20px] bg-slate-50 px-4 py-3 dark:bg-slate-800">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-300">
                            File path
                          </p>
                          <p className="mt-2 truncate text-sm font-medium text-slate-700 dark:text-white">
                            {video.filePath}
                          </p>
                        </div>
                        <div className="rounded-[20px] bg-slate-50 px-4 py-3 dark:bg-slate-800">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-300">
                            Created by
                          </p>
                          <p className="mt-2 text-sm font-medium text-slate-700 dark:text-white">
                            {video.admin?.email || "-"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default AdminContentManagementPage;
