import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import aiChatbotAvatar from "@/assets/ai-chatbot-avatar.svg";
import {
  getAiChatConversation,
  sendAiChatMessage,
  startAiChat,
} from "@/services/aiService";
import { extractErrorMessage, formatDate } from "@/utils/helpers";
import {
  loadActiveConversationId,
  loadLatestAnalysisContext,
  loadStoredConversations,
  saveActiveConversationId,
  saveStoredConversations,
} from "@/utils/aiChatStorage";

const defaultPrompts = [
  "What does this result mean?",
  "Should I see a doctor?",
  "What should I do next?",
];

function sameAnalysisContext(first, second) {
  if (!first || !second) return false;
  return (
    (first.analysisId || "") === (second.analysisId || "") &&
    (first.predictedCondition || "") === (second.predictedCondition || "")
  );
}

function buildConversationPreview(conversation = {}) {
  const lastAssistant = [...(conversation.history || [])]
    .reverse()
    .find((item) => item.role === "assistant");
  return lastAssistant?.content || "Start a new follow-up question";
}

function mergeConversation(existing = {}, payload = {}) {
  const history = payload.history || existing.history || [];
  return {
    id: payload.conversationId || payload.id || existing.id,
    title: payload.title || existing.title || "Nail AI Assistant",
    provider: payload.provider || existing.provider || "ai-model",
    history,
    followUpQuestions: payload.followUpQuestions || existing.followUpQuestions || defaultPrompts,
    analysisContext: payload.analysisContext || existing.analysisContext || null,
    createdAt: payload.createdAt || existing.createdAt || new Date().toISOString(),
    updatedAt: payload.updatedAt || existing.updatedAt || new Date().toISOString(),
    preview: buildConversationPreview({ history }),
  };
}

function upsertConversation(conversations, payload) {
  const nextConversation = mergeConversation(
    conversations.find((item) => item.id === (payload.conversationId || payload.id)),
    payload
  );

  const rest = conversations.filter((item) => item.id !== nextConversation.id);
  return [nextConversation, ...rest].sort(
    (first, second) => new Date(second.updatedAt) - new Date(first.updatedAt)
  );
}

function SendIcon({ className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      <path d="M3.4 20.4 21.2 12 3.4 3.6l2 6.9 8.1 1.5-8.1 1.5-2 6.9Z" />
    </svg>
  );
}

