function Button({
  children,
  type = "button",
  variant = "primary",
  className = "",
  loading = false,
  disabled = false,
  ...props
}) {
  const variants = {
    primary:
      "bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:bg-emerald-200",
    secondary:
      "bg-white text-[#0f172a] ring-1 ring-slate-200 hover:bg-slate-50 disabled:text-slate-400 dark:bg-slate-900 dark:text-white dark:ring-slate-600 dark:hover:bg-slate-800",
    ghost:
      "bg-transparent text-slate-600 hover:bg-slate-100 disabled:text-slate-400 dark:text-slate-200 dark:hover:bg-slate-800",
    danger:
      "bg-rose-600 text-white hover:bg-rose-700 disabled:bg-rose-300",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-emerald-200 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading ? "Please wait..." : children}
    </button>
  );
}

export default Button;
