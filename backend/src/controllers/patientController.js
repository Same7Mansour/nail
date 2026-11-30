const bcrypt = require("bcryptjs");

const Patient = require("../models/Patient");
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

const getPatientTest = async(req, res) => {
    return res.status(200).json({
        message: "Patient GET test route is working",
        method: "GET",
        route: "/api/patient/test",
        success: true,
        timestamp: new Date().toISOString(),
    });
};

const postPatientTest = async(req, res) => {
    return res.status(200).json({
        message: "Patient POST test route is working",
        method: "POST",
        route: "/api/patient/test",
        success: true,
        receivedBody: req.body,
        timestamp: new Date().toISOString(),
    });
};

const buildVerificationUrl = (token) => {
    return `${getAppBaseUrl()}/verify-email?role=patient&token=${encodeURIComponent(token)}`;
};

const registerPatient = async(req, res) => {
    try {
        const validationError = validateRegister(req.body, "patient");
        if (validationError) {
            return res.status(400).json(validationError);
        }

        const { name, email, password } = req.body;
        const normalizedEmail = normalizeEmail(email);
        const conflictingAccount = await findConflictingAccountByEmail(normalizedEmail, "patient");

        const existingPatient = await Patient.findOne({ email: normalizedEmail });
        if (existingPatient) {
            return res.status(400).json({ message: "Patient already exists" });
        }

        if (conflictingAccount) {
            return res.status(409).json({ message: conflictingAccount.message });
        }

        const patient = new Patient({
            name: normalizeName(name),
            email: normalizedEmail,
            password: await bcrypt.hash(password, 10),
            role: "patient",
        });

        const verificationToken = setEmailVerificationToken(patient);
        await patient.save();

        if (isEmailConfigured()) {
            await sendVerificationEmail({
                to: patient.email,
                name: patient.name,
                role: "patient",
                token: verificationToken,
            });
        }

        return res.status(201).json({
            message: isEmailConfigured()
                ? "Patient registered successfully. Please confirm your email before signing in."
                : "Patient registered successfully. Email is not configured, so a local verification link is included for testing.",
            user: formatAuthenticatedUser("patient", patient),
            emailSent: isEmailConfigured(),
            verificationUrl: isEmailConfigured()
                ? undefined
                : buildVerificationUrl(verificationToken),
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error registering patient",
            error: error.message,
        });
    }
};

const loginPatient = async(req, res) => {
    try {
        const validationError = validateLogin(req.body);
        if (validationError) {
            return res.status(400).json(validationError);
        }

        const { email, password } = req.body;
        const patient = await Patient.findOne({ email: normalizeEmail(email) });

        if (!patient) {
            return res.status(404).json({ message: "Patient not found" });
        }

        if (patient.accountStatus === "promoted") {
            return res.status(403).json({
                message: "This patient account was promoted to doctor. Please sign in as a doctor.",
            });
        }

        const isMatch = await bcrypt.compare(password, patient.password);
        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        if (patient.isEmailVerified === false) {
            if (isLegacyUnverifiedAccount(patient)) {
                await markUserAsVerified(patient);
            } else {
                return res.status(403).json({
                    message: "Please confirm your email before signing in.",
                });
            }
        }

        const token = createToken(patient._id, "patient");

        return res.status(200).json({
            message: "Patient logged in successfully",
            token,
            user: formatAuthenticatedUser("patient", patient),
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error logging in patient",
            error: error.message,
        });
    }
};

module.exports = {
    getPatientTest,
    loginPatient,
    postPatientTest,
    registerPatient,
};
