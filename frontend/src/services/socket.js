import { io } from "socket.io-client";
import { serverUrl } from "@/services/api";

let socketInstance = null;
let currentToken = "";

export function getSocket(token) {
  if (!token) return null;

  if (!socketInstance || currentToken !== token) {
    if (socketInstance) {
      socketInstance.disconnect();
    }

    currentToken = token;
    socketInstance = io(serverUrl, {
      autoConnect: true,
      auth: { token },
      transports: ["websocket", "polling"],
    });
  } else if (!socketInstance.connected) {
    socketInstance.connect();
  }

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
  }

  socketInstance = null;
  currentToken = "";
}
