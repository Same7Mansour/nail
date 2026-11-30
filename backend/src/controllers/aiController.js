const {
    analyzeImage,
    analyzeText,
    getChatConversation,
    sendChatMessage,
    startChatConversation,
} = require("../services/aiService");
const { sendError, sendSuccess } = require("../utils/apiResponse");

const analyzeWithAi = async(req, res) => {
    try {
        if (req.file) {
            const payload = await analyzeImage(req.file.path, req.file.originalname);

            return sendSuccess(res, {
                message: "AI image analysis completed successfully",
                data: payload.data || payload,
            });
        }

        const text = String(req.body.text || "").trim();

        if (!text) {
            return sendError(res, {
                statusCode: 400,
                message: "Provide either an image file or text input",
            });
        }

        const payload = await analyzeText(text);

        return sendSuccess(res, {
            message: "AI text analysis completed successfully",
            data: payload.data || payload,
        });
    } catch (error) {
        return sendError(res, {
            statusCode: error.statusCode || 503,
            message: "Unable to complete AI analysis",
            error: error.message,
            details: error.details,
        });
    }
};

const predictWithAi = async(req, res) => {
    try {
        if (!req.file) {
            return sendError(res, {
                statusCode: 400,
                message: "Image is required",
            });
        }

        const payload = await analyzeImage(req.file.path, req.file.originalname);

        return sendSuccess(res, {
            message: "AI prediction completed successfully",
            data: payload.data || payload,
        });
    } catch (error) {
        return sendError(res, {
            statusCode: error.statusCode || 503,
            message: "Unable to complete AI prediction",
            error: error.message,
            details: error.details,
        });
    }
};

const startAiChat = async(req, res) => {
    try {
        const payload = await startChatConversation(req.body.analysisContext || null);

        return sendSuccess(res, {
            message: "AI chat started successfully",
            data: payload.data || payload,
        });
    } catch (error) {
        return sendError(res, {
            statusCode: error.statusCode || 503,
            message: "Unable to start AI chat",
            error: error.message,
            details: error.details,
        });
    }
};

const continueAiChat = async(req, res) => {
    try {
        const conversationId = String(req.body.conversationId || "").trim();
        const message = String(req.body.message || "").trim();

        if (!conversationId) {
            return sendError(res, {
                statusCode: 400,
                message: "Conversation ID is required",
            });
        }

        if (!message) {
            return sendError(res, {
                statusCode: 400,
                message: "Message is required",
            });
        }

        const payload = await sendChatMessage(conversationId, message);

        return sendSuccess(res, {
            message: "AI chat message completed successfully",
            data: payload.data || payload,
        });
    } catch (error) {
        return sendError(res, {
            statusCode: error.statusCode || 503,
            message: "Unable to continue AI chat",
            error: error.message,
            details: error.details,
        });
    }
};

const getAiChat = async(req, res) => {
    try {
        const conversationId = String(req.params.conversationId || "").trim();

        if (!conversationId) {
            return sendError(res, {
                statusCode: 400,
                message: "Conversation ID is required",
            });
        }

        const payload = await getChatConversation(conversationId);

        return sendSuccess(res, {
            message: "AI chat conversation fetched successfully",
            data: payload.data || payload,
        });
    } catch (error) {
        return sendError(res, {
            statusCode: error.statusCode || 503,
            message: "Unable to fetch AI chat conversation",
            error: error.message,
            details: error.details,
        });
    }
};

module.exports = {
    analyzeWithAi,
    predictWithAi,
    startAiChat,
    continueAiChat,
    getAiChat,
};
