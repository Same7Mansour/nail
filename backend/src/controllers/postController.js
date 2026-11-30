const Post = require("../models/Post");

const postPopulate = {
    path: "admin",
    select: "name email role",
};

const parseDateValue = (value, fallback = undefined) => {
    if (value === undefined) {
        return fallback;
    }

    if (value === null || value === "") {
        return null;
    }

    const parsedDate = new Date(value);

    if (Number.isNaN(parsedDate.getTime())) {
        return fallback;
    }

    return parsedDate;
};

const validatePostSchedule = (publishAt, expiresAt) => {
    if (publishAt && expiresAt && expiresAt.getTime() <= publishAt.getTime()) {
        return "Post deadline must be after the publish date.";
    }

    return null;
};

const visiblePostsQuery = (now = new Date()) => ({
    $and: [{
            $or: [
                { publishAt: { $exists: false } },
                { publishAt: { $lte: now } },
            ],
        },
        {
            $or: [
                { expiresAt: null },
                { expiresAt: { $exists: false } },
                { expiresAt: { $gt: now } },
            ],
        },
    ],
});

const createPost = async(req, res) => {
    try {
        const date = parseDateValue(req.body.date, new Date()) || new Date();
        const publishAt = parseDateValue(req.body.publishAt, date) || date;
        const expiresAt = parseDateValue(req.body.expiresAt, null);
        const scheduleError = validatePostSchedule(publishAt, expiresAt);

        if (scheduleError) {
            return res.status(400).json({ message: scheduleError });
        }

        const post = await Post.create({
            admin: req.user._id,
            title: req.body.title.trim(),
            content: req.body.content.trim(),
            date,
            publishAt,
            expiresAt,
        });

        const populatedPost = await Post.findById(post._id).populate(postPopulate);

        return res.status(201).json({
            message: "Post created successfully",
            post: populatedPost,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error creating post",
            error: error.message,
        });
    }
};

const getAllPosts = async(req, res) => {
    try {
        const posts = await Post.find(visiblePostsQuery())
            .populate(postPopulate)
            .sort({ publishAt: -1, createdAt: -1 });

        return res.status(200).json({
            message: "Posts fetched successfully",
            count: posts.length,
            posts,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching posts",
            error: error.message,
        });
    }
};

const getAdminPosts = async(req, res) => {
    try {
        const posts = await Post.find()
            .populate(postPopulate)
            .sort({ publishAt: -1, createdAt: -1 });

        return res.status(200).json({
            message: "Admin posts fetched successfully",
            count: posts.length,
            posts,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching admin posts",
            error: error.message,
        });
    }
};

const getPostById = async(req, res) => {
    try {
        const post = await Post.findOne({
                _id: req.params.id,
                ...visiblePostsQuery(),
            })
            .populate(postPopulate);

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        return res.status(200).json({
            message: "Post fetched successfully",
            post,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching post",
            error: error.message,
        });
    }
};

const updatePost = async(req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        const nextDate =
            req.body.date !== undefined ?
            (parseDateValue(req.body.date, post.date || post.createdAt) || post.date || post.createdAt) :
            post.date;
        const nextPublishAt =
            req.body.publishAt !== undefined ?
            (parseDateValue(req.body.publishAt, nextDate) || nextDate) :
            (req.body.date !== undefined ? nextDate : (post.publishAt || post.date || post.createdAt));
        const nextExpiresAt =
            req.body.expiresAt !== undefined ?
            parseDateValue(req.body.expiresAt, null) :
            post.expiresAt;
        const scheduleError = validatePostSchedule(nextPublishAt, nextExpiresAt);

        if (scheduleError) {
            return res.status(400).json({ message: scheduleError });
        }

        if (req.body.title !== undefined) {
            post.title = req.body.title.trim();
        }

        if (req.body.content !== undefined) {
            post.content = req.body.content.trim();
        }

        if (req.body.date !== undefined) {
            post.date = nextDate;
            post.publishAt = nextPublishAt;
        }

        if (req.body.publishAt !== undefined) {
            post.publishAt = nextPublishAt;
        }

        if (req.body.expiresAt !== undefined) {
            post.expiresAt = nextExpiresAt;
        }

        await post.save();

        const populatedPost = await Post.findById(post._id).populate(postPopulate);

        return res.status(200).json({
            message: "Post updated successfully",
            post: populatedPost,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error updating post",
            error: error.message,
        });
    }
};

const deletePost = async(req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        await post.deleteOne();

        return res.status(200).json({
            message: "Post deleted successfully",
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error deleting post",
            error: error.message,
        });
    }
};

module.exports = {
    createPost,
    getAllPosts,
    getAdminPosts,
    getPostById,
    updatePost,
    deletePost,
};
