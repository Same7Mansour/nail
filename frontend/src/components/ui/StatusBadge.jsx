function StatusBadge({ status }) {
  const palette = {
    pending: "bg-amber-100 text-amber-800",
    confirmed: "bg-emerald-100 text-emerald-800",
    reviewed: "bg-emerald-100 text-emerald-800",
    cancelled: "bg-rose-100 text-rose-800",
    completed: "bg-brand-100 text-brand-800",
    failed: "bg-rose-100 text-rose-800",
    open: "bg-emerald-100 text-emerald-800",
    reported: "bg-amber-100 text-amber-800",
    resolved: "bg-sky-100 text-sky-800",
    paid: "bg-emerald-100 text-emerald-800",
    refunded: "bg-sky-100 text-sky-800",
    not_required: "bg-slate-100 text-slate-700",
    admin: "bg-slate-100 text-slate-700",
    doctor: "bg-brand-100 text-brand-800",
    patient: "bg-sand text-amber-900",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        palette[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status || "unknown"}
    </span>
  );
}

export default StatusBadge;
