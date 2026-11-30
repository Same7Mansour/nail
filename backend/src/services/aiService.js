const fs = require("fs");
const path = require("path");
const { Blob } = require("buffer");

const DEFAULT_AI_API_URL = "http://localhost:5001";
const REQUEST_TIMEOUT_MS = 30000;

const resolveAiApiUrl = () => {
    return (process.env.AI_API_URL || DEFAULT_AI_API_URL).replace(/\/+$/, "");
};

const resolveImagePath = (imagePath) => {
    if (!imagePath) {
        throw new Error("Image path is required");
    }

    return path.isAbsolute(imagePath)
        ? imagePath
        : path.resolve(__dirname, "../../", imagePath);
};

const detectMimeType = (filePath) => {
    const extension = path.extname(filePath).toLowerCase();

    if (extension === ".png") return "image/png";
    if (extension === ".webp") return "image/webp";
    if (extension === ".bmp") return "image/bmp";
    if (extension === ".gif") return "image/gif";

    return "image/jpeg";
};

const parseAiResponse = async(response) => {
    const rawBody = await response.text();
    let payload = {};

    if (rawBody) {
        try {
            payload = JSON.parse(rawBody);
        } catch (error) {
            payload = {
                message: rawBody,
            };
        }
    }

    if (!response.ok) {
        const error = new Error(
            payload.message ||
            payload.error ||
            `AI API request failed with status ${response.status}`
        );

        error.statusCode = response.status;
        error.details = payload.details || payload.error || "";
        throw error;
    }

    return payload;
};

const fetchWithTimeout = async(url, options) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal,
        });

        return await parseAiResponse(response);
    } catch (error) {
        if (error.name === "AbortError") {
            const timeoutError = new Error("AI API timed out while processing the request");
            timeoutError.statusCode = 504;
            throw timeoutError;
        }

        if (error.statusCode) {
            throw error;
        }

        const unavailableError = new Error(
            "AI API is unavailable. Make sure the AI server is running on the configured port."
        );
        unavailableError.statusCode = 503;
        unavailableError.details = error.message;
        throw unavailableError;
    } finally {
        clearTimeout(timeout);
    }
};

const mapImagePrediction = (payload) => {
    const prediction = payload?.data?.prediction || payload?.prediction || {};

    return {
        predictedDisease: prediction.predictedDisease || "",
        confidence: prediction.confidence ?? null,
        topPredictions: prediction.topPredictions || [],
        conditionDetails: prediction.conditionDetails || null,
        source: prediction.source || "ai-api",
    };
};

const analyzeImage = async(imagePath, originalName = "") => {
    const absoluteImagePath = resolveImagePath(imagePath);

    if (!fs.existsSync(absoluteImagePath)) {
        const notFoundError = new Error(`Uploaded image was not found at ${absoluteImagePath}`);
        notFoundError.statusCode = 404;
        throw notFoundError;
    }

    const buffer = fs.readFileSync(absoluteImagePath);
    const formData = new FormData();
    const mimeType = detectMimeType(absoluteImagePath);

    formData.append(
        "image",
        new Blob([buffer], { type: mimeType }),
        originalName || path.basename(absoluteImagePath)
    );

    return await fetchWithTimeout(`${resolveAiApiUrl()}/api/v1/analyze`, {
        method: "POST",
        body: formData,
    });
};

const analyzeText = async(text) => {
    return await fetchWithTimeout(`${resolveAiApiUrl()}/api/v1/analyze`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            text,
        }),
    });
};

const startChatConversation = async(analysisContext = null) => {
    return await fetchWithTimeout(`${resolveAiApiUrl()}/api/v1/chat/start`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            analysisContext,
        }),
    });
};

const sendChatMessage = async(conversationId, message) => {
    return await fetchWithTimeout(`${resolveAiApiUrl()}/api/v1/chat/message`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            conversationId,
            message,
        }),
    });
};

const getChatConversation = async(conversationId) => {
    return await fetchWithTimeout(`${resolveAiApiUrl()}/api/v1/chat/${conversationId}`, {
        method: "GET",
    });
};

const predictNailDisease = async(imagePath, originalName = "") => {
    const payload = await analyzeImage(imagePath, originalName);
    return mapImagePrediction(payload);
};

module.exports = {
    analyzeImage,
    analyzeText,
    startChatConversation,
    sendChatMessage,
    getChatConversation,
    predictNailDisease,
};
