import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .inference import (
    InferenceConfigurationError,
    build_text_response,
    predict_image,
)
from .chatbot import (
    get_chat_conversation,
    send_chat_message,
    start_chat_conversation,
)


app = FastAPI(
    title="Smart Nail AI API",
    version="1.0.0",
    description="Image classification and lightweight text assistant for the Smart Nail project.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def success_response(message: str, data: dict) -> JSONResponse:
    return JSONResponse(
        status_code=200,
        content={
            "success": True,
            "message": message,
            "data": data,
        },
    )


def error_response(message: str, status_code: int, error: str = "") -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={
            "success": False,
            "message": message,
            "error": error,
        },
    )


@app.get("/")
def root():
    return {
        "success": True,
        "message": "Smart Nail AI API is running",
        "data": {
            "port": int(os.getenv("AI_API_PORT", "5001")),
            "health": "/health",
            "predict": "/api/v1/predict",
            "analyze": "/api/v1/analyze",
            "chat_start": "/api/v1/chat/start",
            "chat_message": "/api/v1/chat/message",
        },
    }


@app.get("/health")
def health():
    return {
        "success": True,
        "message": "AI API is healthy",
    }


async def run_image_prediction(image: UploadFile) -> JSONResponse:
    if not image:
        return error_response("Image is required", 400)

    suffix = Path(image.filename or "upload.jpg").suffix or ".jpg"

    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
        temp_file.write(await image.read())
        temp_path = Path(temp_file.name)

    try:
        prediction = predict_image(temp_path)
        return success_response(
            "Image prediction completed successfully",
            {
                "type": "image",
                "prediction": prediction,
            },
        )
    except InferenceConfigurationError as error:
        return error_response("AI model is not ready", 503, str(error))
    except Exception as error:
        return error_response("Unexpected AI image processing error", 500, str(error))
    finally:
        temp_path.unlink(missing_ok=True)


@app.post("/api/v1/predict")
async def predict(image: UploadFile = File(...)):
    return await run_image_prediction(image)


@app.post("/api/v1/analyze")
async def analyze(
    request: Request,
    image: UploadFile | None = File(default=None),
    text: str | None = Form(default=None),
):
    if image is not None:
        return await run_image_prediction(image)

    if text is None and request.headers.get("content-type", "").startswith("application/json"):
        payload = await request.json()
        text = str(payload.get("text", "")).strip()

    if text is not None and text.strip():
        return success_response(
            "Text analysis completed successfully",
            {
                "type": "text",
                "analysis": build_text_response(text),
            },
        )

    return error_response("Provide either an image file or text input", 400)


@app.post("/api/v1/chat/start")
async def start_chat(request: Request):
    try:
        payload = await request.json()
    except Exception:
        payload = {}

    try:
        conversation = start_chat_conversation(payload.get("analysisContext"))
        return success_response(
            "Chat conversation started successfully",
            conversation,
        )
    except Exception as error:
        return error_response("Unable to start AI chat", 500, str(error))


@app.post("/api/v1/chat/message")
async def send_message(request: Request):
    try:
        payload = await request.json()
    except Exception:
        payload = {}

    conversation_id = str(payload.get("conversationId") or "").strip()
    message = str(payload.get("message") or "").strip()

    if not conversation_id:
        return error_response("Conversation ID is required", 400)

    if not message:
        return error_response("Message is required", 400)

    try:
        conversation = send_chat_message(conversation_id, message)
        return success_response(
            "Chat message completed successfully",
            conversation,
        )
    except KeyError as error:
        return error_response("Conversation not found", 404, str(error))
    except ValueError as error:
        return error_response("Invalid chat request", 400, str(error))
    except Exception as error:
        return error_response("Unable to continue AI chat", 500, str(error))


@app.get("/api/v1/chat/{conversation_id}")
async def get_conversation(conversation_id: str):
    try:
        conversation = get_chat_conversation(conversation_id)
        return success_response(
            "Chat conversation fetched successfully",
            conversation,
        )
    except KeyError as error:
        return error_response("Conversation not found", 404, str(error))
    except Exception as error:
        return error_response("Unable to fetch AI chat conversation", 500, str(error))
