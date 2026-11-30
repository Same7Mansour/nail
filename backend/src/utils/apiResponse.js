const sendSuccess = (res, {
    statusCode = 200,
    message = "Request completed successfully",
    data = {},
}) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data,
        ...data,
    });
};

const sendError = (res, {
    statusCode = 500,
    message = "Something went wrong",
    error = "",
    details = undefined,
}) => {
    return res.status(statusCode).json({
        success: false,
        message,
        error,
        details,
    });
};

module.exports = {
    sendSuccess,
    sendError,
};
