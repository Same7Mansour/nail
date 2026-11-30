const express = require("express");
const router = express.Router();
const upload = require("../middlewares/uploadMiddleware");
const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
router.post(
    "/",
    protect,
    authorizeRoles("patient", "doctor"),
    (req, res) => {
        upload.single("image")(req, res, function(err) {
            if (err) {
                if (err.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        message: "Image size must be less than 5MB"
                    });
                }

                return res.status(400).json({
                    message: err.message || "Upload failed"
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    message: "Image is required"
                });
            }

            return res.status(201).json({
                message: "Image uploaded successfully",
                imageUrl: `/uploads/${req.file.filename}`
            });
        });
    }
);

module.exports = router;
