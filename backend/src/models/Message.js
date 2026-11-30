const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
    conversation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation",
        required: true,
        index: true,
    },
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    senderRole: {
        type: String,
        required: true,
        enum: ["patient", "doctor", "admin"],
    },
    senderName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120,
    },
    senderProfileImage: {
        type: String,
        default: "",
        trim: true,
    },
    kind: {
        type: String,
        enum: ["message", "system", "report"],
        default: "message",
    },
    content: {
        type: String,
        required: true,
        trim: true,
        maxlength: 4000,
    },
}, { timestamps: true });

messageSchema.index({ conversation: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
