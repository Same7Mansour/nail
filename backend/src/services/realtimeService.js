const ADMIN_ALERTS_ROOM = "admins:alerts";

const getUserRoom = (role, userId) => `user:${role}:${String(userId)}`;
const getConversationRoom = (conversationId) => `conversation:${String(conversationId)}`;

const normalizeConversationPayload = (conversation) => {
    if (!conversation) return null;
    return typeof conversation.toObject === "function"
        ? conversation.toObject()
        : conversation;
};

const emitConversationUpdate = (io, conversation) => {
    if (!io || !conversation) return;

    const payload = normalizeConversationPayload(conversation);
    const patientId = payload.patient?._id || payload.patient;
    const doctorId = payload.doctor?._id || payload.doctor;

    if (patientId) {
        io.to(getUserRoom("patient", patientId)).emit("conversation:updated", payload);
    }

    if (doctorId) {
        io.to(getUserRoom("doctor", doctorId)).emit("conversation:updated", payload);
    }

    if (payload.reportStatus !== "none" || payload.category === "emergency") {
        io.to(ADMIN_ALERTS_ROOM).emit("conversation:updated", payload);
    }
};

const emitConversationMessage = (io, conversationId, message) => {
    if (!io || !conversationId || !message) return;

    io.to(getConversationRoom(conversationId)).emit("conversation:message", {
        conversationId: String(conversationId),
        message: typeof message.toObject === "function" ? message.toObject() : message,
    });
};

const emitTyping = (io, conversationId, payload) => {
    if (!io || !conversationId) return;
    io.to(getConversationRoom(conversationId)).emit("conversation:typing", payload);
};

module.exports = {
    ADMIN_ALERTS_ROOM,
    emitConversationMessage,
    emitConversationUpdate,
    emitTyping,
    getConversationRoom,
    getUserRoom,
};
