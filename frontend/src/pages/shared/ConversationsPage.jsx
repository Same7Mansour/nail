import { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import { useAuth } from "@/hooks/useAuth";
import { uploadsBaseUrl } from "@/services/api";
import {
  createConversation,
  getConversationDetails,
  getConversations,
  purchaseConsultation,
  reportConversation,
  reviewConversation,
  updateConversationPayment,
  updateConversationStatus,
} from "@/services/conversationService";
import { getPatients } from "@/services/doctorService";
import { getDoctors } from "@/services/patientService";
import { getSocket } from "@/services/socket";
import { extractErrorMessage, formatDate, resolveProfileImageSrc } from "@/utils/helpers";

const categoryOptions = [
  { label: "Standard consultation", value: "standard" },
  { label: "Emergency", value: "emergency" },
];

const emergencyOptions = [
  { label: "Urgent", value: "urgent" },
  { label: "Critical", value: "critical" },
];

const paymentOptions = [
  { label: "Pending", value: "pending" },
  { label: "Paid", value: "paid" },
  { label: "Refunded", value: "refunded" },
  { label: "Cancelled", value: "cancelled" },
];

const statusOptions = [
  { label: "Open", value: "open" },
  { label: "Closed", value: "closed" },
  { label: "Resolved", value: "resolved" },
];

const reportReviewOptions = [
  { label: "Pending", value: "pending" },
  { label: "Reviewed", value: "reviewed" },
  { label: "Resolved", value: "resolved" },
];

const initialCreateForm = {
  doctorId: "",
  patientId: "",
  subject: "",
  category: "standard",
  emergencyLevel: "urgent",
  initialMessage: "",
};

const iconProps = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  strokeWidth: 1.8,
};

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <path d="M4 20h4l10-10-4-4L4 16v4Z" />
      <path d="m12 6 4 4" />
    </svg>
  );
}

function TicketIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <path d="M4 8a2 2 0 0 1 2-2h12v4a2 2 0 0 0 0 4v4H6a2 2 0 0 1-2-2Z" />
      <path d="M9 6v12" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <rect x="4" y="4" width="6" height="6" rx="1.5" />
      <rect x="14" y="4" width="6" height="6" rx="1.5" />
      <rect x="4" y="14" width="6" height="6" rx="1.5" />
      <rect x="14" y="14" width="6" height="6" rx="1.5" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <path d="M12 4 4 19h16L12 4Z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <path d="M7 5h3l1.2 3.4-1.8 1.8a14 14 0 0 0 4.2 4.2l1.8-1.8L19 14v3a2 2 0 0 1-2.2 2A15.8 15.8 0 0 1 5 7.2 2 2 0 0 1 7 5Z" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <rect x="3" y="6" width="12" height="12" rx="3" />
      <path d="m15 10 6-3v10l-6-3" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <path d="M12 5h.01" />
      <path d="M12 12h.01" />
      <path d="M12 19h.01" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...iconProps}>
      <path d="M4 12 20 4l-4 16-4.5-5.5L4 12Z" />
      <path d="M20 4 11.5 14.5" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" {...iconProps}>
      <path d="m12 3 7 3v5c0 5-2.8 8.4-7 10-4.2-1.6-7-5-7-10V6l7-3Z" />
      <path d="m9.5 12 1.7 1.7L15 10" />
    </svg>
  );
}

function getName(person) {
  return person?.fullName || person?.name || person?.email || "Unknown";
}

function getAvatar(person, role) {
  return resolveProfileImageSrc(uploadsBaseUrl, person?.profileImage, role);
}

