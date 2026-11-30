const mongoose = require("mongoose");

const analysisSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true,
    },

    imageUrl: {
        type: String,
        required: true,
    },

    status: {
        type: String,
        enum: ["pending", "reviewed"],
        default: "pending",
    },

    result: {
        type: String,
        default: "",
    },

    doctorReview: {
        type: String,
        default: "",
    },

    confidence: {
        type: Number,
        min: 0,
        max: 100,
        default: null,
    },

    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor",
        default: null,
    },

    hadPreviousNailDisease: {
        type: Boolean,
        default: false,
    },

    previousDiseaseDetails: {
        type: String,
        default: "",
        trim: true,
    },

    hasFamilyHistory: {
        type: Boolean,
        default: false,
    },

    familyHistoryDetails: {
        type: String,
        default: "",
        trim: true,
    },

    aiPredictedDisease: {
        type: String,
        default: "",
        trim: true,
    },

    aiConfidence: {
        type: Number,
        min: 0,
        max: 100,
        default: null,
    },

    aiTopPredictions: {
        type: [{
            label: {
                type: String,
                trim: true,
                default: "",
            },
            confidence: {
                type: Number,
                min: 0,
                max: 100,
                default: null,
            },
        }],
        default: [],
    },

    aiConditionDetails: {
        displayName: {
            type: String,
            default: "",
            trim: true,
        },
        description: {
            type: String,
            default: "",
            trim: true,
        },
        generalAdvice: {
            type: String,
            default: "",
            trim: true,
        },
        doctorRecommendation: {
            type: String,
            default: "",
            trim: true,
        },
        urgent: {
            type: Boolean,
            default: false,
        },
    },

    aiPredictionStatus: {
        type: String,
        enum: ["completed", "failed"],
        default: "failed",
    },

    aiPredictionError: {
        type: String,
        default: "",
        trim: true,
    },
}, { timestamps: true });

module.exports = mongoose.model("Analysis", analysisSchema);