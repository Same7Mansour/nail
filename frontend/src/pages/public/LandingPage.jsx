import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Card from "@/components/ui/Card";
import Loader from "@/components/ui/Loader";
import { uploadsBaseUrl } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { getLandingStats, getPosts, getVideos } from "@/services/publicService";
import { useUI } from "@/hooks/useUI";
import { buildUploadUrl, extractErrorMessage, formatDate } from "@/utils/helpers";
import heroReference from "@/assets/landing-hero-reference.jpg";
import awarenessReference from "@/assets/landing-awareness-reference.jpg";

function PortalIcon({ role }) {
  if (role === "Patient") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className="h-8 w-8" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="white" fillOpacity="0.22" />
        <path
          d="M24 8.5c6.5 0 12.6 1.8 16 4.4v10.3c0 10-6.4 14.8-16 17.3-9.6-2.5-16-7.3-16-17.3V12.9c3.4-2.6 9.5-4.4 16-4.4Z"
          fill="white"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="24" cy="19.5" r="5.2" stroke="currentColor" strokeWidth="2.2" />
        <path
          d="M15.5 33c2.5-4.5 6-6.7 8.5-6.7s6 2.2 8.5 6.7"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M33.3 12.8c.9-1.2 2.2-1.9 3.5-1.9 2.5 0 4.2 2 4.2 4.4 0 4.2-4.9 6.8-7.7 9.3-2.8-2.5-7.7-5.1-7.7-9.3 0-2.4 1.7-4.4 4.2-4.4 1.3 0 2.6.7 3.5 1.9Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  if (role === "Doctor") {
    return (
      <svg viewBox="0 0 48 48" fill="none" className="h-8 w-8" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="white" fillOpacity="0.22" />
        <path
          d="M17 10v10.2c0 3.7 3 6.8 6.8 6.8h.4c3.7 0 6.8-3 6.8-6.8V10"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M20.2 10h7.6c.7 0 1.2.5 1.2 1.2v4.6c0 .7-.5 1.2-1.2 1.2h-7.6c-.7 0-1.2-.5-1.2-1.2v-4.6c0-.7.5-1.2 1.2-1.2Z"
          fill="white"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="M24 27v6.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M24 33.2c0 3.4 2.7 6.1 6.1 6.1h1.5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M24 33.2c0 3.4-2.7 6.1-6.1 6.1h-1.5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="16.4" cy="39.3" r="2.7" fill="currentColor" />
        <circle cx="31.6" cy="39.3" r="2.7" fill="currentColor" />
        <path d="M34.5 13.2h7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M38 9.7v7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 48" fill="none" className="h-8 w-8" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="white" fillOpacity="0.14" />
      <path
        d="M24 8.5 37 13.3v10.5c0 8-4.8 13.4-13 16.2C15.8 37.2 11 31.8 11 23.8V13.3L24 8.5Z"
        fill="white"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M24 17a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4Zm0 10.8v2.4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32.4 19.3 34 18m-12.4 14L20 33.3m11 1.1L29.6 32m-11-12.7L17 18m17.3 8.7H32m-16 0h-2.3"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M24 21.2v5.8l3.6 2.1"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="31.2" y="9.8" width="9" height="9" rx="3" fill="currentColor" fillOpacity="0.22" />
      <path d="M35.7 12.1v4.3M33.5 14.3H38" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function LandingPage() {
  const { t } = useUI();
  const { isAuthenticated, user } = useAuth();
  const [content, setContent] = useState({ posts: [], videos: [] });
  const [stats, setStats] = useState({
    accuracyRate: 0,
    serviceAccess: 0,
    usersAssisted: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFaq, setActiveFaq] = useState(0);

  useEffect(() => {
    const loadContent = async () => {
      try {
        const [postsResponse, videosResponse, statsResponse] = await Promise.all([
          getPosts(),
          getVideos(),
          getLandingStats(),
        ]);
        setContent({
          posts: postsResponse.posts || [],
          videos: videosResponse.videos || [],
        });
        setStats(statsResponse.stats || {});
      } catch (err) {
        setError(extractErrorMessage(err, t.landing.loadingError));
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, [t.landing.loadingError]);

  const portalCards = [
    {
      title: "Patient",
      link: "/register",
      label: t.landing.portalPatient,
      accent: "from-emerald-400 via-teal-300 to-cyan-300",
      badge: "Care Access",
      copy: "Upload nail images, track reports, and follow your appointments in one place.",
    },
    {
      title: "Doctor",
      link: "/login",
      label: t.landing.portalDoctor,
      accent: "from-sky-400 via-cyan-300 to-emerald-300",
      badge: "Clinical Review",
      copy: "Review pending analyses, inspect patient cases, and respond faster with one dashboard.",
    },
    {
      title: "Administrator",
      link: "/login",
      label: t.landing.portalAdmin,
      accent: "from-slate-900 via-slate-700 to-emerald-500",
      badge: "Platform Control",
      copy: "Manage users, moderate content, and monitor platform activity with live summaries.",
    },
  ];

  const metrics = [
    {
      value: `${stats.accuracyRate || 0}%`,
      label: t.landing.metrics.accuracyRate,
    },
    {
      value: `${stats.serviceAccess || 0}+`,
      label: t.landing.metrics.serviceAccess,
      suffix: t.landing.metricsSuffix.serviceAccess,
    },
    {
      value: `${stats.usersAssisted || 0}+`,
      label: t.landing.metrics.usersAssisted,
      suffix: t.landing.metricsSuffix.usersAssisted,
    },
  ];

  const projectFacts = [
    {
      title: "AI triage first, doctor review after",
      description:
        "The platform helps flag nail concerns early, then keeps the final human review flow available for doctors and reports.",
    },
    {
      title: "One workspace for the full case journey",
      description:
        "Patients, doctors, and admins each get their own portal, so uploads, reviews, content, and user management stay organized.",
    },
    {
      title: "Built to support awareness, not only analysis",
      description:
        "Public posts, educational videos, and FAQ content make the landing page useful even before someone creates an account.",
    },
  ];

  const faqs = [
    {
      question: "What does NailAI Health actually help with?",
      answer:
        "It helps patients upload nail images, supports early AI-assisted detection, and gives doctors a place to review cases and publish reports.",
    },
    {
      question: "Does the AI replace the doctor?",
      answer:
        "No. The project is designed to support early detection and faster triage, while doctors still review cases and guide the final decision.",
    },
    {
      question: "Who can use the platform?",
      answer:
        "Patients can register to upload and track analyses, doctors can manage cases and reports, and admins can manage users and content.",
    },
    {
      question: "Why is there educational content on the landing page?",
      answer:
        "Because the project is not only a diagnostic workflow. It also aims to raise nail-health awareness through posts, videos, and public guidance.",
    },
  ];

  const dashboardLabel =
    user?.role === "admin"
      ? "Back to admin dashboard"
      : user?.role === "doctor"
        ? "Back to doctor dashboard"
        : "Back to your dashboard";

  return (
    <div className="space-y-10">
      <section className="surface-card overflow-hidden px-6 py-8 sm:px-8 sm:py-10 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
          <div>
            <span className="brand-chip">{t.landing.chip}</span>
            <h1 className="mt-5 max-w-xl text-5xl font-semibold leading-[0.95] tracking-tight text-slate-950 dark:text-white sm:text-6xl">
              {t.landing.titleTop}
              <span className="block text-emerald-500">{t.landing.titleAccent}</span>
              {t.landing.titleBottom}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300">
              A unified nail-health platform that combines public awareness, AI-assisted screening, doctor review, and role-based portals.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {isAuthenticated ? (
                <Link
                  to="/home"
                  className="inline-flex rounded-full bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  {dashboardLabel}
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="inline-flex rounded-full bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  {t.landing.primaryCta}
                </Link>
              )}
              <a
                href="#faq"
                className="inline-flex rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Explore FAQ
              </a>
            </div>

            <div className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-slate-100 pt-6">
              {metrics.map((metric) => (
                <div key={metric.label}>
                  <p className="text-2xl font-semibold text-slate-950 dark:text-white">{metric.value}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{metric.label}</p>
                  {metric.suffix ? (
                    <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-600">
                      {metric.suffix}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="rounded-[34px] bg-[linear-gradient(140deg,#edf7f6_0%,#eef5ff_100%)] p-4 shadow-[0_28px_60px_rgba(18,24,28,0.12)] dark:bg-slate-800">
              <img
                src={heroReference}
                alt="Nail analysis reference"
                className="h-[260px] w-full rounded-[28px] object-cover sm:h-[320px] lg:h-[360px]"
              />
            </div>
            <div className="absolute -bottom-5 right-4 rounded-[24px] border border-white/80 bg-white/95 px-4 py-4 shadow-[0_18px_40px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900/95">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-700">Live workflow</p>
              <div className="mt-3 flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-emerald-400" />
                <p className="text-sm font-medium text-slate-900 dark:text-white">Patient upload</p>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-cyan-400" />
                <p className="text-sm font-medium text-slate-900 dark:text-white">Doctor review</p>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-slate-700" />
                <p className="text-sm font-medium text-slate-900 dark:text-white">Admin control</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5 px-1 py-3">
        <div className="flex flex-col items-center text-center">
          <span className="brand-chip">Portals</span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {t.landing.portalsTitle}
          </h2>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {portalCards.map((card) => (
            <div
              key={card.title}
              className="group overflow-hidden rounded-[30px] border border-slate-100 bg-white p-[1px] shadow-[0_18px_40px_rgba(15,23,42,0.06)] transition hover:-translate-y-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="h-full rounded-[29px] bg-white p-6 dark:bg-slate-900">
                <div className={`inline-flex h-16 w-16 items-center justify-center rounded-[24px] bg-gradient-to-br ${card.accent} text-slate-950 shadow-[0_16px_32px_rgba(15,23,42,0.14)]`}>
                  <PortalIcon role={card.title} />
                </div>
                <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                  {card.badge}
                </p>
                <h3 className="mt-6 text-xl font-semibold text-slate-950 dark:text-white">{card.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{card.copy}</p>
                <Link
                  to={card.link}
                  className="mt-6 inline-flex rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition group-hover:bg-emerald-500 group-hover:text-slate-950 dark:bg-white dark:text-slate-950"
                >
                  {card.label}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="surface-card overflow-hidden p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <span className="brand-chip">{t.landing.knowledgeChip}</span>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              {t.landing.knowledgeTitle}
            </h2>
            <div className="mt-6 space-y-3">
              {projectFacts.map((fact) => (
                <div key={fact.title} className="rounded-[22px] bg-slate-50 px-4 py-4 dark:bg-slate-800">
                  <p className="font-semibold text-slate-900 dark:text-white">{fact.title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{fact.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mx-auto w-full max-w-xl">
            <div className="rounded-[30px] bg-[#f6ece4] p-3 dark:bg-slate-800">
              <img
                src={awarenessReference}
                alt="Nail health awareness reference"
                className="h-[260px] w-full rounded-[24px] object-cover sm:h-[320px] lg:h-[360px]"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
        <Card title="Frequently asked questions" subtitle="Quick answers about how the project works.">
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <button
                key={faq.question}
                type="button"
                onClick={() => setActiveFaq(index)}
                className={`w-full rounded-[24px] border px-5 py-4 text-left transition ${
                  activeFaq === index
                    ? "border-emerald-300 bg-emerald-50"
                    : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-semibold text-slate-900 dark:text-white">{faq.question}</p>
                  <span className="text-lg font-semibold text-emerald-700">{activeFaq === index ? "−" : "+"}</span>
                </div>
                {activeFaq === index ? (
                  <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{faq.answer}</p>
                ) : null}
              </button>
            ))}
          </div>
        </Card>

        <section className="grid gap-6 lg:grid-cols-1">
          <Card title={t.landing.latestPosts}>
            {loading ? <Loader /> : null}
            {!loading && error ? <p className="text-sm text-rose-600">{error}</p> : null}
            {!loading && !error && (
              <div className="space-y-4">
                {(content.posts || []).slice(0, 3).map((post) => (
                  <div key={post._id} className="rounded-[24px] border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800">
                    <p className="text-base font-semibold text-slate-900 dark:text-white">{post.title || "Post"}</p>
                    <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">{post.content}</p>
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(post.publishAt || post.date || post.createdAt)}
                    </p>
                  </div>
                ))}
                {!content.posts.length ? (
                  <p className="text-sm text-slate-500 dark:text-slate-300">{t.landing.noPosts}</p>
                ) : null}
              </div>
            )}
          </Card>

          <Card title={t.landing.videos}>
            {loading ? <Loader /> : null}
            {!loading && error ? <p className="text-sm text-rose-600">{error}</p> : null}
            {!loading && !error && (
              <div className="space-y-4">
                {(content.videos || []).slice(0, 2).map((video) => (
                  <div key={video._id} className="rounded-[24px] border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800">
                    <video
                      src={buildUploadUrl(uploadsBaseUrl, video.filePath)}
                      className="video-player h-56 w-full rounded-[20px] bg-slate-200 object-cover"
                      muted
                      playsInline
                      controls
                    />
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{formatDate(video.date)}</p>
                  </div>
                ))}
                {!content.videos.length ? (
                  <p className="text-sm text-slate-500 dark:text-slate-300">{t.landing.noVideos}</p>
                ) : null}
              </div>
            )}
          </Card>
        </section>
      </section>
    </div>
  );
}

export default LandingPage;
