const { createHash, randomBytes } = require("crypto");

const createPlainToken = () => randomBytes(32).toString("hex");

const hashToken = (token) => {
    return createHash("sha256").update(String(token)).digest("hex");
};

module.exports = {
    createPlainToken,
    hashToken,
};
