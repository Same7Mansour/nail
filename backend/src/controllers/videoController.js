const fs = require("fs/promises");
const path = require("path");

const Video = require("../models/Video");

const videoPopulate = {
    path: "admin",
    select: "name email role",
};

const resolveUploadPath = (filePath = "") => {
    const normalizedPath = String(filePath || "")
        .replace(/^\/+/, "")
        .replace(/\//g, path.sep);

    return path.resolve(__dirname, "../../", normalizedPath);
};

const removeFileIfExists = async(filePath) => {
    if (!filePath) {
        return;
    }

    try {
        await fs.unlink(resolveUploadPath(filePath));
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }
};

const createVideo = async(req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Video file is required",
            });
        }

        const video = await Video.create({
            admin: req.user._id,
            filePath: `/uploads/${req.file.filename}`,
            date: req.body.date || Date.now(),
        });

        const populatedVideo = await Video.findById(video._id).populate(videoPopulate);

        return res.status(201).json({
            message: "Video created successfully",
            video: populatedVideo,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error creating video",
            error: error.message,
        });
    }
};

const getAllVideos = async(req, res) => {
    try {
        const videos = await Video.find()
            .populate(videoPopulate)
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Videos fetched successfully",
            count: videos.length,
            videos,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching videos",
            error: error.message,
        });
    }
};

const getVideoById = async(req, res) => {
    try {
        const video = await Video.findById(req.params.id).populate(videoPopulate);

        if (!video) {
            return res.status(404).json({ message: "Video not found" });
        }

        return res.status(200).json({
            message: "Video fetched successfully",
            video,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching video",
            error: error.message,
        });
    }
};

const updateVideo = async(req, res) => {
    try {
        const video = await Video.findById(req.params.id);

        if (!video) {
            return res.status(404).json({ message: "Video not found" });
        }

        const previousFilePath = video.filePath;

        if (req.file) {
            video.filePath = `/uploads/${req.file.filename}`;
        }

        if (req.body.date !== undefined) {
            video.date = req.body.date;
        }

        await video.save();

        if (req.file && previousFilePath && previousFilePath !== video.filePath) {
            await removeFileIfExists(previousFilePath);
        }

        const populatedVideo = await Video.findById(video._id).populate(videoPopulate);

        return res.status(200).json({
            message: "Video updated successfully",
            video: populatedVideo,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error updating video",
            error: error.message,
        });
    }
};

const deleteVideo = async(req, res) => {
    try {
        const video = await Video.findById(req.params.id);

        if (!video) {
            return res.status(404).json({ message: "Video not found" });
        }

        const filePath = video.filePath;
        await video.deleteOne();
        await removeFileIfExists(filePath);

        return res.status(200).json({
            message: "Video deleted successfully",
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error deleting video",
            error: error.message,
        });
    }
};

module.exports = {
    createVideo,
    getAllVideos,
    getVideoById,
    updateVideo,
    deleteVideo,
};
