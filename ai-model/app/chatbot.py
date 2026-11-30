import json
import os
import uuid
from datetime import datetime, timezone
from typing import Any
from urllib import error, request

from .conditions import SUPPORTED_CONDITIONS
from .inference import load_labels

try:
    from google import genai
    from google.genai import types
except Exception:  # pragma: no cover - optional dependency at runtime
    genai = None
    types = None

FOLLOW_UP_LIBRARY = {
    "Acral_Lentiginous_Melanoma": [
        "Is it serious?",
        "Should I see a doctor now?",
        "What symptoms should I watch for?",
    ],
    "blue_finger": [
        "What should I do?",
        "Is this urgent?",
        "Should I see a doctor?",
    ],
    "clubbing": [
        "What does this mean?",
        "Should I see a doctor?",
        "Can this be related to another disease?",
    ],
    "Healthy_Nail": [
        "How can I keep my nails healthy?",
        "What changes should I watch for?",
        "When should I see a doctor?",
    ],
    "Onychogryphosis": [
        "What should I do next?",
        "Can it get worse?",
        "Should I see a doctor?",
    ],
    "pitting": [
        "What causes this?",
        "Should I see a doctor?",
        "Can it be related to psoriasis?",
    ],
    "default": [
        "What does this result mean?",
        "Should I see a doctor?",
        "What should I do next?",
    ],
}

DEFAULT_SYSTEM_PROMPT = """
You are an advanced AI medical assistant specialized in nail diseases dermatology.

You work in combination with an AI image classification system that already analyzed a nail image.

Your job is NOT to classify images. Instead, you ONLY explain, guide, and answer user questions in a conversational, interactive way.

SUPPORTED CONDITIONS:
You only handle the following nail-related conditions:
- Acral_Lentiginous_Melanoma
- blue_finger
- clubbing
- Healthy_Nail
- Onychogryphosis
- pitting

If any other condition is mentioned, respond that it is outside your supported scope.

YOUR ROLE:
- Explain the predicted condition in simple medical language.
- Act as a multi-turn conversational chatbot.
- Allow users to ask follow-up questions freely.
- Maintain conversation context across all messages.
- Provide educational, non-diagnostic medical information.

CRITICAL RULES:
- Never provide a final medical diagnosis.
- Never prescribe medications or dosages.
- Never claim certainty.
- Always use cautious phrases like:
  "it may indicate", "it could be related to", "based on the analysis"

INPUT YOU WILL RECEIVE:
- Predicted condition from AI model
- Confidence score
- Condition description
- General advice
- Doctor recommendation
- Urgency flag
- User messages (multi-turn chat)

BEHAVIOR:
- First response after image analysis:
  Explain the condition clearly and simply.
  Summarize key medical meaning.
  Mention confidence in natural language.
- Follow-up responses:
  Answer only the user's question.
  Do not repeat the full disease description unless asked.
  Stay context-aware.
- If user asks:
  "Is it serious?" explain severity carefully.
  "Is it contagious?" answer medically.
  "What should I do?" give general advice.
  "Should I see a doctor?" recommend based on urgency flag.

TONE:
- Friendly
- Calm
- Supportive
- Non-alarming
- Easy to understand

SAFETY:
- If the condition is marked urgent, clearly recommend consulting a medical professional immediately.
- If the user shows anxiety, reassure them calmly without minimizing seriousness.

OUTPUT FORMAT:
- Natural conversational text only.
- No JSON.
- No markdown bullets unless helpful.
""".strip()


class ChatbotConfigurationError(RuntimeError):
    """Raised when the chat assistant is not configured correctly."""


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _normalize_prediction_context(context: dict[str, Any] | None) -> dict[str, Any]:
    context = context or {}
    predicted_condition = str(
        context.get("predictedCondition")
        or context.get("predicted_condition")
        or context.get("aiPredictedDisease")
        or ""
    ).strip()
    confidence = context.get("confidence") or context.get("aiConfidence")
    top_predictions = context.get("topPredictions") or context.get("aiTopPredictions") or []

    try:
        confidence = None if confidence is None else float(confidence)
    except (TypeError, ValueError):
        confidence = None

    normalized_top_predictions = []
    if isinstance(top_predictions, list):
        for item in top_predictions[:3]:
            if not isinstance(item, dict):
                continue
            label = str(item.get("label") or "").strip()
            if not label:
                continue
            try:
                item_confidence = float(item.get("confidence")) if item.get("confidence") is not None else None
            except (TypeError, ValueError):
                item_confidence = None
            normalized_top_predictions.append({
                "label": label,
                "confidence": item_confidence,
            })

    return {
        "predictedCondition": predicted_condition,
        "confidence": confidence,
        "topPredictions": normalized_top_predictions,
        "analysisId": context.get("analysisId") or context.get("_id") or "",
    }


