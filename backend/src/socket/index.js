const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const Admin = require("../models/Admin");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { canAccessConversation } = require("../utils/conversationPermissions");
const {
    ADMIN_ALERTS_ROOM,
    emitConversationMessage,
    emitConversationUpdate,
    getConversationRoom,
    getUserRoom,
} = require("../services/realtimeService");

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

const getModelByRole = (role) => {
    if (role === "admin") return Admin;
    if (role === "doctor") return Doctor;
    if (role === "patient") return Patient;
    return null;
};

const getDisplayName = (user) => {
    if (!user) return "Unknown user";
    if (user.role === "patient") {
        return user.fullName || user.name || user.email || "Patient";
    }
    return user.name || user.email || "User";
};

const updateConversationActivity = async(conversation, content, timestamp = new Date()) => {
    conversation.lastMessageAt = timestamp;
    conversation.lastMessagePreview = String(content || "").trim().slice(0, 240);
    await conversation.save();
};

const initializeSocketServer = (httpServer, app) => {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL || "http://localhost:5173",
            credentials: true,
        },
    });

    io.use(async(socket, next) => {
        try {
            const authToken = socket.handshake.auth?.token || "";
            const bearerToken = socket.handshake.headers?.authorization?.startsWith("Bearer ")
                ? socket.handshake.headers.authorization.split(" ")[1]
                : "";
            const token = authToken || bearerToken;

            if (!token) {
                return next(new Error("Authentication token is required"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const Model = getModelByRole(decoded.role);

            if (!Model) {
                return next(new Error("Invalid user role"));
            }

            const user = await Model.findById(decoded.id).select("-password");

            if (!user) {
                return next(new Error("Account not found"));
            }

            socket.user = {
                ...user.toObject(),
                _id: user._id,
                role: decoded.role,
            };

            socket.join(getUserRoom(decoded.role, user._id));
            if (decoded.role === "admin") {
                socket.join(ADMIN_ALERTS_ROOM);
            }

            return next();
        } catch (error) {
            return next(new Error("Socket authentication failed"));
        }
    });

    io.on("connection", (socket) => {
        socket.emit("socket:ready", {
            userId: String(socket.user._id),
            role: socket.user.role,
        });

        socket.on("conversation:join", async(payload = {}, ack = () => {}) => {
            try {
                const conversation = await Conversation.findById(payload.conversationId);

                if (!conversation || !canAccessConversation(conversation, socket.user)) {
                    return ack({ ok: false, message: "You cannot join this conversation" });
                }

                socket.join(getConversationRoom(conversation._id));
                return ack({ ok: true });
            } catch (error) {
                return ack({ ok: false, message: error.message });
            }
        });

        socket.on("conversation:leave", (payload = {}) => {
            if (!payload.conversationId) return;
            socket.leave(getConversationRoom(payload.conversationId));
        });

        socket.on("conversation:typing", async(payload = {}) => {
            try {
                if (!payload.conversationId) return;

                const conversation = await Conversation.findById(payload.conversationId);
                if (!conversation || !canAccessConversation(conversation, socket.user)) return;

                socket.to(getConversationRoom(conversation._id)).emit("conversation:typing", {
                    conversationId: String(conversation._id),
                    userId: String(socket.user._id),
                    role: socket.user.role,
                    name: getDisplayName(socket.user),
                    isTyping: Boolean(payload.isTyping),
                });
            } catch (error) {
                return;
            }
        });

        socket.on("conversation:send", async(payload = {}, ack = () => {}) => {
            try {
                const conversationId = String(payload.conversationId || "").trim();
                const content = String(payload.content || "").trim();

                if (!conversationId || !content) {
                    return ack({ ok: false, message: "Conversation id and message content are required" });
                }

                const conversation = await Conversation.findById(conversationId);

                if (!conversation || !canAccessConversation(conversation, socket.user)) {
                    return ack({ ok: false, message: "You cannot send a message in this conversation" });
                }

                if (
                    socket.user.role === "admin" &&
                    conversation.reportStatus === "none" &&
                    conversation.category !== "emergency"
                ) {
                    return ack({ ok: false, message: "Admin replies are limited to reported or emergency conversations" });
                }

                const message = await Message.create({
                    conversation: conversation._id,
                    senderId: socket.user._id,
                    senderRole: socket.user.role,
                    senderName: getDisplayName(socket.user),
                    senderProfileImage: socket.user.profileImage || "",
                    kind: "message",
                    content,
                });

                if (conversation.status === "closed") {
                    conversation.status = "open";
                }

                await updateConversationActivity(conversation, content, message.createdAt);

                const populatedConversation = await Conversation.findById(conversation._id)
                    .populate(conversationPopulate);

                emitConversationMessage(io, conversation._id, message);
                emitConversationUpdate(io, populatedConversation);

                return ack({
                    ok: true,
                    message: "Message sent successfully",
                });
            } catch (error) {
                return ack({ ok: false, message: error.message });
            }
        });
    });

    app.set("io", io);
    return io;
};

module.exports = initializeSocketServer;
