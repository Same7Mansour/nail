function PageHeader({ eyebrow, title, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-brand-700">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="section-title">{title}</h1>
      </div>
      {actions ? <div>{actions}</div> : null}
    </div>
  );
}

export default PageHeader;