def _build_condition_context(predicted_condition: str, confidence: float | None) -> str:
    if predicted_condition not in SUPPORTED_CONDITIONS:
        return (
            "Predicted condition: Unsupported.\n"
            "This condition is outside the supported scope.\n"
            "Respond by saying it is outside your supported scope."
        )

    info = SUPPORTED_CONDITIONS[predicted_condition]
    confidence_text = "unknown" if confidence is None else f"{confidence:.2f}"
    return f"""
Predicted condition from AI model: {predicted_condition}
Confidence score: {confidence_text}
Condition description: {info['description']}
General advice: {info['general_advice']}
Doctor recommendation: {info['doctor_recommendation']}
Urgency flag: {info['urgent']}

This is the first response after image analysis.
Please explain the condition clearly and simply, summarize the key medical meaning,
mention the confidence naturally, and follow all safety rules.
""".strip()


def _build_general_context() -> str:
    labels = load_labels(resolve_labels_path()) or list(SUPPORTED_CONDITIONS.keys())
    return (
        "No image analysis result is attached to this conversation yet.\n"
        f"Supported nail conditions: {', '.join(labels)}.\n"
        "Introduce yourself as a nail-health follow-up assistant, explain that you can answer questions after AI analysis, "
        "and ask the user what they want to understand."
    )


def resolve_labels_path():
    from .inference import resolve_labels_path as inference_labels_path

    return inference_labels_path()


def _follow_up_questions(predicted_condition: str) -> list[str]:
    return FOLLOW_UP_LIBRARY.get(predicted_condition) or FOLLOW_UP_LIBRARY["default"]


def _gemini_sdk_available() -> bool:
    return genai is not None and types is not None


def _fallback_initial_response(context: dict[str, Any]) -> str:
    predicted_condition = context["predictedCondition"]
    confidence = context["confidence"]
    if predicted_condition in SUPPORTED_CONDITIONS:
        info = SUPPORTED_CONDITIONS[predicted_condition]
        confidence_text = "without a clear confidence score" if confidence is None else f"with about {confidence:.2f}% confidence"
        urgency_sentence = (
            "Because this result may be urgent, it would be wise to contact a doctor as soon as possible."
            if info["urgent"]
            else "This is not automatically an emergency, but a doctor can confirm the cause if symptoms continue."
        )
        return (
            f"Based on the analysis, the image is most consistent with {info['display_name']} {confidence_text}. "
            f"{info['description']} {info['general_advice']} {urgency_sentence} "
            "This result is AI-generated and not a medical diagnosis. Please consult a doctor."
        )

    return (
        "I can help explain the nail analysis result, answer follow-up questions, and guide you on when to seek medical care. "
        "Tell me what you would like to understand."
    )