function ChatbotPopup() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [booting, setBooting] = useState(false);
  const [error, setError] = useState("");
  const [conversations, setConversations] = useState(() => loadStoredConversations());
  const [activeConversationId, setActiveConversationId] = useState(() => loadActiveConversationId());
  const messagesEndRef = useRef(null);
  const latestAnalysisContext = useMemo(() => loadLatestAnalysisContext(), [open]);

  const activeConversation = useMemo(
    () =>
      conversations.find((conversation) => conversation.id === activeConversationId) ||
      conversations[0] ||
      null,
    [activeConversationId, conversations]
  );

  const placeholder = useMemo(() => {
    if (user?.role === "doctor") return "Ask a follow-up question about the nail result";
    if (user?.role === "admin") return "Ask about the AI result or next steps";
    return "Ask a follow-up question about your nail analysis";
  }, [user]);

  const quickPrompts = activeConversation?.followUpQuestions?.length
    ? activeConversation.followUpQuestions
    : defaultPrompts;

  useEffect(() => {
    saveStoredConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    if (activeConversation?.id) {
      saveActiveConversationId(activeConversation.id);
      if (activeConversation.id !== activeConversationId) {
        setActiveConversationId(activeConversation.id);
      }
      return;
    }

    saveActiveConversationId("");
  }, [activeConversation, activeConversationId]);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation, open, sending]);

  const createConversation = async (providedAnalysisContext = null) => {
    try {
      setBooting(true);
      setError("");
      const analysisContext = providedAnalysisContext || loadLatestAnalysisContext();
      const payload = await startAiChat(analysisContext);
      setConversations((current) => upsertConversation(current, payload));
      setActiveConversationId(payload.conversationId);
      return payload;
    } catch (err) {
      const message = extractErrorMessage(err, "AI assistant is unavailable right now.");
      setError(message);
      return null;
    } finally {
      setBooting(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    const latestConversation = conversations.find((conversation) =>
      sameAnalysisContext(conversation.analysisContext, latestAnalysisContext)
    );

    if (latestConversation) {
      setActiveConversationId(latestConversation.id);
      return;
    }

    if (latestAnalysisContext) {
      void createConversation(latestAnalysisContext);
      return;
    }

    if (!conversations.length) {
      void createConversation();
    }
  }, [open, conversations, latestAnalysisContext]);

  const syncConversation = async (conversationId) => {
    if (!conversationId) return;
    try {
      const payload = await getAiChatConversation(conversationId);
      setConversations((current) => upsertConversation(current, payload));
    } catch {
      // Keep local history if the AI server restarted.
    }
  };

  const selectConversation = async (conversationId) => {
    setActiveConversationId(conversationId);
    setError("");
    await syncConversation(conversationId);
  };

  const sendMessage = async (text, retrying = false) => {
    const value = text.trim();
    if (!value || sending || booting) return;

    let conversation = activeConversation;
    if (!conversation) {
      const created = await createConversation();
      if (!created) return;
      conversation = mergeConversation({}, created);
    }

    const optimisticHistory = [
      ...(conversation.history || []),
      {
        role: "user",
        content: value,
        createdAt: new Date().toISOString(),
      },
    ];

    setConversations((current) =>
      upsertConversation(current, {
        ...conversation,
        history: optimisticHistory,
        updatedAt: new Date().toISOString(),
      })
    );
    setInput("");
    setSending(true);
    setError("");

    try {
      const payload = await sendAiChatMessage(conversation.id, value);
      setConversations((current) => upsertConversation(current, payload));
      setActiveConversationId(payload.conversationId);
    } catch (err) {
      const message = extractErrorMessage(err, "AI assistant is unavailable right now.");
      const lostConversation = /conversation not found/i.test(message);

      if (lostConversation && !retrying) {
        const analysisContext = conversation.analysisContext || loadLatestAnalysisContext();
        try {
          const restarted = await startAiChat(analysisContext);
          const resumed = await sendAiChatMessage(restarted.conversationId, value);
          setConversations((current) => upsertConversation(current, resumed));
          setActiveConversationId(resumed.conversationId);
          return;
        } catch (restartError) {
          setError(extractErrorMessage(restartError, message));
        }
      } else {
        setError(message);
      }

      setConversations((current) =>
        upsertConversation(current, {
          ...conversation,
          history: conversation.history || [],
          updatedAt: conversation.updatedAt || new Date().toISOString(),
        })
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[90] sm:bottom-6 sm:right-6">
      {open ? (
        <div className="w-[min(94vw,390px)] overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_20px_55px_rgba(15,23,42,0.16)] dark:border-slate-700 dark:bg-slate-950">
          <div className="border-b border-slate-200 bg-[linear-gradient(135deg,#0f172a,#065f46)] px-4 py-4 text-white dark:border-slate-800">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 overflow-hidden rounded-full border border-white/20 bg-white/10">
                  <img src={aiChatbotAvatar} alt="AI Chatbot" className="h-full w-full object-cover" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Nail AI Follow-up</p>
                  <p className="text-xs text-emerald-100">
                    Context-aware multi-conversation assistant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full bg-white/10 px-3 py-1 text-sm font-medium transition hover:bg-white/20"
              >
                Close
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void createConversation()}
                disabled={booting}
                className="inline-flex items-center justify-center rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-50 disabled:opacity-60"
              >
                {booting ? "Starting..." : "New Chat"}
              </button>
              {activeConversation?.analysisContext?.predictedCondition ? (
                <div className="rounded-full bg-white/10 px-3 py-2 text-[11px] font-medium text-emerald-50">
                  Context: {activeConversation.analysisContext.predictedCondition}
                </div>
              ) : null}
              {latestAnalysisContext?.predictedCondition && !sameAnalysisContext(activeConversation?.analysisContext, latestAnalysisContext) ? (
                <button
                  type="button"
                  onClick={() => void createConversation(latestAnalysisContext)}
                  className="rounded-full bg-white/10 px-3 py-2 text-[11px] font-medium text-white transition hover:bg-white/20"
                >
                  Use latest analysis
                </button>
              ) : null}
            </div>
          </div>

          {conversations.length > 1 ? (
            <div className="border-b border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => void selectConversation(conversation.id)}
                    className={`min-w-[150px] rounded-2xl border px-3 py-2 text-left transition ${
                      activeConversation?.id === conversation.id
                        ? "border-emerald-300 bg-emerald-50 text-slate-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    }`}
                  >
                    <p className="truncate text-xs font-semibold uppercase tracking-[0.18em]">
                      {conversation.title}
                    </p>
                    <p className="mt-1 truncate text-[11px] opacity-80">{conversation.preview}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="max-h-[360px] space-y-3 overflow-y-auto bg-white px-4 py-4 dark:bg-slate-950">
            {activeConversation?.analysisContext?.predictedCondition ? (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-900">
                Supported condition in this chat: <span className="font-semibold">{activeConversation.analysisContext.predictedCondition}</span>
              </div>
            ) : null}

            {activeConversation?.history?.map((message, index) => (
              <div
                key={`${activeConversation.id}-${index}-${message.createdAt || index}`}
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                  message.role === "assistant"
                    ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    : "ml-auto bg-emerald-400 text-slate-950"
                }`}
              >
                <p>{message.content}</p>
                {message.createdAt ? (
                  <p className="mt-2 text-[10px] uppercase tracking-[0.18em] opacity-60">
                    {formatDate(message.createdAt, { withTime: true })}
                  </p>
                ) : null}
              </div>
            ))}

            {!activeConversation && !booting ? (
              <div className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-100">
                Start a new conversation to ask follow-up questions about the AI result.
              </div>
            ) : null}

            {sending ? (
              <div className="max-w-[88%] rounded-2xl bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-100">
                Thinking...
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={`${activeConversation?.id || "default"}-${prompt}`}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  disabled={sending || booting}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {error ? <p className="mb-2 text-xs text-rose-600">{error}</p> : null}

            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage(input);
              }}
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={placeholder}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="submit"
                disabled={sending || booting}
                aria-label="Send message"
                className="flex h-[50px] w-[50px] items-center justify-center rounded-2xl bg-emerald-500 text-white disabled:opacity-60"
              >
                {sending ? (
                  <span className="text-lg leading-none">...</span>
                ) : (
                  <SendIcon className="h-5 w-5 translate-x-[1px]" />
                )}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="ml-auto flex items-center gap-3 rounded-full border-4 border-white bg-white pr-4 shadow-[0_18px_40px_rgba(16,185,129,0.35)] transition hover:scale-[1.03] dark:border-slate-900 dark:bg-slate-950"
      >
        <span className="flex h-16 w-16 overflow-hidden rounded-full">
          <img src={aiChatbotAvatar} alt="AI Chatbot" className="h-full w-full object-cover" />
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm font-semibold text-slate-950 dark:text-white">AI Chat</span>
          <span className="block text-xs text-slate-500 dark:text-slate-300">Follow-up</span>
        </span>
      </button>
    </div>
  );
}

export default ChatbotPopup;
