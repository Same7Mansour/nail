const mongoose = require("mongoose");

const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const { canAccessConversation } = require("../utils/conversationPermissions");
const {
    emitConversationMessage,
    emitConversationUpdate,
} = require("../services/realtimeService");

const ALLOWED_CATEGORIES = ["standard", "emergency", "paid_consultation"];
const ALLOWED_EMERGENCY_LEVELS = ["normal", "urgent", "critical"];
const ALLOWED_PAYMENT_STATUSES = ["not_required", "pending", "paid", "refunded", "cancelled"];
const ALLOWED_CONVERSATION_STATUSES = ["open", "closed", "resolved"];
const ALLOWED_REPORT_STATUSES = ["pending", "reviewed", "resolved"];

const conversationPopulate = [
    {
        path: "patient",
        select: "name fullName email profileImage phone",
    },
    {
        path: "doctor",
        select: "name email profileImage phone specialization consultationFee offersPaidConsultations",
    },
];

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

const populateConversationQuery = (query) => query.populate(conversationPopulate);

const getDisplayName = (user) => {
    if (!user) return "Unknown user";
    if (user.role === "patient") {
        return user.fullName || user.name || user.email || "Patient";
    }
    return user.name || user.fullName || user.email || "User";
};

const getSenderSnapshot = (user) => ({
    senderId: user._id,
    senderRole: user.role,
    senderName: getDisplayName(user),
    senderProfileImage: user.profileImage || "",
});

const updateConversationActivity = async(conversation, content, timestamp = new Date()) => {
    conversation.lastMessageAt = timestamp;
    conversation.lastMessagePreview = String(content || "").trim().slice(0, 240);
    await conversation.save();
};

const buildConversationFilters = (req) => {
    const filter = {};

    if (req.user.role === "admin") {
        filter.$or = [
            { reportStatus: { $ne: "none" } },
            { category: "emergency" },
        ];
    } else if (req.user.role === "patient") {
        filter.patient = req.user._id;
    } else if (req.user.role === "doctor") {
        filter.doctor = req.user._id;
    }

    if (req.query.category && ALLOWED_CATEGORIES.includes(req.query.category)) {
        filter.category = req.query.category;
    }

    if (req.query.status && [...ALLOWED_CONVERSATION_STATUSES, "reported"].includes(req.query.status)) {
        filter.status = req.query.status;
    }

    if (req.query.reportStatus && ["none", ...ALLOWED_REPORT_STATUSES].includes(req.query.reportStatus)) {
        filter.reportStatus = req.query.reportStatus;
    }

    if (req.query.paymentStatus && ALLOWED_PAYMENT_STATUSES.includes(req.query.paymentStatus)) {
        filter.paymentStatus = req.query.paymentStatus;
    }

    return filter;
};

const getConversationStats = (conversations) => {
    return conversations.reduce((stats, conversation) => {
        stats.total += 1;

        if (conversation.category === "emergency") {
            stats.emergency += 1;
        }

        if (conversation.category === "paid_consultation") {
            stats.paid += 1;
        }

        if (conversation.reportStatus === "pending" || conversation.reportStatus === "reviewed") {
            stats.reported += 1;
        }

        if (conversation.paymentStatus === "pending") {
            stats.pendingPayment += 1;
        }

        return stats;
    }, {
        total: 0,
        emergency: 0,
        paid: 0,
        reported: 0,
        pendingPayment: 0,
    });
};

const listConversations = async(req, res) => {
    try {
        const filter = buildConversationFilters(req);
        const conversations = await populateConversationQuery(
            Conversation.find(filter).sort({ lastMessageAt: -1, createdAt: -1 })
        );

        return res.status(200).json({
            count: conversations.length,
            stats: getConversationStats(conversations),
            conversations,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching conversations",
            error: error.message,
        });
    }
};