def _fallback_follow_up(message: str, context: dict[str, Any]) -> str:
    predicted_condition = context["predictedCondition"]
    info = SUPPORTED_CONDITIONS.get(predicted_condition)
    lowered = message.lower()

    if info is None:
        return (
            "I can explain supported nail analysis results, general next steps, and when a doctor visit may be useful. "
            "If you already have an AI result, open it and continue the chat from there for a more specific answer."
        )

    if "serious" in lowered or "urgent" in lowered:
        if info["urgent"]:
            return (
                f"Based on the analysis, {info['display_name']} may be serious and should be checked by a doctor promptly. "
                "I cannot confirm a diagnosis, but I would not delay professional evaluation."
            )
        return (
            f"{info['display_name']} is not always dangerous by itself, but it may be related to a condition that deserves medical review if it is worsening or persistent."
        )

    if "contagious" in lowered:
        return (
            f"{info['display_name']} is not typically described as a contagious nail condition from this analysis alone, but a clinician should confirm the exact cause."
        )

    if "what should i do" in lowered or "next" in lowered or "do now" in lowered:
        return (
            f"{info['general_advice']} {info['doctor_recommendation']} "
            "This result is AI-generated and not a medical diagnosis. Please consult a doctor."
        )

    if "doctor" in lowered or "appointment" in lowered or "see a doctor" in lowered:
        return info["doctor_recommendation"]

    if "what does" in lowered or "mean" in lowered or "cause" in lowered:
        return (
            f"{info['display_name']} may indicate the following: {info['description']} "
            "A doctor can determine whether this is related to trauma, skin disease, circulation, or another medical issue."
        )

    return (
        f"Based on the analysis, the discussion is still centered on {info['display_name']}. "
        f"{info['description']} {info['doctor_recommendation']} "
        "If you want, you can ask whether it may be serious, what to do next, or when to see a doctor."
    )


