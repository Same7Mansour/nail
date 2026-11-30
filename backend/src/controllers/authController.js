const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const https = require("https");

const Admin = require("../models/Admin");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const { createPlainToken, hashToken } = require("../utils/authTokens");
const {
    getAppBaseUrl,
    isEmailConfigured,
    sendPasswordResetEmail,
    sendVerificationEmail,
} = require("../services/emailService");
const {
    validateForgotPassword,
    validateLogin,
    validateRegister,
    validateResetPassword,
} = require("../validators/authValidators");

const createToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
};

const getModelByRole = (role) => {
    if (role === "admin") return Admin;
    if (role === "doctor") return Doctor;
    if (role === "patient") return Patient;
    return null;
};

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
const normalizeName = (name) => String(name || "").trim();

const getRoleLabel = (role) => {
    if (role === "doctor") return "doctor";
    if (role === "patient") return "patient";
    if (role === "admin") return "admin";
    return "account";
};

const findConflictingAccountByEmail = async(email, role) => {
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !["doctor", "patient"].includes(role)) {
        return null;
    }

    const modelChecks = role === "doctor"
        ? [{ model: Patient, role: "patient" }]
        : [{ model: Doctor, role: "doctor" }];

    for (const { model, role: conflictingRole } of modelChecks) {
        const existingUser = await model.findOne({ email: normalizedEmail }).select("_id email");

        if (existingUser) {
            return {
                user: existingUser,
                role: conflictingRole,
                message: `This email is already registered as a ${getRoleLabel(conflictingRole)} account. Please use a different email or sign in with the existing ${getRoleLabel(conflictingRole)} account.`,
            };
        }
    }

    return null;
};

const formatAuthenticatedUser = (role, user) => {
    if (role === "doctor") {
        return {
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone || "",
            specialization: user.specialization || "",
            experienceYears: user.experienceYears || 0,
            consultationFee: user.consultationFee || 0,
            offersPaidConsultations: Boolean(user.offersPaidConsultations),
            profileImage: user.profileImage || "",
            role: "doctor",
        };
    }

    return {
        id: user._id,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage || "",
        role,
    };
};

const setEmailVerificationToken = (user) => {
    const plainToken = createPlainToken();
    user.isEmailVerified = false;
    user.emailVerificationToken = hashToken(plainToken);
    user.emailVerificationExpiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);
    return plainToken;
};

const clearEmailVerificationToken = (user) => {
    user.isEmailVerified = true;
    user.emailVerificationToken = "";
    user.emailVerificationExpiresAt = null;
};

const setPasswordResetToken = (user) => {
    const plainToken = createPlainToken();
    user.passwordResetToken = hashToken(plainToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 1000 * 60 * 30);
    return plainToken;
};

const clearPasswordResetToken = (user) => {
    user.passwordResetToken = "";
    user.passwordResetExpiresAt = null;
};

const isLegacyUnverifiedAccount = (user) => {
    return (
        user &&
        user.isEmailVerified === false &&
        !String(user.emailVerificationToken || "").trim()
    );
};

const markUserAsVerified = async(user) => {
    clearEmailVerificationToken(user);
    await user.save();
};

const buildVerificationUrl = (role, token) => {
    return `${getAppBaseUrl()}/verify-email?role=${encodeURIComponent(role)}&token=${encodeURIComponent(token)}`;
};

const buildResetUrl = (role, token) => {
    return `${getAppBaseUrl()}/reset-password?role=${encodeURIComponent(role)}&token=${encodeURIComponent(token)}`;
};