const createConversation = async(req, res) => {
    try {
        if (!["patient", "doctor"].includes(req.user.role)) {
            return res.status(403).json({
                message: "Only patients and doctors can create conversations",
            });
        }

        const subject = String(req.body.subject || "").trim();
        const initialMessage = String(req.body.initialMessage || "").trim();
        const category = ALLOWED_CATEGORIES.includes(req.body.category)
            ? req.body.category
            : "standard";
        const emergencyLevel = ALLOWED_EMERGENCY_LEVELS.includes(req.body.emergencyLevel)
            ? req.body.emergencyLevel
            : category === "emergency"
                ? "urgent"
                : "normal";
        const consultationFee = Math.max(0, Number(req.body.consultationFee) || 0);

        if (!subject) {
            return res.status(400).json({
                message: "Conversation subject is required",
            });
        }

        if (!initialMessage) {
            return res.status(400).json({
                message: "Write the first message to start the conversation",
            });
        }

        if (category === "paid_consultation") {
            return res.status(400).json({
                message: "Use the consultation purchase flow to start a paid consultation",
            });
        }

        let patientId = req.user.role === "patient" ? String(req.user._id) : String(req.body.patientId || "");
        let doctorId = req.user.role === "doctor" ? String(req.user._id) : String(req.body.doctorId || "");

        if (!isValidObjectId(patientId) || !isValidObjectId(doctorId)) {
            return res.status(400).json({
                message: "A valid patient and doctor are required",
            });
        }

        const [patient, doctor] = await Promise.all([
            Patient.findById(patientId).select("name fullName email profileImage phone accountStatus"),
            Doctor.findById(doctorId).select("name email profileImage phone specialization"),
        ]);

        if (!patient || patient.accountStatus === "promoted") {
            return res.status(404).json({
                message: "Patient not found",
            });
        }

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found",
            });
        }

        const conversation = await Conversation.create({
            patient: patient._id,
            doctor: doctor._id,
            subject,
            category,
            emergencyLevel,
            consultationFee: category === "paid_consultation" ? consultationFee : 0,
            paymentStatus: category === "paid_consultation" ? "pending" : "not_required",
            lastMessagePreview: initialMessage.slice(0, 240),
        });

        const senderSnapshot = getSenderSnapshot(req.user);
        const message = await Message.create({
            conversation: conversation._id,
            ...senderSnapshot,
            kind: "message",
            content: initialMessage,
        });

        await updateConversationActivity(conversation, initialMessage, message.createdAt);

        const populatedConversation = await populateConversationQuery(
            Conversation.findById(conversation._id)
        );
        const io = req.app.get("io");
        emitConversationMessage(io, conversation._id, message);
        emitConversationUpdate(io, populatedConversation);

        return res.status(201).json({
            message: "Conversation started successfully",
            conversation: populatedConversation,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error creating conversation",
            error: error.message,
        });
    }
};

const getConversationDetails = async(req, res) => {
    try {
        const { conversationId } = req.params;

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                message: "Invalid conversation id",
            });
        }

        const conversation = await populateConversationQuery(
            Conversation.findById(conversationId)
        );

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found",
            });
        }

        if (!canAccessConversation(conversation, req.user)) {
            return res.status(403).json({
                message: "You are not allowed to access this conversation",
            });
        }

        const messages = await Message.find({ conversation: conversation._id })
            .sort({ createdAt: 1 });

        return res.status(200).json({
            conversation,
            messages,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching conversation details",
            error: error.message,
        });
    }
};

const sendMessage = async(req, res) => {
    try {
        const { conversationId } = req.params;
        const content = String(req.body.content || "").trim();

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                message: "Invalid conversation id",
            });
        }

        if (!content) {
            return res.status(400).json({
                message: "Message content is required",
            });
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found",
            });
        }

        if (!canAccessConversation(conversation, req.user)) {
            return res.status(403).json({
                message: "You are not allowed to send messages in this conversation",
            });
        }

        if (
            req.user.role === "admin" &&
            conversation.reportStatus === "none" &&
            conversation.category !== "emergency"
        ) {
            return res.status(403).json({
                message: "Admins can only join reported or emergency conversations",
            });
        }

        const senderSnapshot = getSenderSnapshot(req.user);
        const message = await Message.create({
            conversation: conversation._id,
            ...senderSnapshot,
            kind: "message",
            content,
        });

        if (conversation.status === "closed") {
            conversation.status = "open";
        }

        await updateConversationActivity(conversation, content, message.createdAt);

        const populatedConversation = await populateConversationQuery(
            Conversation.findById(conversation._id)
        );
        const io = req.app.get("io");
        emitConversationMessage(io, conversation._id, message);
        emitConversationUpdate(io, populatedConversation);

        return res.status(201).json({
            message: "Message sent successfully",
            chatMessage: message,
            conversation: populatedConversation,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error sending message",
            error: error.message,
        });
    }
};