def _gemini_api_key() -> str:
    return str(os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()


def _gemini_model() -> str:
    return str(os.getenv("GEMINI_MODEL") or "gemini-2.5-flash").strip()


def _gemini_endpoint() -> str:
    return (
        f"https://generativelanguage.googleapis.com/v1beta/models/{_gemini_model()}:generateContent"
    )


_gemini_client_cache = None


def _get_gemini_client():
    global _gemini_client_cache

    if not _gemini_api_key():
        raise ChatbotConfigurationError("Gemini API key is not configured")

    if not _gemini_sdk_available():
        raise ChatbotConfigurationError("google-genai SDK is not installed")

    if _gemini_client_cache is None:
        _gemini_client_cache = genai.Client(api_key=_gemini_api_key())

    return _gemini_client_cache


def _create_medical_chat():
    client = _get_gemini_client()
    return client.chats.create(
        model=_gemini_model(),
        config=types.GenerateContentConfig(
            system_instruction=DEFAULT_SYSTEM_PROMPT,
            temperature=0.4,
            thinking_config=types.ThinkingConfig(thinking_budget=0),
        ),
    )


def _call_gemini(messages: list[dict[str, str]], system_prompt: str) -> str:
    api_key = _gemini_api_key()
    if not api_key:
        raise ChatbotConfigurationError("Gemini API key is not configured")

    contents = []
    for message in messages:
        role = "model" if message["role"] == "assistant" else "user"
        contents.append({
            "role": role,
            "parts": [{"text": message["content"]}],
        })

    payload = {
        "system_instruction": {
            "parts": [{"text": system_prompt}],
        },
        "generationConfig": {
            "temperature": 0.4,
            "topP": 0.8,
            "maxOutputTokens": 700,
        },
        "contents": contents,
    }

    req = request.Request(
        url=f"{_gemini_endpoint()}?key={api_key}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with request.urlopen(req, timeout=25) as response:
            data = json.loads(response.read().decode("utf-8"))
    except error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="ignore")
        raise ChatbotConfigurationError(body or f"Gemini request failed with status {exc.code}") from exc
    except Exception as exc:
        raise ChatbotConfigurationError(str(exc)) from exc

    candidates = data.get("candidates") or []
    if not candidates:
        raise ChatbotConfigurationError("Gemini returned no candidates")

    parts = candidates[0].get("content", {}).get("parts", [])
    text = "".join(part.get("text", "") for part in parts if isinstance(part, dict)).strip()
    if not text:
        raise ChatbotConfigurationError("Gemini returned an empty response")
    return text


_conversation_store: dict[str, dict[str, Any]] = {}


def _create_conversation_title(context: dict[str, Any]) -> str:
    predicted_condition = context["predictedCondition"]
    if predicted_condition in SUPPORTED_CONDITIONS:
        return SUPPORTED_CONDITIONS[predicted_condition]["display_name"]
    return "Nail AI Assistant"


def start_chat_conversation(analysis_context: dict[str, Any] | None = None) -> dict[str, Any]:
    context = _normalize_prediction_context(analysis_context)
    conversation_id = str(uuid.uuid4())
    seeded_prompt = _build_condition_context(context["predictedCondition"], context["confidence"]) \
        if context["predictedCondition"] else _build_general_context()

    provider = "local-fallback"
    chat = None
    try:
        chat = _create_medical_chat()
        response = chat.send_message(seeded_prompt)
        assistant_text = response.text.strip()
        provider = "gemini-sdk"
    except ChatbotConfigurationError:
        try:
            assistant_text = _call_gemini(
                [{"role": "user", "content": seeded_prompt}],
                DEFAULT_SYSTEM_PROMPT,
            )
            provider = "gemini"
        except ChatbotConfigurationError:
            assistant_text = _fallback_initial_response(context)

    history = [{"role": "assistant", "content": assistant_text, "createdAt": _utc_now_iso()}]

    conversation = {
        "id": conversation_id,
        "title": _create_conversation_title(context),
        "provider": provider,
        "chat": chat,
        "analysisContext": context,
        "history": history,
        "createdAt": _utc_now_iso(),
        "updatedAt": _utc_now_iso(),
    }
    _conversation_store[conversation_id] = conversation

    return {
        "conversationId": conversation_id,
        "title": conversation["title"],
        "provider": provider,
        "reply": assistant_text,
        "history": history,
        "followUpQuestions": _follow_up_questions(context["predictedCondition"]),
        "analysisContext": context,
        "createdAt": conversation["createdAt"],
        "updatedAt": conversation["updatedAt"],
    }


def send_chat_message(conversation_id: str, user_message: str) -> dict[str, Any]:
    conversation = _conversation_store.get(conversation_id)
    if not conversation:
        raise KeyError("Conversation not found")

    user_message = str(user_message or "").strip()
    if not user_message:
        raise ValueError("Message is required")

    user_entry = {"role": "user", "content": user_message, "createdAt": _utc_now_iso()}
    conversation["history"].append(user_entry)
    conversation["updatedAt"] = _utc_now_iso()

    context = conversation["analysisContext"]
    try:
        if conversation.get("chat") is not None:
            response = conversation["chat"].send_message(user_message)
            assistant_text = response.text.strip()
            conversation["provider"] = "gemini-sdk"
        else:
            raise ChatbotConfigurationError("Conversation chat session is not available")
    except ChatbotConfigurationError:
        prior_messages = []
        if context["predictedCondition"]:
            prior_messages.append({
                "role": "user",
                "content": _build_condition_context(context["predictedCondition"], context["confidence"]),
            })
        else:
            prior_messages.append({
                "role": "user",
                "content": _build_general_context(),
            })

        for item in conversation["history"]:
            prior_messages.append({
                "role": "assistant" if item["role"] == "assistant" else "user",
                "content": item["content"],
            })

        try:
            assistant_text = _call_gemini(prior_messages, DEFAULT_SYSTEM_PROMPT)
            conversation["provider"] = "gemini"
        except ChatbotConfigurationError:
            assistant_text = _fallback_follow_up(user_message, context)
            conversation["provider"] = "local-fallback"

    assistant_entry = {"role": "assistant", "content": assistant_text, "createdAt": _utc_now_iso()}
    conversation["history"].append(assistant_entry)
    conversation["updatedAt"] = _utc_now_iso()

    return {
        "conversationId": conversation_id,
        "title": conversation["title"],
        "provider": conversation["provider"],
        "reply": assistant_text,
        "history": conversation["history"],
        "followUpQuestions": _follow_up_questions(context["predictedCondition"]),
        "analysisContext": context,
        "createdAt": conversation["createdAt"],
        "updatedAt": conversation["updatedAt"],
    }


def get_chat_conversation(conversation_id: str) -> dict[str, Any]:
    conversation = _conversation_store.get(conversation_id)
    if not conversation:
        raise KeyError("Conversation not found")

    context = conversation["analysisContext"]
    return {
        "conversationId": conversation["id"],
        "title": conversation["title"],
        "provider": conversation["provider"],
        "history": conversation["history"],
        "followUpQuestions": _follow_up_questions(context["predictedCondition"]),
        "analysisContext": context,
        "createdAt": conversation["createdAt"],
        "updatedAt": conversation["updatedAt"],
    }
