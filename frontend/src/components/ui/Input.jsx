function Input({
  label,
  error,
  as = "input",
  options = [],
  className = "",
  helperText,
  trailingAction = null,
  ...props
}) {
  const sharedClassName =
    "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:disabled:bg-slate-800";

  return (
    <label className="field-shell">
      {label ? (
        <span className="text-sm font-medium text-slate-700">{label}</span>
      ) : null}

      {as === "textarea" ? (
        <textarea className={`${sharedClassName} ${className}`} {...props} />
      ) : null}

      {as === "select" ? (
        <select className={`${sharedClassName} ${className}`} {...props}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : null}

      {as === "input" ? (
        trailingAction ? (
          <div className="relative">
            <input className={`${sharedClassName} pr-20 ${className}`} {...props} />
            <div className="absolute inset-y-0 right-3 flex items-center">
              {trailingAction}
            </div>
          </div>
        ) : (
          <input className={`${sharedClassName} ${className}`} {...props} />
        )
      ) : null}

      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </label>
  );
}

export default Input;
