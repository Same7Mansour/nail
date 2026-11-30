const express = require("express");
const router = express.Router();

const {
    registerAdmin,
    loginAdmin,
    forgotPassword,
    authenticateWithGoogle,
    resetPassword,
    verifyEmail,
} = require("../controllers/authController");

router.post("/admin/register", registerAdmin);
router.post("/admin/login", loginAdmin);
router.post("/google/:role", authenticateWithGoogle);
router.post("/:role/forgot-password", forgotPassword);
router.post("/:role/reset-password", resetPassword);
router.get("/:role/verify-email", verifyEmail);

module.exports = router;
