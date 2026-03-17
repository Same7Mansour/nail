const User = require("../models/User");
const Analysis = require("../models/Analysis");

const getAdminDashboard = async(req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalPatients = await User.countDocuments({ role: "patient" });
        const totalDoctors = await User.countDocuments({ role: "doctor" });
        const totalAdmins = await User.countDocuments({ role: "admin" });

        const totalAnalyses = await Analysis.countDocuments();
        const pendingAnalyses = await Analysis.countDocuments({ status: "pending" });
        const reviewedAnalyses = await Analysis.countDocuments({ status: "reviewed" });

        const latestAnalyses = await Analysis.find()
            .populate("patient", "name email role")
            .sort({ createdAt: -1 })
            .limit(5);

        return res.status(200).json({
            stats: {
                totalUsers,
                totalPatients,
                totalDoctors,
                totalAdmins,
                totalAnalyses,
                pendingAnalyses,
                reviewedAnalyses
            },
            latestAnalyses
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

const getDoctorDashboard = async(req, res) => {
    try {
        const totalAnalyses = await Analysis.countDocuments();
        const pendingAnalyses = await Analysis.countDocuments({ status: "pending" });
        const reviewedAnalyses = await Analysis.countDocuments({ status: "reviewed" });

        const latestAnalyses = await Analysis.find()
            .populate("patient", "name email role")
            .sort({ createdAt: -1 })
            .limit(10);

        return res.status(200).json({
            stats: {
                totalAnalyses,
                pendingAnalyses,
                reviewedAnalyses
            },
            latestAnalyses
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

const getPatientDashboard = async(req, res) => {
    try {
        const myTotalAnalyses = await Analysis.countDocuments({ patient: req.user.id });
        const myPendingAnalyses = await Analysis.countDocuments({
            patient: req.user.id,
            status: "pending"
        });
        const myReviewedAnalyses = await Analysis.countDocuments({
            patient: req.user.id,
            status: "reviewed"
        });

        const myLatestAnalyses = await Analysis.find({ patient: req.user.id })
            .populate("patient", "name email role")
            .sort({ createdAt: -1 })
            .limit(10);

        return res.status(200).json({
            stats: {
                myTotalAnalyses,
                myPendingAnalyses,
                myReviewedAnalyses
            },
            myLatestAnalyses
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getAdminDashboard,
    getDoctorDashboard,
    getPatientDashboard
};