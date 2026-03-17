const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
    },

    fullName: {
        type: String,
        trim: true,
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
    },

    address: {
        type: String,
        trim: true,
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
    }, ],

    nailProblemsHistory: {
        type: String,
        default: "",
        trim: true,
    },
}, { timestamps: true });

module.exports = mongoose.model("Patient", patientSchema);