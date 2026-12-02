import { useEffect, useState } from "react";
import { CalendarClock, Moon, Sun } from "lucide-react";

const CONTACT_EMAIL = "2601616@students.au.edu.pk";

export default function MaintenancePage() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("sh_theme") || "dark",
  );
  const isDark = theme === "dark";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("sh_theme", theme);
  }, [theme]);

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-100 px-4 py-10 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-200/60 via-transparent to-transparent dark:from-indigo-950/60"
      />
      <button
        type="button"
        onClick={() => setTheme(isDark ? "light" : "dark")}
        aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
        className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white/80 text-slate-700 shadow-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800 sm:right-6 sm:top-6"
      >
        {isDark ? (
          <Sun size={19} aria-hidden="true" />
        ) : (
          <Moon size={19} aria-hidden="true" />
        )}
      </button>

      <section className="relative w-full max-w-xl rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-xl shadow-slate-300/40 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/30 sm:p-10">
        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
          <img
            className="h-full w-full object-cover"
            src="/images.jpg"
            alt="Skillhub"
          />
        </div>
        <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
          Maintenance in progress
        </div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
          Skillhub LMS is upgrading
        </h1>
        <p className="mt-4 max-w-prose text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
          We are currently performing maintenance on the Skillhub LMS. AU
          SkillHub is getting a few improvements to make your learning
          experience even better. Thanks for your patience while we get
          everything ready.
        </p>
        <div className="mt-7 flex items-start gap-3 border-t border-slate-200 pt-5 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <CalendarClock
            className="mt-1 shrink-0 text-indigo-600 dark:text-indigo-400"
            size={18}
            aria-hidden="true"
          />
          <p>
            We expect to be back in a few hours. Please check back soon. We
            apologize for the inconvenience and appreciate your understanding.
          </p>
        </div>
        <footer className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <p>Regards,</p>
          <a
            href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`}
            target="_blank"
            rel="noreferrer"
            title={CONTACT_EMAIL}
            className="mt-1 inline-block font-semibold text-slate-900 underline decoration-indigo-400/60 underline-offset-4 transition hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-100 dark:hover:text-indigo-300"
          >
            Muhammad Ahmad Ali
          </a>
        </footer>
      </section>
    </main>
  );
}
