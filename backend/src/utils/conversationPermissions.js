const canAdminAccessConversation = (conversation) => {
    if (!conversation) return false;
    return conversation.reportStatus !== "none" || conversation.category === "emergency";
};

const canAccessConversation = (conversation, user) => {
    if (!conversation || !user) return false;

    if (user.role === "admin") {
        return canAdminAccessConversation(conversation);
    }

    if (user.role === "patient") {
        return String(conversation.patient?._id || conversation.patient) === String(user._id || user.id);
    }

    if (user.role === "doctor") {
        return String(conversation.doctor?._id || conversation.doctor) === String(user._id || user.id);
    }

    return false;
};

module.exports = {
    canAccessConversation,
    canAdminAccessConversation,
};
