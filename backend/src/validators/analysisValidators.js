const validateCreateAnalysis = (body) => {
    const { imageUrl, prediction, confidence } = body;

    if (!imageUrl || !prediction || confidence === undefined) {
        return "imageUrl, prediction, and confidence are required";
    }

    if (typeof imageUrl !== "string" || !imageUrl.startsWith("/uploads/")) {
        return "Invalid imageUrl";
    }

    if (typeof prediction !== "string" || !prediction.trim()) {
        return "Invalid prediction";
    }

    if (typeof confidence !== "number" || confidence < 0 || confidence > 100) {
        return "Confidence must be a number between 0 and 100";
    }

    return null;
};

const validateReviewAnalysis = (body) => {
    const { doctorNote, status } = body;

    if (!doctorNote && !status) {
        return "doctorNote or status is required";
    }

    if (status && !["pending", "reviewed"].includes(status)) {
        return "Status must be pending or reviewed";
    }

    return null;
};

module.exports = {
    validateCreateAnalysis,
    validateReviewAnalysis
};