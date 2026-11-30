const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");

const getModelByRole = (role) => {
    if (role === "admin") return Admin;
    if (role === "doctor") return Doctor;
    if (role === "patient") return Patient;
    return null;
};

const protect = async(req, res, next) => {
    try {
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return res.status(401).json({
                message: "Not authorized, no token",
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const Model = getModelByRole(decoded.role);

        if (!Model) {
            return res.status(401).json({
                message: "Invalid user role in token",
            });
        }

        req.user = await Model.findById(decoded.id).select("-password");

        if (!req.user) {
            return res.status(401).json({
                message: "Account not found",
            });
        }

        req.user.role = decoded.role;

        next();
    } catch (error) {
        res.status(401).json({
            message: "Not authorized",
            error: error.message,
        });
    }
};

module.exports = protect;