const reportConversation = async(req, res) => {
    try {
        const { conversationId } = req.params;
        const reason = String(req.body.reason || "").trim();

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                message: "Invalid conversation id",
            });
        }

        if (!reason) {
            return res.status(400).json({
                message: "A report reason is required",
            });
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found",
            });
        }

        if (!["patient", "doctor"].includes(req.user.role) || !canAccessConversation(conversation, req.user)) {
            return res.status(403).json({
                message: "Only the patient or doctor in this conversation can report it",
            });
        }

        conversation.status = "reported";
        conversation.reportStatus = "pending";
        conversation.reportReason = reason;
        conversation.reportedByRole = req.user.role;
        conversation.reportedAt = new Date();

        const reportMessage = await Message.create({
            conversation: conversation._id,
            ...getSenderSnapshot(req.user),
            kind: "report",
            content: `Reported to admin: ${reason}`,
        });

        await updateConversationActivity(conversation, reportMessage.content, reportMessage.createdAt);

        const populatedConversation = await populateConversationQuery(
            Conversation.findById(conversation._id)
        );
        const io = req.app.get("io");
        emitConversationMessage(io, conversation._id, reportMessage);
        emitConversationUpdate(io, populatedConversation);

        return res.status(200).json({
            message: "Conversation reported to admin successfully",
            conversation: populatedConversation,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error reporting conversation",
            error: error.message,
        });
    }
};

const updatePaymentStatus = async(req, res) => {
    try {
        const { conversationId } = req.params;
        const paymentStatus = req.body.paymentStatus;
        const consultationFee = Number(req.body.consultationFee);

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                message: "Invalid conversation id",
            });
        }

        if (!ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) {
            return res.status(400).json({
                message: "Invalid payment status",
            });
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found",
            });
        }

        if (conversation.category !== "paid_consultation") {
            return res.status(400).json({
                message: "Payment status can only be updated for paid consultations",
            });
        }

        if (!canAccessConversation(conversation, req.user)) {
            return res.status(403).json({
                message: "You are not allowed to update payment status for this conversation",
            });
        }

        if (Number.isFinite(consultationFee) && consultationFee >= 0) {
            conversation.consultationFee = consultationFee;
        }

        conversation.paymentStatus = paymentStatus;
        conversation.paidAt = paymentStatus === "paid" ? new Date() : conversation.paidAt;
        await conversation.save();

        const systemMessage = await Message.create({
            conversation: conversation._id,
            ...getSenderSnapshot(req.user),
            kind: "system",
            content: `Payment status updated to ${paymentStatus.replace("_", " ")}.`,
        });

        await updateConversationActivity(conversation, systemMessage.content, systemMessage.createdAt);

        const populatedConversation = await populateConversationQuery(
            Conversation.findById(conversation._id)
        );
        const io = req.app.get("io");
        emitConversationMessage(io, conversation._id, systemMessage);
        emitConversationUpdate(io, populatedConversation);

        return res.status(200).json({
            message: "Payment status updated successfully",
            conversation: populatedConversation,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error updating payment status",
            error: error.message,
        });
    }
};

const updateConversationStatus = async(req, res) => {
    try {
        const { conversationId } = req.params;
        const status = req.body.status;
        const note = String(req.body.note || "").trim();

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                message: "Invalid conversation id",
            });
        }

        if (!ALLOWED_CONVERSATION_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Invalid conversation status",
            });
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found",
            });
        }

        if (!canAccessConversation(conversation, req.user)) {
            return res.status(403).json({
                message: "You are not allowed to update this conversation status",
            });
        }

        conversation.status = status;

        if (status === "resolved" && conversation.reportStatus === "pending") {
            conversation.reportStatus = "resolved";
        }

        await conversation.save();

        if (note) {
            const systemMessage = await Message.create({
                conversation: conversation._id,
                ...getSenderSnapshot(req.user),
                kind: "system",
                content: `Conversation status changed to ${status}. ${note}`,
            });

            await updateConversationActivity(conversation, systemMessage.content, systemMessage.createdAt);
        }

        const populatedConversation = await populateConversationQuery(
            Conversation.findById(conversation._id)
        );
        const io = req.app.get("io");
        if (note) {
            const latestSystemMessage = await Message.findOne({ conversation: conversation._id })
                .sort({ createdAt: -1 });
            emitConversationMessage(io, conversation._id, latestSystemMessage);
        }
        emitConversationUpdate(io, populatedConversation);

        return res.status(200).json({
            message: "Conversation status updated successfully",
            conversation: populatedConversation,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error updating conversation status",
            error: error.message,
        });
    }
};

