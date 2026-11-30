const isValidObjectId = (value) => {
    return typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);
};

const validateCreatePost = (body) => {
    const { title, content, date, publishAt, expiresAt } = body;

    if (!title || typeof title !== "string" || !title.trim()) {
        return "Title is required";
    }

    if (!content || typeof content !== "string" || !content.trim()) {
        return "Content is required";
    }

    if (date !== undefined && date !== null && date !== "" && Number.isNaN(Date.parse(date))) {
        return "Publish date must be a valid date";
    }

    if (publishAt !== undefined && publishAt !== null && publishAt !== "" && Number.isNaN(Date.parse(publishAt))) {
        return "Publish date must be a valid date";
    }

    if (expiresAt !== undefined && expiresAt !== null && expiresAt !== "" && Number.isNaN(Date.parse(expiresAt))) {
        return "Deadline must be a valid date";
    }

    const publishReference = publishAt || date;

    if (
        publishReference &&
        expiresAt &&
        !Number.isNaN(Date.parse(publishReference)) &&
        !Number.isNaN(Date.parse(expiresAt)) &&
        new Date(expiresAt).getTime() <= new Date(publishReference).getTime()
    ) {
        return "Deadline must be after the publish date";
    }

    return null;
};

const validateUpdatePost = (body) => {
    const { title, content, date, publishAt, expiresAt } = body;

    if (
        title === undefined &&
        content === undefined &&
        date === undefined &&
        publishAt === undefined &&
        expiresAt === undefined
    ) {
        return "At least one field is required";
    }

    if (title !== undefined && (typeof title !== "string" || !title.trim())) {
        return "Title must be a non-empty string";
    }

    if (content !== undefined && (typeof content !== "string" || !content.trim())) {
        return "Content must be a non-empty string";
    }

    if (date !== undefined && date !== null && date !== "" && Number.isNaN(Date.parse(date))) {
        return "Publish date must be a valid date";
    }

    if (publishAt !== undefined && publishAt !== null && publishAt !== "" && Number.isNaN(Date.parse(publishAt))) {
        return "Publish date must be a valid date";
    }

    if (expiresAt !== undefined && expiresAt !== null && expiresAt !== "" && Number.isNaN(Date.parse(expiresAt))) {
        return "Deadline must be a valid date";
    }

    const publishReference = publishAt || date;

    if (
        publishReference &&
        expiresAt &&
        !Number.isNaN(Date.parse(publishReference)) &&
        !Number.isNaN(Date.parse(expiresAt)) &&
        new Date(expiresAt).getTime() <= new Date(publishReference).getTime()
    ) {
        return "Deadline must be after the publish date";
    }

    return null;
};

const validateCreateVideo = (body) => {
    const { filePath } = body;

    if (!filePath || typeof filePath !== "string" || !filePath.trim()) {
        return "filePath is required";
    }

    return null;
};

const validateUpdateVideo = (body) => {
    const { filePath, date } = body;

    if (filePath === undefined && date === undefined) {
        return "At least one field is required";
    }

    if (filePath !== undefined && (typeof filePath !== "string" || !filePath.trim())) {
        return "filePath must be a non-empty string";
    }

    if (date !== undefined && Number.isNaN(Date.parse(date))) {
        return "Date must be a valid date";
    }

    return null;
};

const validateCreateReport = (body) => {
    const { patient, doctor, analysis, result, notes } = body;

    if (!patient || !isValidObjectId(patient)) {
        return "Valid patient id is required";
    }

    if (doctor !== undefined && !isValidObjectId(doctor)) {
        return "Doctor id must be valid";
    }

    if (analysis !== undefined && analysis !== null && !isValidObjectId(analysis)) {
        return "Analysis id must be valid";
    }

    if (!result && !notes && !analysis) {
        return "At least one of result, notes, or analysis is required";
    }

    if (result !== undefined && typeof result !== "string") {
        return "Result must be a string";
    }

    if (notes !== undefined && typeof notes !== "string") {
        return "Notes must be a string";
    }

    return null;
};

const validateUpdateReport = (body) => {
    const { patient, doctor, analysis, result, notes, date } = body;

    if (
        patient === undefined &&
        doctor === undefined &&
        analysis === undefined &&
        result === undefined &&
        notes === undefined &&
        date === undefined
    ) {
        return "At least one field is required";
    }

    if (patient !== undefined && !isValidObjectId(patient)) {
        return "Patient id must be valid";
    }

    if (doctor !== undefined && !isValidObjectId(doctor)) {
        return "Doctor id must be valid";
    }

    if (analysis !== undefined && analysis !== null && !isValidObjectId(analysis)) {
        return "Analysis id must be valid";
    }

    if (result !== undefined && typeof result !== "string") {
        return "Result must be a string";
    }

    if (notes !== undefined && typeof notes !== "string") {
        return "Notes must be a string";
    }

    if (date !== undefined && Number.isNaN(Date.parse(date))) {
        return "Date must be a valid date";
    }

    return null;
};

module.exports = {
    validateCreatePost,
    validateUpdatePost,
    validateCreateVideo,
    validateUpdateVideo,
    validateCreateReport,
    validateUpdateReport,
};
