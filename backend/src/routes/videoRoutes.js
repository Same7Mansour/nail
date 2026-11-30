const express = require("express");
const router = express.Router();

const {
    createVideo,
    getAllVideos,
    getVideoById,
    updateVideo,
    deleteVideo,
} = require("../controllers/videoController");
const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const uploadVideo = require("../middlewares/videoUploadMiddleware");

router.get("/", getAllVideos);
router.get("/:id", getVideoById);
router.post(
    "/",
    protect,
    authorizeRoles("admin"),
    uploadVideo.single("video"),
    createVideo
);
router.put(
    "/:id",
    protect,
    authorizeRoles("admin"),
    uploadVideo.single("video"),
    updateVideo
);
router.delete(
    "/:id",
    protect,
    authorizeRoles("admin"),
    deleteVideo
);

module.exports = router;
