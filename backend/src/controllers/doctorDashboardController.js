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
            .populate("patient", "name email profileImage")
            .sort({ createdAt: -1 })
            .limit(5);

        const pendingAnalyses = await Analysis.find({ status: "pending" })
            .populate("patient", "name email profileImage")
            .sort({ createdAt: -1 })
            .limit(6);

        const reviewedAnalyses = await Analysis.find({ status: "reviewed" })
            .populate("patient", "name email profileImage")
            .sort({ updatedAt: -1 })
            .limit(6);

        res.status(200).json({
            pendingCount,
            reviewedCount,
            totalPatients,
            recentAnalyses,
            pendingAnalyses,
            reviewedAnalyses,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching doctor dashboard",
            error: error.message,
        });
    }
};

module.exports = {
    getDoctorDashboard,
};
