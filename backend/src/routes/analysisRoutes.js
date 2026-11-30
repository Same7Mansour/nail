const express = require("express");
const router = express.Router();
const {
    createAnalysis,
    getMyAnalyses,
    getAllAnalyses,
    getPendingAnalyses,
    reviewAnalysis,
    getMyAnalysisHistory,
    getMyAnalysisById,
} = require("../controllers/analysisController");
const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const upload = require("../middlewares/uploadMiddleware");
/*
==============================
Patient uploads analysis
==============================
*/
router.post(
    "/",
    protect,
    authorizeRoles("patient"),
    upload.single("image"),
    createAnalysis
);
/*
==============================
Patient gets own analyses
==============================
*/
router.get(
    "/my",
    protect,
    authorizeRoles("patient"),
    getMyAnalyses
);
/*
==============================
Patient analysis history (NEW)
==============================
*/
router.get(
    "/my-history",
    protect,
    authorizeRoles("patient"),
    getMyAnalysisHistory
);
router.get(
    "/my/:id",
    protect,
    authorizeRoles("patient"),
    getMyAnalysisById
);
/*
==============================
Doctor/Admin get pending analyses
==============================
*/
router.get(
    "/pending",
    protect,
    authorizeRoles("doctor", "admin"),
    getPendingAnalyses
);
/*
==============================
Doctor/Admin get all analyses
==============================
*/
router.get(
    "/",
    protect,
    authorizeRoles("doctor", "admin"),
    getAllAnalyses
);
/*
==============================
Doctor/Admin review analysis
==============================
*/
router.put(
    "/:id/review",
    protect,
    authorizeRoles("doctor", "admin"),
    reviewAnalysis
);
module.exports = router;
