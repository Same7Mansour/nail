const Analysis = require("../models/Analysis");

/* =========================
   Patient creates analysis
========================= */
const createAnalysis = async(req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Image is required",
            });
        }

        const imageUrl = req.file.path;

        const analysis = await Analysis.create({
            patient: req.user.id,
            imageUrl,
            status: "pending",
        });

        res.status(201).json({
            message: "Analysis created successfully",
            analysis,
        });
    } catch (error) {
        res.status(500).json({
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
            .populate("patient", "name email")
            .populate("doctor", "name email specialization")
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
            .populate("patient", "name email")
            .populate("doctor", "name email specialization")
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

        analysis.doctor =
            req.user.role === "doctor" ? req.user.id : analysis.doctor;

        analysis.doctorNotes = doctorNotes || analysis.doctorNotes;
        analysis.predictedDisease =
            predictedDisease || analysis.predictedDisease;

        if (confidence !== undefined) {
            analysis.confidence = confidence;
        }

        analysis.status = "reviewed";

        await analysis.save();

        res.status(200).json({
            message: "Analysis reviewed successfully",
            analysis,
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
            .populate("patient", "name email")
            .populate("doctor", "name email specialization")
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
/* =========================
   Doctor/dashboard
========================= */
const getDoctorDashboard = async(req, res) => {
    try {
        const pendingCount = await Analysis.countDocuments({ status: "pending" });

        const reviewedByDoctorCount = await Analysis.countDocuments({
            doctor: req.user.id,
            status: "reviewed",
        });

        const latestPending = await Analysis.find({ status: "pending" })
            .populate("patient", "name email")
            .sort({ createdAt: -1 })
            .limit(5);

        const latestReviewedByDoctor = await Analysis.find({
                doctor: req.user.id,
                status: "reviewed",
            })
            .populate("patient", "name email")
            .sort({ updatedAt: -1 })
            .limit(5);

        res.status(200).json({
            message: "Doctor dashboard fetched successfully",
            stats: {
                pendingCount,
                reviewedByDoctorCount,
            },
            latestPending,
            latestReviewedByDoctor,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching doctor dashboard",
            error: error.message,
        });
    }
};
/* =========================
   patient/dashboard
========================= */
const getPatientDashboard = async(req, res) => {
    try {
        const totalCount = await Analysis.countDocuments({
            patient: req.user.id,
        });

        const pendingCount = await Analysis.countDocuments({
            patient: req.user.id,
            status: "pending",
        });

        const reviewedCount = await Analysis.countDocuments({
            patient: req.user.id,
            status: "reviewed",
        });

        const latestAnalysis = await Analysis.findOne({
                patient: req.user.id,
            })
            .populate("doctor", "name email specialization")
            .sort({ createdAt: -1 });

        const latestReviewed = await Analysis.findOne({
                patient: req.user.id,
                status: "reviewed",
            })
            .populate("doctor", "name email specialization")
            .sort({ updatedAt: -1 });

        res.status(200).json({
            message: "Patient dashboard fetched successfully",
            stats: {
                totalCount,
                pendingCount,
                reviewedCount,
            },
            latestAnalysis,
            latestReviewed,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching patient dashboard",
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







module.exports = {
    createAnalysis,
    getMyAnalyses,
    getAllAnalyses,
    getPendingAnalyses,
    getDoctorDashboard,
    getPatientDashboard,
    reviewAnalysis,
    getMyAnalysisHistory,
};