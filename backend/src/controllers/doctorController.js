const bcrypt = require("bcryptjs");

const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const Analysis = require("../models/Analysis");
const {
    createToken,
    findConflictingAccountByEmail,
    formatAuthenticatedUser,
    isLegacyUnverifiedAccount,
    markUserAsVerified,
    normalizeEmail,
    normalizeName,
    setEmailVerificationToken,
} = require("./authController");
const {
    getAppBaseUrl,
    isEmailConfigured,
    sendVerificationEmail,
} = require("../services/emailService");
const {
    validateLogin,
    validateRegister,
} = require("../validators/authValidators");

const buildVerificationUrl = (token) => {
    return `${getAppBaseUrl()}/verify-email?role=doctor&token=${encodeURIComponent(token)}`;
};

const registerDoctor = async(req, res) => {
    try {
        const validationError = validateRegister(req.body, "doctor");
        if (validationError) {
            return res.status(400).json(validationError);
        }

        const {
            name,
            email,
            password,
            phone = "",
            specialization = "",
            experienceYears = 0,
        } = req.body;

        const normalizedEmail = normalizeEmail(email);
        const existingDoctor = await Doctor.findOne({ email: normalizedEmail });
        const conflictingAccount = await findConflictingAccountByEmail(normalizedEmail, "doctor");

        if (existingDoctor) {
            return res.status(400).json({ message: "Doctor already exists" });
        }

        if (conflictingAccount) {
            return res.status(409).json({ message: conflictingAccount.message });
        }

        const doctor = new Doctor({
            name: normalizeName(name),
            email: normalizedEmail,
            password: await bcrypt.hash(password, 10),
            phone: String(phone || "").trim(),
            specialization: String(specialization || "").trim(),
            experienceYears: Number(experienceYears) || 0,
        });

        const verificationToken = setEmailVerificationToken(doctor);
        await doctor.save();

        if (isEmailConfigured()) {
            await sendVerificationEmail({
                to: doctor.email,
                name: doctor.name,
                role: "doctor",
                token: verificationToken,
            });
        }

        return res.status(201).json({
            message: isEmailConfigured()
                ? "Doctor registered successfully. Please confirm your email before signing in."
                : "Doctor registered successfully. Email is not configured, so a local verification link is included for testing.",
            user: formatAuthenticatedUser("doctor", doctor),
            emailSent: isEmailConfigured(),
            verificationUrl: isEmailConfigured()
                ? undefined
                : buildVerificationUrl(verificationToken),
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error registering doctor",
            error: error.message,
        });
    }
};

const loginDoctor = async(req, res) => {
    try {
        const validationError = validateLogin(req.body);
        if (validationError) {
            return res.status(400).json(validationError);
        }

        const { email, password } = req.body;
        const doctor = await Doctor.findOne({ email: normalizeEmail(email) });

        if (!doctor) {
            return res.status(404).json({ message: "Doctor not found" });
        }

        const isMatch = await bcrypt.compare(password, doctor.password);
        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        if (doctor.isEmailVerified === false) {
            if (isLegacyUnverifiedAccount(doctor)) {
                await markUserAsVerified(doctor);
            } else {
                return res.status(403).json({
                    message: "Please confirm your email before signing in.",
                });
            }
        }

        const token = createToken(doctor._id, "doctor");

        return res.status(200).json({
            message: "Doctor logged in successfully",
            token,
            user: formatAuthenticatedUser("doctor", doctor),
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error logging in doctor",
            error: error.message,
        });
    }
};

const getPatientProfileWithAnalyses = async(req, res) => {
    try {
        const { patientUserId } = req.params;

        const patientProfile = await Patient.findById(patientUserId)
            .select("-password");

        if (!patientProfile) {
            return res.status(404).json({
                message: "Patient profile not found",
            });
        }

        const analyses = await Analysis.find({ patient: patientUserId })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            patientProfile,
            analysisCount: analyses.length,
            latestAnalysis: analyses[0] || null,
            analyses,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching patient profile and analyses",
            error: error.message,
        });
    }
};

