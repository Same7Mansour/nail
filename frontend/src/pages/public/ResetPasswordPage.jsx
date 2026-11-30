import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { resetPassword } from "@/services/authService";
import { validateResetPasswordForm } from "@/utils/authValidation";
import { extractErrorMessage } from "@/utils/helpers";

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") || "patient";
  const token = searchParams.get("token") || "";
  const [form, setForm] = useState({
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateResetPasswordForm(form);

    if (!token) {
      nextErrors.token = "This reset link is incomplete.";
    }

    setErrors(nextErrors);
    setError("");
    setMessage("");

    if (Object.keys(nextErrors).length) {
      return;
    }

    setLoading(true);

    try {
      const response = await resetPassword(role, {
        token,
        password: form.password,
      });
      setMessage(response.message || "Password updated successfully.");
      setForm({ password: "", confirmPassword: "" });
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to reset password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] w-full max-w-2xl items-center justify-center py-10">
      <section className="surface-card w-full overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-teal-300 via-emerald-400 to-emerald-300" />
        <div className="p-8 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            Password recovery
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            Create a new password
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
            Choose a strong password for your {role} account.
          </p>

          <form className="mt-8 space-y-4" onSubmit={onSubmit}>
            <Input
              label="New password"
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              error={errors.password}
              placeholder="At least 8 characters with letters and numbers"
              required
            />
            <Input
              label="Confirm password"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={onChange}
              error={errors.confirmPassword || errors.token}
              placeholder="Repeat the new password"
              required
            />

            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            {message ? <p className="text-sm text-emerald-700">{message}</p> : null}

            <Button type="submit" loading={loading} className="w-full">
              Update password
            </Button>
          </form>

          <p className="mt-6 text-sm text-slate-500 dark:text-slate-300">
            Remembered your password?{" "}
            <Link to="/login" className="font-semibold text-emerald-700">
              Return to login
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default ResetPasswordPage;
