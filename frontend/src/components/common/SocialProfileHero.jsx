import { uploadsBaseUrl } from "@/services/api";
import { resolveProfileImageSrc } from "@/utils/helpers";

function SocialProfileHero({
  role,
  roleLabel,
  name,
  subtitle,
  image,
  facts = [],
}) {
  const imageSrc = resolveProfileImageSrc(uploadsBaseUrl, image, role);

  return (
    <section className="overflow-hidden rounded-[34px] border border-white bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="h-44 bg-[linear-gradient(135deg,#0f172a_0%,#134e4a_48%,#6ee7b7_100%)] dark:bg-[linear-gradient(135deg,#020617_0%,#0f766e_45%,#6ee7b7_100%)]" />
      <div className="bg-white px-6 pb-6 dark:bg-slate-900 sm:px-8">
        <div className="-mt-16 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-[28px] border-4 border-white bg-slate-100 shadow-lg dark:border-slate-800 dark:bg-slate-800">
              {imageSrc ? (
                <img src={imageSrc} alt={name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-3xl font-semibold text-slate-400 dark:text-slate-200">
                  {(name || roleLabel || "?").charAt(0)}
                </span>
              )}
            </div>
            <div className="pb-2">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                {roleLabel}
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#0f172a] dark:text-white sm:text-4xl">
                {name || "Profile"}
              </h1>
              {subtitle ? <p className="mt-2 text-sm text-[#475569] dark:text-slate-300">{subtitle}</p> : null}
            </div>
          </div>

          {facts.length ? (
            <div className="flex flex-wrap gap-3 lg:max-w-[48%] lg:justify-end">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-[#334155] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <span className="font-semibold text-[#0f172a] dark:text-white">{fact.label}:</span> {fact.value}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default SocialProfileHero;