const getAllPatients = async(req, res) => {
    try {
        const patients = await Patient.find({ accountStatus: { $ne: "promoted" } })
            .select("-password");

        return res.status(200).json({
            count: patients.length,
            patients,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching patients",
            error: error.message,
        });
    }
};

const getMyDoctorProfile = async(req, res) => {
    try {
        const doctor = await Doctor.findById(req.user.id).select("-password");

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor profile not found",
            });
        }

        return res.status(200).json({
            doctor,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching doctor profile",
            error: error.message,
        });
    }
};

const updateMyDoctorProfile = async(req, res) => {
    try {
        const doctor = await Doctor.findById(req.user.id);

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor profile not found",
            });
        }

        if (req.body.phone !== undefined) doctor.phone = req.body.phone;
        if (req.body.specialization !== undefined) doctor.specialization = req.body.specialization;
        if (req.body.experienceYears !== undefined) {
            doctor.experienceYears = Number(req.body.experienceYears) || 0;
        }
        if (req.body.profileImage !== undefined) doctor.profileImage = req.body.profileImage;
        if (req.body.clinicAddress !== undefined) doctor.clinicAddress = String(req.body.clinicAddress || "");
        if (req.body.workingHours !== undefined) doctor.workingHours = String(req.body.workingHours || "");
        if (req.body.acceptingAppointments !== undefined) {
            doctor.acceptingAppointments =
                req.body.acceptingAppointments === true ||
                req.body.acceptingAppointments === "true";
        }
        if (req.body.offersPaidConsultations !== undefined) {
            doctor.offersPaidConsultations =
                req.body.offersPaidConsultations === true ||
                req.body.offersPaidConsultations === "true";
        }
        if (req.body.consultationFee !== undefined) {
            const consultationFee = Number(req.body.consultationFee);
            if (Number.isFinite(consultationFee) && consultationFee >= 0) {
                doctor.consultationFee = consultationFee;
            }
        }

        const lat = req.body.clinicLat !== undefined ? Number(req.body.clinicLat) : null;
        const lng = req.body.clinicLng !== undefined ? Number(req.body.clinicLng) : null;
        const geo = req.body.clinicLocation;

        if (Number.isFinite(lat) && Number.isFinite(lng)) {
            doctor.clinicLocation = { type: "Point", coordinates: [lng, lat] };
        } else if (geo && geo.type === "Point" && Array.isArray(geo.coordinates) && geo.coordinates.length === 2) {
            const [geoLng, geoLat] = geo.coordinates.map(Number);
            if (Number.isFinite(geoLat) && Number.isFinite(geoLng)) {
                doctor.clinicLocation = { type: "Point", coordinates: [geoLng, geoLat] };
            }
        }

        await doctor.save();

        return res.status(200).json({
            message: "Doctor profile updated successfully",
            doctor: {
                _id: doctor._id,
                name: doctor.name,
                email: doctor.email,
                phone: doctor.phone || "",
                specialization: doctor.specialization || "",
                experienceYears: doctor.experienceYears || 0,
                profileImage: doctor.profileImage || "",
                clinicAddress: doctor.clinicAddress || "",
                clinicLocation: doctor.clinicLocation || null,
                workingHours: doctor.workingHours || "",
                acceptingAppointments: Boolean(doctor.acceptingAppointments),
                offersPaidConsultations: Boolean(doctor.offersPaidConsultations),
                consultationFee: doctor.consultationFee || 0,
                role: "doctor",
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error updating doctor profile",
            error: error.message,
        });
    }
};

module.exports = {
    getAllPatients,
    getMyDoctorProfile,
    getPatientProfileWithAnalyses,
    loginDoctor,
    registerDoctor,
    updateMyDoctorProfile,
};
