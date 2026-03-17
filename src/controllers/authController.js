const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const createToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
};

const getForgotPasswordResponse = (role) => ({
    message: "Invalid credentials. Use forgot password if needed",
    showForgotPassword: true,
    forgotPasswordEndpoint: `/api/auth/${role}/forgot-password`,
});

const getModelByRole = (role) => {
    if (role === "admin") return User;
    if (role === "doctor") return Doctor;
    if (role === "patient") return Patient;
    return null;
};

/* =========================
   ADMIN
========================= */

const registerAdmin = async(req, res) => {
    try {
        const { name, email, password } = req.body;

        const existingAdmin = await User.findOne({
            email: email.trim().toLowerCase(),
        });

        if (existingAdmin) {
            return res.status(400).json({ message: "Admin already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const admin = await User.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword,
            role: "admin",
        });

        return res.status(201).json({
            message: "Admin registered successfully",
            user: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
            },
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
        const { email, password } = req.body;

        const admin = await User.findOne({
            email: email.trim().toLowerCase(),
        });

        if (!admin) {
            return res.status(404).json({ message: "Admin not found" });
        }

        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return res.status(401).json(getForgotPasswordResponse("admin"));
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

/* =========================
   DOCTOR
========================= */

const registerDoctor = async(req, res) => {
    try {
        const { name, email, password, phone, specialization, experienceYears } =
            req.body;

        const existingDoctor = await Doctor.findOne({
            email: email.trim().toLowerCase(),
        });

        if (existingDoctor) {
            return res.status(400).json({ message: "Doctor already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const doctor = await Doctor.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword,
            phone,
            specialization,
            experienceYears,
        });

        return res.status(201).json({
            message: "Doctor registered successfully",
            user: {
                id: doctor._id,
                name: doctor.name,
                email: doctor.email,
                role: "doctor",
            },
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
        const { email, password } = req.body;

        const doctor = await Doctor.findOne({
            email: email.trim().toLowerCase(),
        });

        if (!doctor) {
            return res.status(404).json({ message: "Doctor not found" });
        }

        const isMatch = await bcrypt.compare(password, doctor.password);
        if (!isMatch) {
            return res.status(401).json(getForgotPasswordResponse("doctor"));
        }

        const token = createToken(doctor._id, "doctor");

        return res.status(200).json({
            message: "Doctor logged in successfully",
            token,
            user: {
                id: doctor._id,
                name: doctor.name,
                email: doctor.email,
                role: "doctor",
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error logging in doctor",
            error: error.message,
        });
    }
};

/* =========================
   PATIENT
========================= */

const registerPatient = async(req, res) => {
    try {
        const { name, email, password, phone, age, gender, medicalHistory } =
            req.body;

        const existingPatient = await Patient.findOne({
            email: email.trim().toLowerCase(),
        });

        if (existingPatient) {
            return res.status(400).json({ message: "Patient already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const patient = await Patient.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword,
            phone,
            age,
            gender,
            medicalHistory,
        });

        return res.status(201).json({
            message: "Patient registered successfully",
            user: {
                id: patient._id,
                name: patient.name,
                email: patient.email,
                role: "patient",
            },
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
        const { email, password } = req.body;

        const patient = await Patient.findOne({
            email: email.trim().toLowerCase(),
        });

        if (!patient) {
            return res.status(404).json({ message: "Patient not found" });
        }

        const isMatch = await bcrypt.compare(password, patient.password);
        if (!isMatch) {
            return res.status(401).json(getForgotPasswordResponse("patient"));
        }

        const token = createToken(patient._id, "patient");

        return res.status(200).json({
            message: "Patient logged in successfully",
            token,
            user: {
                id: patient._id,
                name: patient.name,
                email: patient.email,
                role: "patient",
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error logging in patient",
            error: error.message,
        });
    }
};

const forgotPassword = async(req, res) => {
    try {
        const { role } = req.params;
        const { email, newPassword } = req.body;

        if (!email || !newPassword) {
            return res.status(400).json({
                message: "Email and newPassword are required",
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters",
            });
        }

        const model = getModelByRole(role);
        if (!model) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const account = await model.findOne({
            email: email.trim().toLowerCase(),
        });

        if (!account) {
            return res.status(404).json({ message: "Account not found" });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        account.password = hashedPassword;
        await account.save();

        return res.status(200).json({
            message: "Password reset successfully",
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error resetting password",
            error: error.message,
        });
    }
};

module.exports = {
    registerAdmin,
    loginAdmin,
    registerDoctor,
    loginDoctor,
    registerPatient,
    loginPatient,
    forgotPassword,
};
