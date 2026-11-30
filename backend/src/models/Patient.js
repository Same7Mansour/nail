const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String,
        required: true,
    },
    googleId: {
        type: String,
        default: "",
        trim: true,
    },
    isEmailVerified: {
        type: Boolean,
        default: true,
    },
    emailVerificationToken: {
        type: String,
        default: "",
    },
    emailVerificationExpiresAt: {
        type: Date,
        default: null,
    },
    passwordResetToken: {
        type: String,
        default: "",
    },
    passwordResetExpiresAt: {
        type: Date,
        default: null,
    },
    role: {
        type: String,
        default: "patient",
        enum: ["patient"],
    },
    accountStatus: {
        type: String,
        enum: ["active", "promoted"],
        default: "active",
    },
    promotedDoctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor",
        default: null,
    },
    fullName: {
        type: String,
        trim: true,
        default: "",
    },
    age: {
        type: Number,
        min: 1,
        max: 120,
    },
    gender: {
        type: String,
        enum: ["male", "female"],
    },
    phone: {
        type: String,
        trim: true,
        default: "",
    },
    address: {
        type: String,
        trim: true,
        default: "",
    },
    profileImage: {
        type: String,
        default: "",
    },
    medicalHistory: {
        type: String,
        default: "",
        trim: true,
    },
    allergies: {
        type: String,
        default: "",
        trim: true,
    },
    chronicDiseases: [{
        type: String,
        trim: true,
    }],
    nailProblemsHistory: {
        type: String,
        default: "",
        trim: true,
    },
    profileCompleted: {
        type: Boolean,
        default: false,
    },
}, { timestamps: true });

module.exports = mongoose.model("Patient", patientSchema);