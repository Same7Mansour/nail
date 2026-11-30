const express = require("express");

const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const {
    createConversation,
    getConversationDetails,
    listConversations,
    purchaseConsultation,
    reportConversation,
    reviewConversationReport,
    sendMessage,
    updateConversationStatus,
    updatePaymentStatus,
} = require("../controllers/conversationController");

const router = express.Router();

router.get("/", protect, authorizeRoles("patient", "doctor", "admin"), listConversations);
router.post("/", protect, authorizeRoles("patient", "doctor"), createConversation);
router.post("/purchase", protect, authorizeRoles("patient"), purchaseConsultation);
router.get("/:conversationId", protect, authorizeRoles("patient", "doctor", "admin"), getConversationDetails);
router.post("/:conversationId/messages", protect, authorizeRoles("patient", "doctor", "admin"), sendMessage);
router.post("/:conversationId/report", protect, authorizeRoles("patient", "doctor"), reportConversation);
router.patch("/:conversationId/payment", protect, authorizeRoles("doctor", "admin"), updatePaymentStatus);
router.patch("/:conversationId/status", protect, authorizeRoles("doctor", "admin"), updateConversationStatus);
router.patch("/:conversationId/admin-review", protect, authorizeRoles("admin"), reviewConversationReport);

module.exports = router;
