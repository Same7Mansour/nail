const CONVERSATIONS_KEY = "smart-nail-ai-chat-conversations";
const ACTIVE_CONVERSATION_KEY = "smart-nail-ai-chat-active-conversation";
const ANALYSIS_CONTEXT_KEY = "smart-nail-ai-latest-analysis-context";

function safeParse(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function loadStoredConversations() {
  return safeParse(localStorage.getItem(CONVERSATIONS_KEY), []);
}

export function saveStoredConversations(conversations) {
  localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
}

export function loadActiveConversationId() {
  return localStorage.getItem(ACTIVE_CONVERSATION_KEY) || "";
}

export function saveActiveConversationId(conversationId) {
  if (!conversationId) {
    localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
    return;
  }

  localStorage.setItem(ACTIVE_CONVERSATION_KEY, conversationId);
}

export function saveLatestAnalysisContext(analysis = {}) {
  const predictedCondition = analysis.aiPredictedDisease || analysis.predictedDisease || analysis.result || "";
  const confidence = analysis.aiConfidence ?? analysis.confidence ?? null;
  const topPredictions = analysis.aiTopPredictions || analysis.aiPrediction?.topPredictions || [];

  if (!predictedCondition) return;

  localStorage.setItem(
    ANALYSIS_CONTEXT_KEY,
    JSON.stringify({
      analysisId: analysis._id || "",
      predictedCondition,
      confidence,
      topPredictions,
      status: analysis.status || "",
      createdAt: analysis.createdAt || "",
    })
  );
}

export function loadLatestAnalysisContext() {
  return safeParse(localStorage.getItem(ANALYSIS_CONTEXT_KEY), null);
}