const reviewConversationReport = async(req, res) => {
    try {
        const { conversationId } = req.params;
        const reportStatus = req.body.reportStatus;
        const adminReviewNotes = String(req.body.adminReviewNotes || "").trim();

        if (!isValidObjectId(conversationId)) {
            return res.status(400).json({
                message: "Invalid conversation id",
            });
        }

        if (!ALLOWED_REPORT_STATUSES.includes(reportStatus)) {
            return res.status(400).json({
                message: "Invalid report status",
            });
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found",
            });
        }

        conversation.reportStatus = reportStatus;
        conversation.adminReviewNotes = adminReviewNotes;

        if (reportStatus === "resolved") {
            conversation.status = "resolved";
        } else if (conversation.status === "reported") {
            conversation.status = "open";
        }

        await conversation.save();

        if (adminReviewNotes) {
            const adminMessage = await Message.create({
                conversation: conversation._id,
                ...getSenderSnapshot(req.user),
                kind: "system",
                content: `Admin review (${reportStatus}): ${adminReviewNotes}`,
            });

            await updateConversationActivity(conversation, adminMessage.content, adminMessage.createdAt);
        }

        const populatedConversation = await populateConversationQuery(
            Conversation.findById(conversation._id)
        );
        const io = req.app.get("io");
        if (adminReviewNotes) {
            const latestSystemMessage = await Message.findOne({ conversation: conversation._id })
                .sort({ createdAt: -1 });
            emitConversationMessage(io, conversation._id, latestSystemMessage);
        }
        emitConversationUpdate(io, populatedConversation);

        return res.status(200).json({
            message: "Conversation review updated successfully",
            conversation: populatedConversation,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error reviewing conversation",
            error: error.message,
        });
    }
};

const purchaseConsultation = async(req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                message: "Only patients can purchase a consultation",
            });
        }

        const doctorId = String(req.body.doctorId || "").trim();
        const subject = String(req.body.subject || "").trim();
        const initialMessage = String(req.body.initialMessage || "").trim();

        if (!isValidObjectId(doctorId)) {
            return res.status(400).json({
                message: "A valid doctor is required",
            });
        }

        if (!subject || !initialMessage) {
            return res.status(400).json({
                message: "Subject and consultation details are required",
            });
        }

        const [patient, doctor] = await Promise.all([
            Patient.findById(req.user._id).select("name fullName email profileImage phone accountStatus"),
            Doctor.findById(doctorId).select("name email profileImage phone specialization consultationFee offersPaidConsultations"),
        ]);

        if (!patient || patient.accountStatus === "promoted") {
            return res.status(404).json({
                message: "Patient not found",
            });
        }

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found",
            });
        }

        if (!doctor.offersPaidConsultations || Number(doctor.consultationFee || 0) <= 0) {
            return res.status(400).json({
                message: "This doctor does not offer paid consultations yet",
            });
        }

        const conversation = await Conversation.create({
            patient: patient._id,
            doctor: doctor._id,
            subject,
            category: "paid_consultation",
            emergencyLevel: "normal",
            consultationFee: Number(doctor.consultationFee || 0),
            paymentStatus: "paid",
            paidAt: new Date(),
            paymentMethod: "portal_checkout",
            lastMessagePreview: initialMessage.slice(0, 240),
        });

        const patientMessage = await Message.create({
            conversation: conversation._id,
            senderId: req.user._id,
            senderRole: req.user.role,
            senderName: getDisplayName(req.user),
            senderProfileImage: req.user.profileImage || "",
            kind: "message",
            content: initialMessage,
        });

        const paymentMessage = await Message.create({
            conversation: conversation._id,
            senderId: req.user._id,
            senderRole: req.user.role,
            senderName: getDisplayName(req.user),
            senderProfileImage: req.user.profileImage || "",
            kind: "system",
            content: `Consultation purchased successfully for $${Number(doctor.consultationFee || 0)}.`,
        });

        await updateConversationActivity(conversation, paymentMessage.content, paymentMessage.createdAt);

        const populatedConversation = await populateConversationQuery(
            Conversation.findById(conversation._id)
        );

        const io = req.app.get("io");
        emitConversationMessage(io, conversation._id, patientMessage);
        emitConversationMessage(io, conversation._id, paymentMessage);
        emitConversationUpdate(io, populatedConversation);

        return res.status(201).json({
            message: "Consultation purchased and chat opened successfully",
            conversation: populatedConversation,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error purchasing consultation",
            error: error.message,
        });
    }
};

module.exports = {
    createConversation,
    getConversationDetails,
    listConversations,
    purchaseConsultation,
    reportConversation,
    reviewConversationReport,
    sendMessage,
    updateConversationStatus,
    updatePaymentStatus,
};
