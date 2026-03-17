const Patient = require("../models/Patient");
const Analysis = require("../models/Analysis");

/*
  Doctor gets dashboard stats
*/
const getDoctorDashboard = async(req, res) => {
    try {
        const pendingCount = await Analysis.countDocuments({ status: "pending" });
        const reviewedCount = await Analysis.countDocuments({ status: "reviewed" });
        const totalPatients = await Patient.countDocuments();

        const recentAnalyses = await Analysis.find()
            .sort({ createdAt: -1 })
            .limit(5);

        res.status(200).json({
            pendingCount,
            reviewedCount,
            totalPatients,
            recentAnalyses,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching doctor dashboard",
            error: error.message,
        });
    }
};

/*
  Doctor gets one patient profile with analyses
*/
const getPatientProfileWithAnalyses = async(req, res) => {
    try {
        const { patientUserId } = req.params;

        const patientProfile = await Patient.findOne({ user: patientUserId })
            .populate("user", "name email role");

        if (!patientProfile) {
            return res.status(404).json({
                message: "Patient profile not found",
            });
        }

        const analyses = await Analysis.find({ patient: patientUserId })
            .sort({ createdAt: -1 });

        res.status(200).json({
            patientProfile,
            analysisCount: analyses.length,
            latestAnalysis: analyses[0] || null,
            analyses,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching patient profile and analyses",
            error: error.message,
        });
    }
};

/*
  Doctor gets all patients
*/
const getAllPatients = async(req, res) => {
    try {
        const patients = await Patient.find().populate("user", "name email role");

        res.status(200).json({
            count: patients.length,
            patients,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching patients",
            error: error.message,
        });
    }
};

module.exports = {
    getDoctorDashboard,
    getPatientProfileWithAnalyses,
    getAllPatients,
};