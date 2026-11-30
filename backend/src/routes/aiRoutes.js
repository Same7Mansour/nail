const express = require("express");

const upload = require("../middlewares/uploadMiddleware");
const {
    analyzeWithAi,
    predictWithAi,
    startAiChat,
    continueAiChat,
    getAiChat,
} = require("../controllers/aiController");

const router = express.Router();

router.post("/analyze", upload.single("image"), analyzeWithAi);
router.post("/predict", upload.single("image"), predictWithAi);
router.post("/chat/start", startAiChat);
router.post("/chat/message", continueAiChat);
router.get("/chat/:conversationId", getAiChat);

module.exports = router;
