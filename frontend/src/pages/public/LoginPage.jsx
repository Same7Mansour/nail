import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { ROLE_OPTIONS } from "@/utils/constants";
import { forgotPassword, login } from "@/services/authService";
import { useAuth } from "@/hooks/useAuth";
import { useUI } from "@/hooks/useUI";
import {
  validateForgotPasswordForm,
  validateLoginForm,
} from "@/utils/authValidation";
import { extractErrorMessage } from "@/utils/helpers";

function LoginPage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const { t, language } = useUI();
  const [form, setForm] = useState({
    role: "patient",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotForm, setForgotForm] = useState({
    email: "",
  });
  const [forgotErrors, setForgotErrors] = useState({});
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [resetLink, setResetLink] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const passwordToggleLabel = showPassword
    ? language === "ar"
      ? "إخفاء"
      : "Hide"
    : language === "ar"
      ? "إظهار"
      : "Show";

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateLoginForm(form);
    setErrors(nextErrors);
    setError("");

    if (Object.keys(nextErrors).length) {
      return;
    }

    setLoading(true);

    try {
      const response = await login(form.role, {
        email: form.email,
        password: form.password,
      });

      auth.login({
        token: response.token,
        user: response.user,
      });

      navigate("/home", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to sign in"));
    } finally {
      setLoading(false);
    }
  };

  const openForgotModal = () => {
    setForgotForm({ email: form.email });
    setForgotErrors({});
    setForgotError("");
    setForgotMessage("");
    setResetLink("");
    setForgotOpen(true);
  };

  const onForgotSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateForgotPasswordForm(forgotForm);
    setForgotErrors(nextErrors);
    setForgotError("");
    setForgotMessage("");
    setResetLink("");

    if (Object.keys(nextErrors).length) {
      return;
    }

    setForgotLoading(true);

    try {
      const response = await forgotPassword(form.role, {
        email: forgotForm.email,
      });
      setForgotMessage(response.message || "Reset instructions have been prepared.");
      setResetLink(response.resetUrl || "");
    } catch (err) {
      setForgotError(extractErrorMessage(err, "Unable to prepare password reset."));
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <>
      <div className="mx-auto flex min-h-[calc(100vh-12rem)] w-full max-w-xl items-center justify-center py-10">
        <section className="surface-card w-full overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-300" />
          <div className="p-7 sm:p-9">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                  {t.auth.secureAccess}
                </p>
                <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
                  {t.auth.signIn}
                </h1>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {t.auth.signInDesc}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400 text-sm font-semibold text-slate-950">
                NH
              </div>
            </div>

            <div className="mt-6">
              <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">{t.auth.role}</p>
              <div className="flex flex-wrap gap-2">
                {ROLE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setForm((current) => ({ ...current, role: option.value }));
                      setForgotMessage("");
                      setForgotError("");
                      setResetLink("");
                    }}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      form.role === option.value
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <form className="mt-6 space-y-4" onSubmit={onSubmit}>
              <Input
                label={t.auth.email}
                name="email"
                type="email"
                placeholder={t.auth.placeholders.email}
                value={form.email}
                onChange={onChange}
                error={errors.email}
                required
              />
              <Input
                label={t.auth.password}
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder={t.auth.placeholders.password}
                value={form.password}
                onChange={onChange}
                error={errors.password}
                trailingAction={
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="text-xs font-semibold text-emerald-700"
                  >
                    {passwordToggleLabel}
                  </button>
                }
                required
              />

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={openForgotModal}
                  className="text-sm font-semibold text-emerald-700"
                >
                  Forgot password?
                </button>
              </div>

              {error ? <p className="text-sm text-rose-600">{error}</p> : null}

              <Button type="submit" loading={loading} className="w-full">
                {t.auth.signIn}
              </Button>
            </form>

            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              {t.auth.needAccount}{" "}
              <Link to="/register" className="font-semibold text-emerald-700">
                {t.auth.registerLink}
              </Link>
            </p>
          </div>
        </section>
      </div>

      <Modal open={forgotOpen} title="Reset your password" onClose={() => setForgotOpen(false)}>
        <form className="space-y-4" onSubmit={onForgotSubmit}>
          <p className="text-sm leading-6 text-slate-500 dark:text-slate-300">
            We will send a reset link for your <span className="font-semibold text-slate-700 dark:text-white">{form.role}</span> account.
          </p>
          <Input
            label="Email"
            name="email"
            type="email"
            placeholder="name@example.com"
            value={forgotForm.email}
            onChange={(event) => {
              const { value } = event.target;
              setForgotForm({ email: value });
              setForgotErrors((current) => ({ ...current, email: "" }));
            }}
            error={forgotErrors.email}
            required
          />

          {forgotError ? <p className="text-sm text-rose-600">{forgotError}</p> : null}
          {forgotMessage ? <p className="text-sm text-emerald-700">{forgotMessage}</p> : null}
          {resetLink ? (
            <a
              href={resetLink}
              className="inline-flex text-sm font-semibold text-emerald-700 underline underline-offset-4"
            >
              Open the local reset link
            </a>
          ) : null}

          <Button type="submit" loading={forgotLoading}>
            Send reset link
          </Button>
        </form>
      </Modal>
    </>
  );
}

export default LoginPage;
