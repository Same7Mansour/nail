const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Analysis = require("../models/Analysis");

const getLandingStats = async(req, res) => {
    try {
        const [totalPatients, acceptingDoctors, totalDoctors, totalAnalyses] = await Promise.all([
            Patient.countDocuments(),
            Doctor.countDocuments({ acceptingAppointments: true }),
            Doctor.countDocuments(),
            Analysis.countDocuments(),
        ]);

        const reviewedWithConfidence = await Analysis.aggregate([
            {
                $match: {
                    status: "reviewed",
                    confidence: { $ne: null },
                },
            },
            {
                $group: {
                    _id: null,
                    averageConfidence: { $avg: "$confidence" },
                },
            },
        ]);

        const aiConfidence = await Analysis.aggregate([
            {
                $match: {
                    aiConfidence: { $ne: null },
                },
            },
            {
                $group: {
                    _id: null,
                    averageConfidence: { $avg: "$aiConfidence" },
                },
            },
        ]);

        const averageConfidence =
            reviewedWithConfidence[0]?.averageConfidence ??
            aiConfidence[0]?.averageConfidence ??
            0;

        return res.status(200).json({
            stats: {
                accuracyRate: Math.round(averageConfidence),
                serviceAccess: acceptingDoctors,
                usersAssisted: totalPatients,
                acceptingDoctors,
                totalDoctors,
                totalAnalyses,
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching landing stats",
            error: error.message,
        });
    }
};

module.exports = {
    getLandingStats,
};

