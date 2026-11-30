import { useEffect, useRef, useState } from "react";
import { authenticateWithGoogle } from "@/services/authService";
import { extractErrorMessage } from "@/utils/helpers";

const GOOGLE_SCRIPT_ID = "google-identity-services";

function GoogleAuthButton({ role, payload = {}, onSuccess, onError }) {
  const buttonRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const supported = role === "patient" || role === "doctor";

  useEffect(() => {
    if (!supported || !clientId || !buttonRef.current) {
      return undefined;
    }

    let cancelled = false;

    const renderButton = () => {
      if (cancelled || !window.google?.accounts?.id || !buttonRef.current) {
        return;
      }

      buttonRef.current.innerHTML = "";

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          setLoading(true);
          try {
            const authResponse = await authenticateWithGoogle(role, {
              idToken: response.credential,
              ...payload,
            });
            onSuccess?.(authResponse);
          } catch (error) {
            onError?.(extractErrorMessage(error, "Unable to continue with Google"));
          } finally {
            setLoading(false);
          }
        },
      });

      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        width: buttonRef.current.offsetWidth || 320,
        text: "continue_with",
      });
    };

    const existingScript = document.getElementById(GOOGLE_SCRIPT_ID);

    if (existingScript) {
      if (window.google?.accounts?.id) {
        renderButton();
      } else {
        existingScript.addEventListener("load", renderButton, { once: true });
      }

      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.addEventListener("load", renderButton, { once: true });
    document.body.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [clientId, onError, onSuccess, payload, role, supported]);

  if (!supported) {
    return null;
  }

  if (!clientId) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div ref={buttonRef} className="min-h-[44px] w-full" />
      {loading ? <p className="text-sm text-slate-500">Connecting to Google...</p> : null}
    </div>
  );
}

export default GoogleAuthButton;