function getInitials(value) {
  return String(value || "U")
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getCategoryLabel(category) {
  const labels = {
    standard: "Standard",
    emergency: "Emergency",
    paid_consultation: "Paid consultation",
  };

  return labels[category] || category || "Conversation";
}

function formatTimeOnly(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatShortStamp(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  if (isToday) return formatTimeOnly(value);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatDayDivider(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getRoleTitle(role) {
  if (role === "doctor") return "Patient Messages";
  if (role === "admin") return "Reported Conversations";
  return "Messages";
}

function getRoleSubtitle(role) {
  if (role === "doctor") return "Live medical follow-up, emergency threads, and consultation requests.";
  if (role === "admin") return "Reported and emergency conversations only.";
  return "Talk with your doctor in real time and buy consultations directly.";
}

function ConversationAvatar({ person, role, size = "md", fallback = "U" }) {
  const avatar = getAvatar(person, role);
  const name = getName(person || { name: fallback });
  const sizes = {
    sm: "h-10 w-10 rounded-2xl text-xs",
    md: "h-12 w-12 rounded-[18px] text-sm",
    lg: "h-16 w-16 rounded-[22px] text-base",
    xl: "h-24 w-24 rounded-[28px] text-xl",
  };

  return (
    <div
      className={`flex items-center justify-center overflow-hidden bg-slate-100 font-semibold text-slate-700 dark:bg-slate-800 dark:text-white ${sizes[size]}`}
    >
      {avatar ? (
        <img src={avatar} alt={name} className="h-full w-full object-cover" />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

function MetricPill({ label, value, accent = "" }) {
  return (
    <div className={`conversation-metric ${accent}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ConversationsPage() {
  const { token, user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [createForm, setCreateForm] = useState(initialCreateForm);
  const [showComposerForm, setShowComposerForm] = useState(user?.role !== "admin");
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState({
    doctorId: "",
    subject: "",
    initialMessage: "",
  });
  const [reportReason, setReportReason] = useState("");
  const [composer, setComposer] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [counterparts, setCounterparts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [paymentForm, setPaymentForm] = useState({
    paymentStatus: "pending",
    consultationFee: "",
  });
  const [reviewForm, setReviewForm] = useState({
    reportStatus: "pending",
    adminReviewNotes: "",
  });
  const [statusForm, setStatusForm] = useState({ status: "open" });
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [savingConversation, setSavingConversation] = useState(false);
  const [purchasingConsultation, setPurchasingConsultation] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [updatingMeta, setUpdatingMeta] = useState(false);
  const [typingState, setTypingState] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const socketRef = useRef(null);
  const typingTimerRef = useRef(null);
  const messageEndRef = useRef(null);

  const upsertConversation = (conversation) => {
    if (!conversation?._id) return;

    setConversations((current) => {
      const filtered = current.filter((item) => item._id !== conversation._id);
      return [conversation, ...filtered].sort(
        (first, second) => new Date(second.lastMessageAt || 0) - new Date(first.lastMessageAt || 0)
      );
    });
  };

  const refreshSelectedConversation = async (conversationId) => {
    if (!conversationId) return;

    const response = await getConversationDetails(conversationId);
    setSelectedConversation(response.conversation || null);
    setMessages(response.messages || []);

    const conversation = response.conversation;
    setPaymentForm({
      paymentStatus: conversation?.paymentStatus || "pending",
      consultationFee: conversation?.consultationFee || "",
    });
    setReviewForm({
      reportStatus: conversation?.reportStatus === "none" ? "pending" : conversation?.reportStatus || "pending",
      adminReviewNotes: conversation?.adminReviewNotes || "",
    });
    setStatusForm({ status: conversation?.status === "reported" ? "open" : conversation?.status || "open" });
  };

  const loadConversations = async (preferredConversationId = "") => {
    try {
      const response = await getConversations();
      const nextConversations = response.conversations || [];
      setConversations(nextConversations);

      const nextSelectedId =
        preferredConversationId ||
        (nextConversations.some((item) => item._id === selectedConversationId)
          ? selectedConversationId
          : nextConversations[0]?._id || "");

      setSelectedConversationId(nextSelectedId);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load conversations"));
    } finally {
      setLoading(false);
    }
  };

  const loadCounterparts = async () => {
    if (!["patient", "doctor"].includes(user?.role)) return;

    setOptionsLoading(true);

    try {
      if (user.role === "patient") {
        const response = await getDoctors();
        setCounterparts(response.doctors || []);
      } else {
        const response = await getPatients();
        setCounterparts(response.patients || []);
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load contacts"));
    } finally {
      setOptionsLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setError("");
    setFilter(user?.role === "admin" ? "reported" : "all");
    loadConversations();
    loadCounterparts();
  }, [user?.role]);

  useEffect(() => {
    if (!token) return undefined;

    const socket = getSocket(token);
    socketRef.current = socket;

    const onConversationMessage = ({ conversationId, message }) => {
      if (conversationId !== selectedConversationId || !message?._id) return;

      setMessages((current) => {
        if (current.some((item) => item._id === message._id)) {
          return current;
        }

        return [...current, message];
      });
    };

    const onConversationUpdated = (conversation) => {
      if (!conversation?._id) return;

      upsertConversation(conversation);

      if (!selectedConversationId && user?.role === "admin") {
        setSelectedConversationId(conversation._id);
      }

      if (conversation._id === selectedConversationId) {
        setSelectedConversation(conversation);
      }
    };

    const onTyping = (payload) => {
      if (payload?.conversationId !== selectedConversationId || payload?.userId === String(user?.id || user?._id)) {
        return;
      }

      setTypingState(payload.isTyping ? payload : null);
    };

    socket.on("conversation:message", onConversationMessage);
    socket.on("conversation:updated", onConversationUpdated);
    socket.on("conversation:typing", onTyping);

    return () => {
      socket.off("conversation:message", onConversationMessage);
      socket.off("conversation:updated", onConversationUpdated);
      socket.off("conversation:typing", onTyping);
    };
  }, [selectedConversationId, token, user?.id, user?._id, user?.role]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !selectedConversationId) return undefined;

    socket.emit("conversation:join", { conversationId: selectedConversationId });

    return () => {
      socket.emit("conversation:leave", { conversationId: selectedConversationId });
      setTypingState(null);
    };
  }, [selectedConversationId]);

  useEffect(() => {
    const loadConversation = async () => {
      if (!selectedConversationId) {
        setSelectedConversation(null);
        setMessages([]);
        return;
      }

      setDetailsLoading(true);

      try {
        await refreshSelectedConversation(selectedConversationId);
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to load the selected conversation"));
      } finally {
        setDetailsLoading(false);
      }
    };

    loadConversation();
  }, [selectedConversationId]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, typingState, selectedConversationId]);

  const filteredConversations = useMemo(() => {
    return conversations.filter((conversation) => {
      if (filter === "reported" && !(conversation.reportStatus === "pending" || conversation.reportStatus === "reviewed")) {
        return false;
      }

      if (filter === "emergency" && conversation.category !== "emergency") {
        return false;
      }

      if (filter === "paid" && conversation.category !== "paid_consultation") {
        return false;
      }

      if (filter === "all") {
        // pass
      }

      const previewName =
        user?.role === "patient"
          ? getName(conversation.doctor)
          : user?.role === "doctor"
            ? getName(conversation.patient)
            : `${getName(conversation.patient)} ${getName(conversation.doctor)}`;

      const haystack = [
        conversation.subject,
        conversation.lastMessagePreview,
        previewName,
        conversation.doctor?.specialization,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(searchTerm.trim().toLowerCase());
    });
  }, [conversations, filter, searchTerm, user?.role]);

  const stats = useMemo(() => {
    return {
      total: conversations.length,
      emergency: conversations.filter((item) => item.category === "emergency").length,
      reported: conversations.filter((item) => item.reportStatus === "pending" || item.reportStatus === "reviewed").length,
      paid: conversations.filter((item) => item.category === "paid_consultation").length,
    };
  }, [conversations]);

  const activeConversation = selectedConversation;
  const adminCanReply =
    user?.role !== "admin" ||
    activeConversation?.reportStatus !== "none" ||
    activeConversation?.category === "emergency";

  const counterpart = useMemo(() => {
    if (!activeConversation) return null;
    if (user?.role === "patient") return activeConversation.doctor;
    if (user?.role === "doctor") return activeConversation.patient;
    return null;
  }, [activeConversation, user?.role]);

  const enrichedCounterpart = useMemo(() => {
    if (!counterpart) return null;
    const match = counterparts.find((item) => item._id === counterpart._id);
    return match ? { ...counterpart, ...match } : counterpart;
  }, [counterpart, counterparts]);

  const activePatient = activeConversation?.patient || null;
  const activeDoctor = activeConversation?.doctor || null;

  const paidDoctors = useMemo(
    () =>
      counterparts.filter(
        (doctor) => doctor.offersPaidConsultations && Number(doctor.consultationFee || 0) > 0
      ),
    [counterparts]
  );

  const selectedPaidDoctor = useMemo(
    () => paidDoctors.find((doctor) => doctor._id === purchaseForm.doctorId),
    [paidDoctors, purchaseForm.doctorId]
  );

  const messageTimeline = useMemo(() => {
    const items = [];
    let currentDivider = "";

    messages.forEach((message) => {
      const divider = formatDayDivider(message.createdAt);
      if (divider !== currentDivider) {
        currentDivider = divider;
        items.push({
          type: "divider",
          id: `divider-${message._id}`,
          label: divider,
        });
      }

      items.push({
        type: "message",
        id: message._id,
        message,
      });
    });

    return items;
  }, [messages]);

  const onCreateChange = (event) => {
    const { name, value } = event.target;
    setCreateForm((current) => ({ ...current, [name]: value }));
  };

  const onPurchaseChange = (event) => {
    const { name, value } = event.target;
    setPurchaseForm((current) => ({ ...current, [name]: value }));
  };

  const onCreateSubmit = async (event) => {
    event.preventDefault();
    setSavingConversation(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        subject: createForm.subject,
        category: createForm.category,
        initialMessage: createForm.initialMessage,
        emergencyLevel: createForm.category === "emergency" ? createForm.emergencyLevel : undefined,
        doctorId: user?.role === "patient" ? createForm.doctorId : undefined,
        patientId: user?.role === "doctor" ? createForm.patientId : undefined,
      };

      const response = await createConversation(payload);
      setSuccess(response.message || "Conversation created successfully");
      setCreateForm(initialCreateForm);
      await loadConversations(response.conversation?._id);
      setShowComposerForm(false);
      await refreshSelectedConversation(response.conversation?._id);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to create conversation"));
    } finally {
      setSavingConversation(false);
    }
  };

  const onPurchaseSubmit = async (event) => {
    event.preventDefault();
    setPurchasingConsultation(true);
    setError("");
    setSuccess("");

    try {
      const response = await purchaseConsultation(purchaseForm);
      setSuccess(response.message || "Consultation purchased successfully");
      setPurchaseForm({ doctorId: "", subject: "", initialMessage: "" });
      await loadConversations(response.conversation?._id);
      await refreshSelectedConversation(response.conversation?._id);
      setSelectedConversationId(response.conversation?._id || "");
      setShowPurchaseForm(false);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to purchase this consultation"));
    } finally {
      setPurchasingConsultation(false);
    }
  };

  const onSendMessage = async (event) => {
    event.preventDefault();
    if (!selectedConversationId || !composer.trim()) return;

    setSendingMessage(true);
    setError("");
    setSuccess("");

    try {
      const socket = socketRef.current;
      if (!socket) {
        throw new Error("Realtime chat is not connected yet");
      }

      const response = await new Promise((resolve, reject) => {
        socket.emit(
          "conversation:send",
          { conversationId: selectedConversationId, content: composer },
          (ack) => {
            if (ack?.ok) {
              resolve(ack);
              return;
            }

            reject(new Error(ack?.message || "Unable to send message"));
          }
        );
      });

      setComposer("");
      setTypingState(null);
      socket.emit("conversation:typing", {
        conversationId: selectedConversationId,
        isTyping: false,
      });
      setSuccess(response.message || "Message sent");
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to send the message"));
    } finally {
      setSendingMessage(false);
    }
  };

  const onReportConversation = async (event) => {
    event.preventDefault();
    if (!selectedConversationId) return;

    setUpdatingMeta(true);
    setError("");
    setSuccess("");

    try {
      const response = await reportConversation(selectedConversationId, { reason: reportReason });
      setReportReason("");
      setSuccess(response.message || "Conversation reported");
      await loadConversations(selectedConversationId);
      await refreshSelectedConversation(selectedConversationId);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to report this conversation"));
    } finally {
      setUpdatingMeta(false);
    }
  };

  const onUpdatePayment = async (event) => {
    event.preventDefault();
    if (!selectedConversationId) return;

    setUpdatingMeta(true);
    setError("");
    setSuccess("");

    try {
      const response = await updateConversationPayment(selectedConversationId, {
        paymentStatus: paymentForm.paymentStatus,
        consultationFee: Number(paymentForm.consultationFee),
      });
      setSuccess(response.message || "Payment details updated");
      await loadConversations(selectedConversationId);
      await refreshSelectedConversation(selectedConversationId);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to update payment details"));
    } finally {
      setUpdatingMeta(false);
    }
  };

  const onUpdateStatus = async (event) => {
    event.preventDefault();
    if (!selectedConversationId) return;

    setUpdatingMeta(true);
    setError("");
    setSuccess("");

    try {
      const response = await updateConversationStatus(selectedConversationId, {
        status: statusForm.status,
        note: statusNote,
      });
      setStatusNote("");
      setSuccess(response.message || "Conversation status updated");
      await loadConversations(selectedConversationId);
      await refreshSelectedConversation(selectedConversationId);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to update the conversation status"));
    } finally {
      setUpdatingMeta(false);
    }
  };

  const onReviewConversation = async (event) => {
    event.preventDefault();
    if (!selectedConversationId) return;

    setUpdatingMeta(true);
    setError("");
    setSuccess("");

    try {
      const response = await reviewConversation(selectedConversationId, reviewForm);
      setSuccess(response.message || "Admin review updated");
      await loadConversations(selectedConversationId);
      await refreshSelectedConversation(selectedConversationId);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to review the report"));
    } finally {
      setUpdatingMeta(false);
    }
  };

  if (loading) {
    return <Loader label="Loading conversations..." />;
  }

  return (
    <div className="space-y-5">
      {error ? (
        <div className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-[24px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      ) : null}

      <section className="conversation-app">
        <aside className="conversation-rail">
          <button
            type="button"
            className={`conversation-rail-button ${showComposerForm ? "conversation-rail-button-active" : ""}`}
            onClick={() => {
              setShowComposerForm((current) => !current);
              setShowPurchaseForm(false);
            }}
            title="New conversation"
          >
            <PlusIcon />
          </button>

          {user?.role === "patient" ? (
            <button
              type="button"
              className={`conversation-rail-button ${showPurchaseForm ? "conversation-rail-button-active" : ""}`}
              onClick={() => {
                setShowPurchaseForm((current) => !current);
                setShowComposerForm(false);
              }}
              title="Buy consultation"
            >
              <TicketIcon />
            </button>
          ) : null}

          <button
            type="button"
            className={`conversation-rail-button ${filter === "all" ? "conversation-rail-button-active" : ""}`}
            onClick={() => setFilter("all")}
            title="All conversations"
          >
            <GridIcon />
          </button>

          <button
            type="button"
            className={`conversation-rail-button ${filter === "reported" ? "conversation-rail-button-active" : ""}`}
            onClick={() => setFilter("reported")}
            title="Reported conversations"
          >
            <AlertIcon />
          </button>

          <div className="conversation-rail-spacer" />

          <div className="conversation-rail-profile">
            <ConversationAvatar person={user} role={user?.role} size="sm" />
          </div>
        </aside>

        <section className="conversation-sidebar">
          <div className="conversation-sidebar-header">
            <div>
              <h1 className="text-[2rem] font-semibold tracking-tight text-slate-950 dark:text-white">
                {getRoleTitle(user?.role)}
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                {getRoleSubtitle(user?.role)}
              </p>
            </div>
            <button
              type="button"
              className="conversation-icon-circle conversation-icon-circle-accent"
              onClick={() => setShowComposerForm((current) => !current)}
              title="Compose"
            >
              <PencilIcon />
            </button>
          </div>

          <div className="conversation-search">
            <SearchIcon />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={user?.role === "doctor" ? "Search patients..." : "Search conversations..."}
            />
          </div>

          <div className="conversation-sidebar-metrics">
            <MetricPill label="All" value={stats.total} />
            <MetricPill label="Reported" value={stats.reported} accent="conversation-metric-warm" />
            <MetricPill label="Emergency" value={stats.emergency} accent="conversation-metric-danger" />
            <MetricPill label="Paid" value={stats.paid} accent="conversation-metric-cool" />
          </div>

          {showComposerForm && ["patient", "doctor"].includes(user?.role) ? (
            <div className="conversation-mini-panel">
              <h2>Start a new chat</h2>
              <form className="space-y-3" onSubmit={onCreateSubmit}>
                <Input
                  label={user?.role === "patient" ? "Doctor" : "Patient"}
                  name={user?.role === "patient" ? "doctorId" : "patientId"}
                  as="select"
                  value={user?.role === "patient" ? createForm.doctorId : createForm.patientId}
                  onChange={onCreateChange}
                  options={[
                    { label: optionsLoading ? "Loading..." : "Choose one", value: "" },
                    ...(user?.role === "patient"
                      ? counterparts.map((doctor) => ({
                          label: `${doctor.name}${doctor.specialization ? ` - ${doctor.specialization}` : ""}`,
                          value: doctor._id,
                        }))
                      : counterparts.map((patient) => ({
                          label: `${getName(patient)}${patient.email ? ` - ${patient.email}` : ""}`,
                          value: patient._id,
                        }))),
                  ]}
                  required
                />
                <Input
                  label="Type"
                  name="category"
                  as="select"
                  value={createForm.category}
                  onChange={onCreateChange}
                  options={categoryOptions}
                />
                {createForm.category === "emergency" ? (
                  <Input
                    label="Emergency level"
                    name="emergencyLevel"
                    as="select"
                    value={createForm.emergencyLevel}
                    onChange={onCreateChange}
                    options={emergencyOptions}
                  />
                ) : null}
                <Input
                  label="Subject"
                  name="subject"
                  value={createForm.subject}
                  onChange={onCreateChange}
                  placeholder="Follow-up on nail issue"
                  required
                />
                <Input
                  label="First message"
                  name="initialMessage"
                  as="textarea"
                  rows="4"
                  value={createForm.initialMessage}
                  onChange={onCreateChange}
                  placeholder="Write the medical concern clearly..."
                  required
                />
                <Button type="submit" loading={savingConversation} className="w-full">
                  Open conversation
                </Button>
              </form>
            </div>
          ) : null}

          {showPurchaseForm && user?.role === "patient" ? (
            <div className="conversation-mini-panel conversation-mini-panel-soft">
              <h2>Buy a consultation</h2>
              <form className="space-y-3" onSubmit={onPurchaseSubmit}>
                <Input
                  label="Doctor"
                  name="doctorId"
                  as="select"
                  value={purchaseForm.doctorId}
                  onChange={onPurchaseChange}
                  options={[
                    { label: paidDoctors.length ? "Choose a doctor" : "No paid doctors yet", value: "" },
                    ...paidDoctors.map((doctor) => ({
                      label: `${doctor.name} - $${doctor.consultationFee}${doctor.specialization ? ` - ${doctor.specialization}` : ""}`,
                      value: doctor._id,
                    })),
                  ]}
                  required
                />
                <div className="rounded-[22px] bg-white px-4 py-3 dark:bg-slate-950">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
                    Consultation price
                  </p>
                  <p className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">
                    ${selectedPaidDoctor?.consultationFee || 0}
                  </p>
                </div>
                <Input
                  label="Subject"
                  name="subject"
                  value={purchaseForm.subject}
                  onChange={onPurchaseChange}
                  placeholder="Need a professional consultation"
                  required
                />
                <Input
                  label="Message"
                  name="initialMessage"
                  as="textarea"
                  rows="4"
                  value={purchaseForm.initialMessage}
                  onChange={onPurchaseChange}
                  placeholder="Describe symptoms and what you need help with..."
                  required
                />
                <Button type="submit" loading={purchasingConsultation} disabled={!selectedPaidDoctor} className="w-full">
                  Buy and start chat
                </Button>
              </form>
            </div>
          ) : null}

          <div className="conversation-list">
            {filteredConversations.map((conversation) => {
              const listPerson =
                user?.role === "patient"
                  ? conversation.doctor
                  : user?.role === "doctor"
                    ? conversation.patient
                    : conversation.patient;

              const listPersonRole =
                user?.role === "patient"
                  ? "doctor"
                  : "patient";

              const title =
                user?.role === "admin"
                  ? getName(conversation.patient)
                  : getName(listPerson);

              const subtitle =
                user?.role === "admin"
                  ? `with Dr. ${getName(conversation.doctor)}`
                  : conversation.subject;

              return (
                <button
                  key={conversation._id}
                  type="button"
                  onClick={() => setSelectedConversationId(conversation._id)}
                  className={`conversation-list-card ${
                    selectedConversationId === conversation._id ? "conversation-list-card-active" : ""
                  }`}
                >
                  <ConversationAvatar
                    person={listPerson || { name: "Admin" }}
                    role={listPersonRole}
                    size="md"
                    fallback="AD"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[1.1rem] font-medium text-slate-950 dark:text-white">
                          {title}
                        </p>
                        <p className="truncate text-sm text-slate-500 dark:text-slate-300">
                          {subtitle}
                        </p>
                      </div>
                      <span className="conversation-list-time">
                        {formatShortStamp(conversation.lastMessageAt)}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-[15px] text-slate-600 dark:text-slate-300">
                      {conversation.lastMessagePreview || "No messages yet."}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="conversation-chip">{getCategoryLabel(conversation.category)}</span>
                      {conversation.category === "emergency" ? (
                        <span className="conversation-chip conversation-chip-danger">
                          {conversation.emergencyLevel}
                        </span>
                      ) : null}
                      {conversation.reportStatus !== "none" ? (
                        <span className="conversation-status-dot bg-amber-500" />
                      ) : null}
                      {conversation.paymentStatus === "paid" ? (
                        <span className="conversation-status-dot bg-emerald-500" />
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}

            {!filteredConversations.length ? (
              <EmptyState
                title="No matching conversations"
                description="Try another search term or change the selected filter."
              />
            ) : null}
          </div>
        </section>

        <section className="conversation-stage">
          {!selectedConversationId ? (
            <div className="conversation-empty-shell">
              <EmptyState
                title="Choose a conversation"
                description="Select a chat from the left side to see the live thread and profile summary."
              />
            </div>
          ) : null}

          {selectedConversationId ? (
            <>
              <header className="conversation-stage-header">
                {detailsLoading ? (
                  <Loader label="Loading conversation..." />
                ) : (
                  <>
                    <div className="flex items-center gap-4">
                      {user?.role === "admin" ? (
                        <>
                          <ConversationAvatar person={activePatient} role="patient" size="lg" />
                          <div>
                            <p className="text-[1.55rem] font-semibold text-slate-950 dark:text-white">
                              {getName(activePatient)}
                            </p>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                              Online - with Dr. {getName(activeDoctor)}
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <ConversationAvatar
                            person={enrichedCounterpart}
                            role={user?.role === "doctor" ? "patient" : "doctor"}
                            size="lg"
                          />
                          <div>
                            <p className="text-[1.55rem] font-semibold text-slate-950 dark:text-white">
                              {getName(enrichedCounterpart)}
                            </p>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                              Online - {activeConversation?.subject}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <button type="button" className="conversation-icon-circle" title="Video">
                        <VideoIcon />
                      </button>
                      <button type="button" className="conversation-icon-circle" title="Call">
                        <PhoneIcon />
                      </button>
                      <button type="button" className="conversation-icon-circle" title="More">
                        <MoreIcon />
                      </button>
                    </div>
                  </>
                )}
              </header>

              <div className="conversation-thread-shell">
                <div className="conversation-encrypted">
                  <ShieldIcon />
                  <span>Messages are private and secured inside the portal</span>
                </div>

                <div className="conversation-thread-modern">
                  {messageTimeline.map((entry) => {
                    if (entry.type === "divider") {
                      return (
                        <div key={entry.id} className="conversation-day-divider">
                          <span>{entry.label}</span>
                        </div>
                      );
                    }

                    const { message } = entry;
                    const isMine =
                      message.senderRole === user?.role &&
                      String(message.senderId) === String(user?.id || user?._id);

                    return (
                      <div
                        key={entry.id}
                        className={`conversation-row ${isMine ? "conversation-row-own" : ""}`}
                      >
                        {!isMine ? (
                          <div className="conversation-thread-avatar">
                            <ConversationAvatar
                              person={
                                message.senderRole === "doctor"
                                  ? activeDoctor
                                  : message.senderRole === "patient"
                                    ? activePatient
                                    : { name: "Admin" }
                              }
                              role={message.senderRole}
                              size="sm"
                              fallback={message.senderRole === "admin" ? "AD" : message.senderName}
                            />
                          </div>
                        ) : null}
                        <div className={`conversation-bubble-modern ${isMine ? "conversation-bubble-modern-own" : ""}`}>
                          <p className="text-[15px] leading-8 text-slate-800 dark:text-slate-100">
                            {message.content}
                          </p>
                          <div className="mt-3 flex items-center justify-between gap-3">
                            <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400 dark:text-slate-400">
                              {message.kind === "message" ? message.senderName : message.kind}
                            </span>
                            <span className="text-xs text-slate-400 dark:text-slate-400">
                              {formatTimeOnly(message.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {typingState ? (
                    <div className="conversation-row">
                      <div className="conversation-thread-avatar">
                        <ConversationAvatar
                          person={enrichedCounterpart || activePatient}
                          role={user?.role === "doctor" ? "patient" : user?.role === "patient" ? "doctor" : "patient"}
                          size="sm"
                        />
                      </div>
                      <div className="conversation-bubble-modern">
                        <p className="text-sm text-slate-500 dark:text-slate-300">
                          {typingState.name} is typing...
                        </p>
                      </div>
                    </div>
                  ) : null}
                  <div ref={messageEndRef} />
                </div>
              </div>

              {adminCanReply ? (
                <form className="conversation-composer" onSubmit={onSendMessage}>
                  <button type="button" className="conversation-composer-icon" title="New message">
                    <PlusIcon />
                  </button>
                  <textarea
                    value={composer}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setComposer(nextValue);

                      const socket = socketRef.current;
                      if (!socket || !selectedConversationId) return;

                      socket.emit("conversation:typing", {
                        conversationId: selectedConversationId,
                        isTyping: Boolean(nextValue.trim()),
                      });

                      if (typingTimerRef.current) {
                        window.clearTimeout(typingTimerRef.current);
                      }

                      typingTimerRef.current = window.setTimeout(() => {
                        socket.emit("conversation:typing", {
                          conversationId: selectedConversationId,
                          isTyping: false,
                        });
                      }, 1200);
                    }}
                    rows={1}
                    placeholder={
                      user?.role === "doctor"
                        ? "Type a diagnosis note or follow-up reply..."
                        : user?.role === "admin"
                          ? "Write an admin note..."
                          : "Type a message to your doctor..."
                    }
                  />
                  <button
                    type="submit"
                    className="conversation-send-button"
                    disabled={sendingMessage || !composer.trim()}
                    title="Send"
                  >
                    <SendIcon />
                  </button>
                </form>
              ) : (
                <div className="rounded-[24px] border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  Admin replies are limited to reported or emergency conversations.
                </div>
              )}
            </>
          ) : null}
        </section>

        <aside className="conversation-details">
          {selectedConversationId && activeConversation ? (
            <>
              <div className="conversation-profile-card">
                {user?.role === "admin" ? (
                  <>
                    <div className="flex items-center gap-3">
                      <ConversationAvatar person={activePatient} role="patient" size="xl" />
                      <div>
                        <h2>{getName(activePatient)}</h2>
                        <p>{activePatient?.email || "Patient case"}</p>
                      </div>
                    </div>
                    <div className="conversation-detail-pills">
                      <span className="conversation-detail-pill">Patient</span>
                      <span className="conversation-detail-pill conversation-detail-pill-soft">
                        Doctor: {getName(activeDoctor)}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <ConversationAvatar
                        person={enrichedCounterpart}
                        role={user?.role === "doctor" ? "patient" : "doctor"}
                        size="xl"
                      />
                      <div>
                        <h2>{getName(enrichedCounterpart)}</h2>
                        <p>
                          {user?.role === "doctor"
                            ? `${enrichedCounterpart?.gender || "Patient"}${enrichedCounterpart?.age ? `, ${enrichedCounterpart.age} years old` : ""}`
                            : enrichedCounterpart?.specialization || enrichedCounterpart?.email || "Medical contact"}
                        </p>
                      </div>
                    </div>
                    <div className="conversation-detail-pills">
                      <span className="conversation-detail-pill">
                        {user?.role === "doctor" ? "Profile" : "Doctor"}
                      </span>
                      <span className="conversation-detail-pill conversation-detail-pill-soft">
                        {activeConversation.subject}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="conversation-info-card">
                <h3>Conversation snapshot</h3>
                <div className="grid gap-3">
                  <div className="conversation-info-row">
                    <span>Category</span>
                    <strong>{getCategoryLabel(activeConversation.category)}</strong>
                  </div>
                  <div className="conversation-info-row">
                    <span>Status</span>
                    <StatusBadge status={activeConversation.status} />
                  </div>
                  <div className="conversation-info-row">
                    <span>Payment</span>
                    <StatusBadge status={activeConversation.paymentStatus} />
                  </div>
                  <div className="conversation-info-row">
                    <span>Last active</span>
                    <strong>{formatDate(activeConversation.lastMessageAt, { withTime: true })}</strong>
                  </div>
                  {activeConversation.category === "emergency" ? (
                    <div className="conversation-info-row">
                      <span>Emergency</span>
                      <strong>{activeConversation.emergencyLevel}</strong>
                    </div>
                  ) : null}
                  {activeConversation.category === "paid_consultation" ? (
                    <div className="conversation-info-row">
                      <span>Consultation fee</span>
                      <strong>${activeConversation.consultationFee || 0}</strong>
                    </div>
                  ) : null}
                  {activeConversation.reportReason ? (
                    <div className="conversation-note-box conversation-note-box-warm">
                      {activeConversation.reportReason}
                    </div>
                  ) : null}
                  {activeConversation.adminReviewNotes ? (
                    <div className="conversation-note-box conversation-note-box-cool">
                      {activeConversation.adminReviewNotes}
                    </div>
                  ) : null}
                </div>
              </div>

              {selectedConversationId && ["patient", "doctor"].includes(user?.role) ? (
                <div className="conversation-info-card">
                  <h3>Report this conversation</h3>
                  <form className="space-y-3" onSubmit={onReportConversation}>
                    <Input
                      label="Reason"
                      as="textarea"
                      rows="4"
                      value={reportReason}
                      onChange={(event) => setReportReason(event.target.value)}
                      placeholder="Explain why admin review is needed..."
                    />
                    <Button type="submit" variant="secondary" loading={updatingMeta} className="w-full">
                      Send to admin
                    </Button>
                  </form>
                </div>
              ) : null}

              {selectedConversationId && activeConversation.category === "paid_consultation" && ["doctor", "admin"].includes(user?.role) ? (
                <div className="conversation-info-card">
                  <h3>Payment controls</h3>
                  <form className="space-y-3" onSubmit={onUpdatePayment}>
                    <Input
                      label="Payment status"
                      as="select"
                      value={paymentForm.paymentStatus}
                      onChange={(event) => setPaymentForm((current) => ({ ...current, paymentStatus: event.target.value }))}
                      options={paymentOptions}
                    />
                    <Input
                      label="Consultation fee"
                      type="number"
                      min="0"
                      value={paymentForm.consultationFee}
                      onChange={(event) => setPaymentForm((current) => ({ ...current, consultationFee: event.target.value }))}
                    />
                    <Button type="submit" loading={updatingMeta} className="w-full">
                      Update payment
                    </Button>
                  </form>
                </div>
              ) : null}

              {selectedConversationId && ["doctor", "admin"].includes(user?.role) ? (
                <div className="conversation-info-card">
                  <h3>Thread status</h3>
                  <form className="space-y-3" onSubmit={onUpdateStatus}>
                    <Input
                      label="Status"
                      as="select"
                      value={statusForm.status}
                      onChange={(event) => setStatusForm({ status: event.target.value })}
                      options={statusOptions}
                    />
                    <Input
                      label="Internal note"
                      value={statusNote}
                      onChange={(event) => setStatusNote(event.target.value)}
                      placeholder="Optional status note"
                    />
                    <Button type="submit" variant="secondary" loading={updatingMeta} className="w-full">
                      Save status
                    </Button>
                  </form>
                </div>
              ) : null}

              {selectedConversationId && user?.role === "admin" && (activeConversation.reportStatus !== "none" || activeConversation.category === "emergency") ? (
                <div className="conversation-info-card">
                  <h3>Admin review</h3>
                  <form className="space-y-3" onSubmit={onReviewConversation}>
                    <Input
                      label="Review status"
                      as="select"
                      value={reviewForm.reportStatus}
                      onChange={(event) => setReviewForm((current) => ({ ...current, reportStatus: event.target.value }))}
                      options={reportReviewOptions}
                    />
                    <Input
                      label="Admin notes"
                      as="textarea"
                      rows="4"
                      value={reviewForm.adminReviewNotes}
                      onChange={(event) => setReviewForm((current) => ({ ...current, adminReviewNotes: event.target.value }))}
                      placeholder="Describe the moderation or medical safety action..."
                    />
                    <Button type="submit" loading={updatingMeta} className="w-full">
                      Save admin review
                    </Button>
                  </form>
                </div>
              ) : null}
            </>
          ) : (
            <div className="conversation-empty-shell">
              <EmptyState
                title="Profile panel"
                description="When you pick a conversation, the patient or doctor summary will appear here."
              />
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}

export default ConversationsPage;