const verifyGoogleIdToken = (idToken) => {
    return new Promise((resolve, reject) => {
        const request = https.get(
            `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
            (response) => {
                let data = "";

                response.on("data", (chunk) => {
                    data += chunk;
                });

                response.on("end", () => {
                    try {
                        const payload = JSON.parse(data || "{}");

                        if (response.statusCode >= 400) {
                            return reject(new Error(payload.error_description || payload.error || "Google token verification failed"));
                        }

                        return resolve(payload);
                    } catch (error) {
                        return reject(new Error("Unable to parse Google verification response"));
                    }
                });
            }
        );

        request.on("error", () => {
            reject(new Error("Unable to reach Google verification service"));
        });
    });
};

const registerAdmin = async(req, res) => {
    try {
        const validationError = validateRegister(req.body, "admin");
        if (validationError) {
            return res.status(400).json(validationError);
        }

        const { name, email, password } = req.body;
        const normalizedEmail = normalizeEmail(email);

        const existingAdmin = await Admin.findOne({ email: normalizedEmail });
        if (existingAdmin) {
            return res.status(400).json({ message: "Admin already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const admin = new Admin({
            name: normalizeName(name),
            email: normalizedEmail,
            password: hashedPassword,
            role: "admin",
        });

        const verificationToken = setEmailVerificationToken(admin);
        await admin.save();

        if (isEmailConfigured()) {
            await sendVerificationEmail({
                to: admin.email,
                name: admin.name,
                role: "admin",
                token: verificationToken,
            });
        }

        return res.status(201).json({
            message: isEmailConfigured()
                ? "Admin registered successfully. Please confirm the email address."
                : "Admin registered successfully. Email is not configured, so a local verification link is included for testing.",
            user: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
            },
            emailSent: isEmailConfigured(),
            verificationUrl: isEmailConfigured()
                ? undefined
                : buildVerificationUrl("admin", verificationToken),
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error registering admin",
            error: error.message,
        });
    }
};

const loginAdmin = async(req, res) => {
    try {
        const validationError = validateLogin(req.body);
        if (validationError) {
            return res.status(400).json(validationError);
        }

        const { email, password } = req.body;
        const admin = await Admin.findOne({ email: normalizeEmail(email) });

        if (!admin) {
            return res.status(404).json({ message: "Admin not found" });
        }

        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        if (admin.isEmailVerified === false) {
            if (isLegacyUnverifiedAccount(admin)) {
                await markUserAsVerified(admin);
            } else {
                return res.status(403).json({
                    message: "Please confirm your email before signing in.",
                });
            }
        }

        const token = createToken(admin._id, "admin");

        return res.status(200).json({
            message: "Admin logged in successfully",
            token,
            user: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: "admin",
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error logging in admin",
            error: error.message,
        });
    }
};

const forgotPassword = async(req, res) => {
    try {
        const { role } = req.params;
        const validationError = validateForgotPassword(req.body);
        if (validationError) {
            return res.status(400).json(validationError);
        }

        const Model = getModelByRole(role);
        if (!Model) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const email = normalizeEmail(req.body.email);
        const user = await Model.findOne({ email });

        if (!user) {
            return res.status(200).json({
                message: "If an account exists for this email, a reset link has been prepared.",
            });
        }

        if (role === "patient" && user.accountStatus === "promoted") {
            return res.status(400).json({
                message: "This patient account was promoted to doctor. Please use the doctor role for password recovery.",
            });
        }

        const resetToken = setPasswordResetToken(user);
        await user.save();

        if (isEmailConfigured()) {
            await sendPasswordResetEmail({
                to: user.email,
                name: user.name,
                role,
                token: resetToken,
            });
        }

        return res.status(200).json({
            message: isEmailConfigured()
                ? "Password reset instructions have been sent to your email."
                : "Email is not configured, so a local reset link is included for testing.",
            emailSent: isEmailConfigured(),
            resetUrl: isEmailConfigured()
                ? undefined
                : buildResetUrl(role, resetToken),
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error preparing password reset",
            error: error.message,
        });
    }
};

const resetPassword = async(req, res) => {
    try {
        const { role } = req.params;
        const validationError = validateResetPassword(req.body);
        if (validationError) {
            return res.status(400).json(validationError);
        }

        const Model = getModelByRole(role);
        if (!Model) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const tokenHash = hashToken(req.body.token);
        const user = await Model.findOne({
            passwordResetToken: tokenHash,
            passwordResetExpiresAt: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({
                message: "This reset link is invalid or has expired.",
            });
        }

        user.password = await bcrypt.hash(req.body.password, 10);
        clearPasswordResetToken(user);
        await user.save();

        return res.status(200).json({
            message: "Password updated successfully. You can now sign in.",
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error resetting password",
            error: error.message,
        });
    }
};

const verifyEmail = async(req, res) => {
    try {
        const { role } = req.params;
        const Model = getModelByRole(role);
        const token = String(req.query.token || req.body?.token || "").trim();

        if (!Model) {
            return res.status(400).json({ message: "Invalid role" });
        }

        if (!token) {
            return res.status(400).json({ message: "Verification token is required." });
        }

        const user = await Model.findOne({
            emailVerificationToken: hashToken(token),
            emailVerificationExpiresAt: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({
                message: "This verification link is invalid or has expired.",
            });
        }

        clearEmailVerificationToken(user);
        await user.save();

        return res.status(200).json({
            message: "Email confirmed successfully. You can now sign in.",
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error confirming email",
            error: error.message,
        });
    }
};

const authenticateWithGoogle = async(req, res) => {
    try {
        const { role } = req.params;
        const { idToken, phone = "", specialization = "", experienceYears = 0 } = req.body;

        if (!["patient", "doctor"].includes(role)) {
            return res.status(400).json({ message: "Google auth is available for patient and doctor only" });
        }

        if (!process.env.GOOGLE_CLIENT_ID) {
            return res.status(500).json({ message: "Google auth is not configured on the server" });
        }

        if (!idToken) {
            return res.status(400).json({ message: "Google id token is required" });
        }

        const payload = await verifyGoogleIdToken(idToken);

        if (payload.aud !== process.env.GOOGLE_CLIENT_ID) {
            return res.status(401).json({ message: "Invalid Google client audience" });
        }

        if (payload.email_verified !== "true" || !payload.email) {
            return res.status(401).json({ message: "Google account email is not verified" });
        }

        const Model = getModelByRole(role);
        const normalizedEmail = normalizeEmail(payload.email);
        const conflictingAccount = await findConflictingAccountByEmail(normalizedEmail, role);

        if (conflictingAccount) {
            return res.status(409).json({ message: conflictingAccount.message });
        }

        let user = await Model.findOne({
            $or: [{ googleId: payload.sub }, { email: normalizedEmail }],
        });
        let created = false;

        if (!user) {
            const hashedPassword = await bcrypt.hash(createPlainToken(), 10);
            const baseUser = {
                name: normalizeName(payload.name || normalizedEmail.split("@")[0]),
                email: normalizedEmail,
                password: hashedPassword,
                googleId: payload.sub,
                isEmailVerified: true,
                emailVerificationToken: "",
                emailVerificationExpiresAt: null,
            };

            user = await Model.create(
                role === "doctor"
                    ? {
                        ...baseUser,
                        phone: String(phone || "").trim(),
                        specialization: String(specialization || "").trim(),
                        experienceYears: Number(experienceYears) || 0,
                    }
                    : {
                        ...baseUser,
                        role: "patient",
                    }
            );
            created = true;
        } else {
            let changed = false;

            if (!user.googleId) {
                user.googleId = payload.sub;
                changed = true;
            }

            if (user.isEmailVerified !== true) {
                clearEmailVerificationToken(user);
                changed = true;
            }

            if (role === "patient" && user.accountStatus === "promoted") {
                return res.status(403).json({
                    message: "This patient account was promoted to doctor. Please sign in as a doctor.",
                });
            }

            if (role === "doctor") {
                if (!user.phone && String(phone || "").trim()) {
                    user.phone = String(phone).trim();
                    changed = true;
                }

                if (!user.specialization && String(specialization || "").trim()) {
                    user.specialization = String(specialization).trim();
                    changed = true;
                }

                if (!user.experienceYears && experienceYears !== undefined) {
                    user.experienceYears = Number(experienceYears) || 0;
                    changed = true;
                }
            }

            if (changed) {
                await user.save();
            }
        }

        const token = createToken(user._id, role);

        return res.status(created ? 201 : 200).json({
            message: created
                ? `${role} registered with Google successfully`
                : `${role} logged in with Google successfully`,
            token,
            user: formatAuthenticatedUser(role, user),
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error authenticating with Google",
            error: error.message,
        });
    }
};

module.exports = {
    authenticateWithGoogle,
    isLegacyUnverifiedAccount,
    markUserAsVerified,
    forgotPassword,
    getModelByRole,
    loginAdmin,
    registerAdmin,
    resetPassword,
    verifyEmail,
    createToken,
    formatAuthenticatedUser,
    normalizeEmail,
    normalizeName,
    findConflictingAccountByEmail,
    setEmailVerificationToken,
    clearEmailVerificationToken,
};
