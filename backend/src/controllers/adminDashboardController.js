const Admin = require("../models/Admin");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const Analysis = require("../models/Analysis");
const Appointment = require("../models/Appointment");
const Report = require("../models/Report");
const Conversation = require("../models/Conversation");
const {
    clearEmailVerificationToken,
    normalizeName,
    setEmailVerificationToken,
} = require("./authController");
const {
    getAppBaseUrl,
    isEmailConfigured,
    sendVerificationEmail,
} = require("../services/emailService");

const buildVerificationUrl = (token) => {
    return `${getAppBaseUrl()}/verify-email?role=doctor&token=${encodeURIComponent(token)}`;
};

const getAdminDashboard = async(req, res) => {
    try {
        const [
            totalPatients,
            totalDoctors,
            totalAdmins,
            totalAnalyses,
            pendingAnalyses,
            reviewedAnalyses,
            totalAppointments,
            totalReports,
            totalConversations,
            emergencyConversations,
            reportedConversations,
            paidConsultations,
            unverifiedPatients,
            unverifiedDoctors,
            recentAnalyses,
            recentPatients,
            recentDoctors,
            appointmentsByStatus,
        ] = await Promise.all([
            Patient.countDocuments({ accountStatus: { $ne: "promoted" } }),
            Doctor.countDocuments(),
            Admin.countDocuments(),
            Analysis.countDocuments(),
            Analysis.countDocuments({ status: "pending" }),
            Analysis.countDocuments({ status: "reviewed" }),
            Appointment.countDocuments(),
            Report.countDocuments(),
            Conversation.countDocuments(),
            Conversation.countDocuments({ category: "emergency" }),
            Conversation.countDocuments({ reportStatus: { $in: ["pending", "reviewed"] } }),
            Conversation.countDocuments({ category: "paid_consultation" }),
            Patient.countDocuments({ isEmailVerified: false, accountStatus: { $ne: "promoted" } }),
            Doctor.countDocuments({ isEmailVerified: false }),
            Analysis.find()
                .populate("patient", "name email role")
                .sort({ createdAt: -1 })
                .limit(5),
            Patient.find({ accountStatus: { $ne: "promoted" } })
                .select("name email createdAt isEmailVerified")
                .sort({ createdAt: -1 })
                .limit(4),
            Doctor.find()
                .select("name email specialization createdAt isEmailVerified")
                .sort({ createdAt: -1 })
                .limit(4),
            Appointment.aggregate([
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 },
                    },
                },
            ]),
        ]);

        const totalUsers = totalPatients + totalDoctors + totalAdmins;

        return res.status(200).json({
            stats: {
                totalUsers,
                totalPatients,
                totalDoctors,
                totalAdmins,
                totalAnalyses,
                pendingAnalyses,
                reviewedAnalyses,
                totalAppointments,
                totalReports,
                totalConversations,
                emergencyConversations,
                reportedConversations,
                paidConsultations,
                unverifiedUsers: unverifiedPatients + unverifiedDoctors,
            },
            verification: {
                patientsPendingVerification: unverifiedPatients,
                doctorsPendingVerification: unverifiedDoctors,
            },
            appointmentsByStatus,
            latestAnalyses: recentAnalyses,
            recentUsers: {
                patients: recentPatients,
                doctors: recentDoctors,
            },
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

const getAdminUsers = async(req, res) => {
    try {
        const [patients, doctors, admins] = await Promise.all([
            Patient.find({ accountStatus: { $ne: "promoted" } })
                .select("-password")
                .sort({ createdAt: -1 }),
            Doctor.find()
                .select("-password")
                .sort({ createdAt: -1 }),
            Admin.find()
                .select("-password")
                .sort({ createdAt: -1 }),
        ]);

        return res.status(200).json({
            patients,
            doctors,
            admins,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

const deletePatientUser = async(req, res) => {
    try {
        const patient = await Patient.findByIdAndDelete(req.params.patientId);

        if (!patient) {
            return res.status(404).json({ message: "Patient not found" });
        }

        return res.status(200).json({
            message: "Patient deleted successfully",
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

const deleteDoctorUser = async(req, res) => {
    try {
        const doctor = await Doctor.findByIdAndDelete(req.params.doctorId);

        if (!doctor) {
            return res.status(404).json({ message: "Doctor not found" });
        }

        await Patient.updateMany(
            { promotedDoctor: doctor._id },
            { $set: { promotedDoctor: null, accountStatus: "active" } }
        );

        return res.status(200).json({
            message: "Doctor deleted successfully",
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

const promotePatientToDoctor = async(req, res) => {
    try {
        const patient = await Patient.findById(req.params.patientId);

        if (!patient) {
            return res.status(404).json({ message: "Patient not found" });
        }

        if (patient.accountStatus === "promoted" && patient.promotedDoctor) {
            return res.status(400).json({
                message: "This patient has already been promoted to doctor.",
            });
        }

        const existingDoctor = await Doctor.findOne({ email: patient.email });
        if (existingDoctor) {
            return res.status(400).json({
                message: "A doctor account already exists with this email.",
            });
        }

        const specialization = String(req.body.specialization || "General nail care").trim();
        const experienceYears = Number(req.body.experienceYears);

        const doctor = new Doctor({
            name: normalizeName(patient.fullName || patient.name),
            email: patient.email,
            password: patient.password,
            profileImage: patient.profileImage || "",
            phone: patient.phone || "",
            specialization,
            experienceYears: Number.isFinite(experienceYears) && experienceYears >= 0
                ? experienceYears
                : 0,
            isEmailVerified: patient.isEmailVerified !== false,
        });
        let verificationUrl;

        if (doctor.isEmailVerified === true) {
            clearEmailVerificationToken(doctor);
        } else {
            const verificationToken = setEmailVerificationToken(doctor);
            if (isEmailConfigured()) {
                await sendVerificationEmail({
                    to: doctor.email,
                    name: doctor.name,
                    role: "doctor",
                    token: verificationToken,
                });
            }
            verificationUrl = buildVerificationUrl(verificationToken);
        }

        await doctor.save();

        patient.accountStatus = "promoted";
        patient.promotedDoctor = doctor._id;
        await patient.save();

        const promotedResponse = {
            message: "Patient promoted to doctor successfully",
            doctor: {
                id: doctor._id,
                name: doctor.name,
                email: doctor.email,
                specialization: doctor.specialization,
                experienceYears: doctor.experienceYears,
                role: "doctor",
            },
        };

        if (doctor.isEmailVerified === false && !isEmailConfigured() && verificationUrl) {
            promotedResponse.verificationUrl = verificationUrl;
        }

        return res.status(201).json(promotedResponse);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

module.exports = {
    deleteDoctorUser,
    deletePatientUser,
    getAdminDashboard,
    getAdminUsers,
    promotePatientToDoctor,
};
