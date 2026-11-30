import os
import socket
from pathlib import Path
from urllib import error, request

import uvicorn


def load_env_file() -> None:
    env_path = Path(__file__).resolve().parent / ".env"
    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def is_port_in_use(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(1)
        return sock.connect_ex((host, port)) == 0


def is_ai_api_healthy(port: int) -> bool:
    try:
        with request.urlopen(f"http://127.0.0.1:{port}/health", timeout=2) as response:
            return response.status == 200
    except (error.URLError, TimeoutError, OSError):
        return False


if __name__ == "__main__":
    load_env_file()
    port = int(os.getenv("AI_API_PORT", "5001"))

    if is_port_in_use("127.0.0.1", port):
        if is_ai_api_healthy(port):
            print(f"Smart Nail AI API is already running on http://127.0.0.1:{port}")
            raise SystemExit(0)

        print(f"Port {port} is already in use by another process. Stop it or change AI_API_PORT.")
        raise SystemExit(1)

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=port,
        reload=False,
    )
