const fs = require("fs/promises");
const Analysis = require("../models/Analysis");
const { predictNailDisease } = require("../services/aiPredictionService");
const { sendError, sendSuccess } = require("../utils/apiResponse");

const DAILY_ANALYSIS_LIMIT = 3;
const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;

const analysisPopulate = [
    { path: "patient", select: "name email profileImage" },
    { path: "reviewedBy", select: "name email specialization profileImage" },
];

const removeUploadedFile = async(filePath) => {
    if (!filePath) {
        return;
    }

    try {
        await fs.unlink(filePath);
    } catch (fileError) {
        if (fileError.code !== "ENOENT") {
            console.error("Failed to remove blocked upload:", fileError.message);
        }
    }
};

/* =========================
   Patient creates analysis
========================= */
const createAnalysis = async(req, res) => {
    try {
        if (!req.file) {
            return sendError(res, {
                statusCode: 400,
                message: "Image is required",
            });
        }

        const now = Date.now();
        const windowStart = new Date(now - DAILY_WINDOW_MS);
        const recentAnalyses = await Analysis.find({
                patient: req.user.id,
                createdAt: { $gte: windowStart },
            })
            .sort({ createdAt: 1 })
            .select("createdAt")
            .lean();

        if (recentAnalyses.length >= DAILY_ANALYSIS_LIMIT) {
            const oldestRecentAnalysis = recentAnalyses[0];
            const nextAllowedAt = new Date(
                new Date(oldestRecentAnalysis.createdAt).getTime() + DAILY_WINDOW_MS
            );
            const remainingTimeMs = Math.max(nextAllowedAt.getTime() - now, 0);

            await removeUploadedFile(req.file.path);

            return sendError(res, {
                statusCode: 429,
                message: "Upload limit reached",
                error: "You can upload up to 3 images every 24 hours to support better accuracy and more organized health follow-up.",
                details: {
                    limit: DAILY_ANALYSIS_LIMIT,
                    windowHours: 24,
                    nextAllowedAt: nextAllowedAt.toISOString(),
                    remainingTimeMs,
                },
            });
        }

        const imageUrl = `uploads/${req.file.filename}`;
        const hadPreviousNailDisease =
            req.body.hadPreviousNailDisease === true ||
            req.body.hadPreviousNailDisease === "true";
        const hasFamilyHistory =
            req.body.hasFamilyHistory === true ||
            req.body.hasFamilyHistory === "true";
        let aiPrediction = null;
        let aiPredictionStatus = "failed";
        let aiPredictionError = "";
        let aiPredictedDisease = "";
        let aiConfidence = null;
        let aiTopPredictions = [];
        let aiConditionDetails = null;

        try {
            aiPrediction = await predictNailDisease(req.file.path, req.file.originalname);
            aiPredictionStatus = "completed";
            aiPredictedDisease = aiPrediction.predictedDisease || "";
            aiConfidence = aiPrediction.confidence ?? null;
            aiTopPredictions = Array.isArray(aiPrediction.topPredictions) ?
                aiPrediction.topPredictions :
                [];
            aiConditionDetails = aiPrediction.conditionDetails || null;
        } catch (aiError) {
            aiPredictionError = aiError.message;
        }

        const analysis = await Analysis.create({
            patient: req.user.id,
            imageUrl,
            status: "pending",
            hadPreviousNailDisease,
            previousDiseaseDetails: hadPreviousNailDisease ?
                (req.body.previousDiseaseDetails || "").trim() :
                "",
            hasFamilyHistory,
            familyHistoryDetails: hasFamilyHistory ?
                (req.body.familyHistoryDetails || "").trim() :
                "",
            aiPredictedDisease,
            aiConfidence,
            aiTopPredictions,
            aiConditionDetails,
            aiPredictionStatus,
            aiPredictionError,
        });

        const responsePayload = {
            analysis,
            aiPrediction: aiPrediction || {
                predictedDisease: "",
                confidence: null,
                topPredictions: [],
                error: aiPredictionError,
            },
        };

        return sendSuccess(res, {
            statusCode: 201,
            message: "Analysis created successfully",
            data: responsePayload,
        });
    } catch (error) {
        return sendError(res, {
            statusCode: 500,
            message: "Error creating analysis",
            error: error.message,
        });
    }
};
/* =========================
   Patient gets own analyses
========================= */
const getMyAnalyses = async(req, res) => {
    try {
        const analyses = await Analysis.find({ patient: req.user.id })
            .populate(analysisPopulate)
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "My analyses fetched successfully",
            analyses,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching analyses",
            error: error.message,
        });
    }
};

/* =========================
   Admin/Doctor gets all analyses
========================= */
const getAllAnalyses = async(req, res) => {
    try {
        const analyses = await Analysis.find()
            .populate(analysisPopulate)
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "All analyses fetched successfully",
            analyses,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching analyses",
            error: error.message,
        });
    }
};

/* =========================
   Doctor/Admin reviews analysis
========================= */
const reviewAnalysis = async(req, res) => {
    try {
        const { id } = req.params;
        const { doctorNotes, predictedDisease, confidence } = req.body;

        const analysis = await Analysis.findById(id);

        if (!analysis) {
            return res.status(404).json({ message: "Analysis not found" });
        }

        if (req.user.role === "doctor") {
            analysis.reviewedBy = req.user.id;
        }

        if (doctorNotes !== undefined) {
            analysis.doctorReview = doctorNotes;
        }

        if (predictedDisease !== undefined) {
            analysis.result = predictedDisease;
        }

        if (confidence !== undefined) {
            analysis.confidence = confidence;
        }

        analysis.status = "reviewed";

        await analysis.save();

        const populatedAnalysis = await Analysis.findById(analysis._id).populate(analysisPopulate);

        res.status(200).json({
            message: "Analysis reviewed successfully",
            analysis: populatedAnalysis,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error reviewing analysis",
            error: error.message,
        });
    }
};
/* =========================
   Doctor/pending
========================= */
const getPendingAnalyses = async(req, res) => {
    try {
        const analyses = await Analysis.find({ status: "pending" })
            .populate(analysisPopulate)
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Pending analyses fetched successfully",
            count: analyses.length,
            analyses,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching pending analyses",
            error: error.message,
        });
    }
};
/*
    Patient gets own analysis history
*/
const getMyAnalysisHistory = async(req, res) => {
    try {
        const analyses = await Analysis.find({ patient: req.user.id })
            .populate(analysisPopulate)
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: analyses.length,
            analyses,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching analysis history",
            error: error.message,
        });
    }
};

const getMyAnalysisById = async(req, res) => {
    try {
        const analysis = await Analysis.findOne({
            _id: req.params.id,
            patient: req.user.id,
        }).populate(analysisPopulate);

        if (!analysis) {
            return sendError(res, {
                statusCode: 404,
                message: "Analysis not found",
            });
        }

        return sendSuccess(res, {
            message: "Analysis fetched successfully",
            data: { analysis },
        });
    } catch (error) {
        return sendError(res, {
            statusCode: 500,
            message: "Error fetching analysis details",
            error: error.message,
        });
    }
};

module.exports = {
    createAnalysis,
    getMyAnalyses,
    getAllAnalyses,
    getPendingAnalyses,
    reviewAnalysis,
    getMyAnalysisHistory,
    getMyAnalysisById,
};
