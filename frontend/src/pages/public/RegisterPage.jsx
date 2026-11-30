import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { REGISTER_ROLE_OPTIONS } from "@/utils/constants";
import { register } from "@/services/authService";
import { useUI } from "@/hooks/useUI";
import { validateRegisterForm } from "@/utils/authValidation";
import { extractErrorMessage } from "@/utils/helpers";

const baseForm = {
  role: "patient",
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
  specialization: "",
  experienceYears: "",
};

function RegisterPage() {
  const { t, language } = useUI();
  const [form, setForm] = useState(baseForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [verificationUrl, setVerificationUrl] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const showLabel = language === "ar" ? "إظهار" : "Show";
  const hideLabel = language === "ar" ? "إخفاء" : "Hide";

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateRegisterForm(form);
    setErrors(nextErrors);
    setError("");
    setSuccess("");
    setVerificationUrl("");

    if (Object.keys(nextErrors).length) {
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
      };

      if (form.role === "doctor") {
        payload.phone = form.phone;
        payload.specialization = form.specialization;
        payload.experienceYears = form.experienceYears;
      }

      const response = await register(form.role, payload);
      setSuccess(response.message || "Registration completed successfully");
      setVerificationUrl(response.verificationUrl || "");
      setForm(baseForm);
    } catch (err) {
      const responseErrors = err?.response?.data?.errors || {};
      setErrors((current) => ({ ...current, ...responseErrors }));
      setError(extractErrorMessage(err, "Unable to register"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] w-full max-w-xl items-center justify-center py-10">
      <section className="surface-card w-full overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-teal-300 via-emerald-400 to-emerald-300" />
        <div className="p-7 sm:p-9">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                {t.auth.createAccount}
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
                {t.auth.register}
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {t.auth.registerDesc}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400 text-sm font-semibold text-slate-950">
              NH
            </div>
          </div>

          <div className="mt-6">
            <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">{t.auth.accountType}</p>
            <div className="flex flex-wrap gap-2">
              {REGISTER_ROLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, role: option.value }))}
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

          <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
            <Input
              label={t.auth.name}
              name="name"
              placeholder={t.auth.placeholders.fullName}
              value={form.name}
              onChange={onChange}
              error={errors.name}
              required
            />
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
              placeholder="At least 8 characters with letters and numbers"
              value={form.password}
              onChange={onChange}
              error={errors.password}
              trailingAction={
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="text-xs font-semibold text-emerald-700"
                >
                  {showPassword ? hideLabel : showLabel}
                </button>
              }
              required
            />
            <Input
              label="Confirm password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={onChange}
              error={errors.confirmPassword}
              trailingAction={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((current) => !current)}
                  className="text-xs font-semibold text-emerald-700"
                >
                  {showConfirmPassword ? hideLabel : showLabel}
                </button>
              }
              required
            />

            {form.role === "doctor" ? (
              <>
                <Input
                  label={t.auth.phone}
                  name="phone"
                  placeholder={t.auth.placeholders.doctorPhone}
                  value={form.phone}
                  onChange={onChange}
                  error={errors.phone}
                />
                <Input
                  label={t.auth.experienceYears}
                  name="experienceYears"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.experienceYears}
                  onChange={onChange}
                  error={errors.experienceYears}
                />
                <div className="sm:col-span-2">
                  <Input
                    label={t.auth.specialization}
                    name="specialization"
                    placeholder={t.auth.placeholders.specialization}
                    value={form.specialization}
                    onChange={onChange}
                    error={errors.specialization}
                    required
                  />
                </div>
              </>
            ) : null}

            <div className="sm:col-span-2 space-y-2">
              {error ? <p className="text-sm text-rose-600">{error}</p> : null}
              {success ? <p className="text-sm text-emerald-700">{success}</p> : null}
              {verificationUrl ? (
                <a
                  href={verificationUrl}
                  className="inline-flex text-sm font-semibold text-emerald-700 underline underline-offset-4"
                >
                  Open the local verification link
                </a>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" loading={loading} className="w-full">
                {t.auth.register}
              </Button>
            </div>
          </form>

          <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
            {t.auth.alreadyRegistered}{" "}
            <Link to="/login" className="font-semibold text-emerald-700">
              {t.auth.signInLink}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default RegisterPage;
