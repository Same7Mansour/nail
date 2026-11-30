import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verifyEmail } from "@/services/authService";
import { extractErrorMessage } from "@/utils/helpers";

function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const confirmEmail = async () => {
      const role = searchParams.get("role");
      const token = searchParams.get("token");

      if (!role || !token) {
        setError("This verification link is incomplete.");
        setLoading(false);
        return;
      }

      try {
        const response = await verifyEmail(role, token);
        setMessage(response.message || "Email confirmed successfully.");
      } catch (err) {
        setError(extractErrorMessage(err, "Unable to confirm your email."));
      } finally {
        setLoading(false);
      }
    };

    confirmEmail();
  }, [searchParams]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] w-full max-w-2xl items-center justify-center py-10">
      <section className="surface-card w-full overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-emerald-300 via-teal-400 to-sky-300" />
        <div className="p-8 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            Email confirmation
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {loading ? "Confirming your email..." : error ? "Verification issue" : "Email confirmed"}
          </h1>
          <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-300">
            {loading
              ? "Please wait while we validate your confirmation link."
              : error || message}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/login"
              className="inline-flex rounded-full bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              Go to login
            </Link>
            <Link
              to="/"
              className="inline-flex rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Back home
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default VerifyEmailPage;
