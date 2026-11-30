import { AuthProvider } from "@/context/AuthContext";
import { UIProvider } from "@/context/UIContext";
import AppRouter from "@/routes/AppRouter";
import ChatbotPopup from "@/components/common/ChatbotPopup";
import { useEffect } from "react";
import { configureLeaflet } from "@/utils/leaflet";

function App() {
  useEffect(() => {
    configureLeaflet();
  }, []);

  return (
    <UIProvider>
      <AuthProvider>
        <AppRouter />
        <ChatbotPopup />
      </AuthProvider>
    </UIProvider>
  );
}

export default App;
