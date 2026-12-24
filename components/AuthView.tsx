"use client";

import { useState, type FormEvent } from "react";
import { BrandMark, IconHeart, IconMail, IconShield, IconSparkle } from "@/components/Icons";
import { COPY, type Lang } from "@/lib/i18n";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

type AuthViewProps = {
  lang: Lang;
  onToggleLang: () => void;
};

function friendlyAuthError(raw: string, lang: Lang): string {
  const msg = raw.toLowerCase();
  const errs = COPY[lang].authErrors;
  if (msg.includes("invalid login") || msg.includes("invalid credentials")) return errs.invalid;
  if (msg.includes("password") && (msg.includes("6") || msg.includes("short") || msg.includes("least"))) {
    return errs.shortPassword;
  }
  if (msg.includes("already registered") || msg.includes("already exists")) return errs.alreadyExists;
  if (msg.includes("email not confirmed")) return errs.unconfirmed;
  return errs.generic;
}

export default function AuthView({ lang, onToggleLang }: AuthViewProps) {
  const t = COPY[lang];
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checkInbox, setCheckInbox] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!configured) return;
    if (mode === "signup" && password.length < 6) {
      setError(t.authErrors.shortPassword);
      return;
    }

    const supabase = getSupabase();
    if (!supabase) return;

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authErr) setError(friendlyAuthError(authErr.message, lang));
      } else {
        const redirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
        const { data, error: authErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
        });
        if (authErr) {
          setError(friendlyAuthError(authErr.message, lang));
        } else if (!data.session) {
          setCheckInbox(true);
        }
      }
    } catch {
      setError(t.authErrors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-4xl">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandMark className="h-10 w-10 anim-float" />
            <div>
              <p className="text-xl font-extrabold leading-none tracking-tight text-leaf">{t.appName}</p>
              <p className="mt-0.5 text-xs font-semibold text-clay">{t.tagline}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            className="min-h-[40px] rounded-full border border-line bg-white/80 px-4 text-sm font-bold text-ink transition hover:border-moss hover:bg-white"
          >
            {t.langSwitch}
          </button>
        </header>

        {/* Main 2-column warm welcome */}
        <main className="mt-10 grid items-center gap-8 md:mt-14 md:grid-cols-12">
          <section className="md:col-span-6 anim-fade-in">
            <span className="inline-flex items-center gap-2 rounded-full border border-leaf/15 bg-leafsoft px-3.5 py-1.5 text-xs font-bold text-leaf">
              <IconShield className="h-3.5 w-3.5" />
              {t.privateBadge}
            </span>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
              {t.promiseLine}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-ink/75">{t.notSocialLine}</p>

            <ul className="mt-6 space-y-3 text-sm font-semibold text-ink/80">
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-leafsoft text-leaf">
                  <IconHeart className="h-4 w-4" />
                </span>
                {lang === "en"
                  ? "Remember calls, visits, birthdays & small check-ins"
                  : "कॉल, मुलाकात, जन्मदिन और छोटी यादें सहेजें"}
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-claysoft text-clay">
                  <IconSparkle className="h-4 w-4" />
                </span>
                {lang === "en"
                  ? "Keep your promises with calm, joyful celebrations"
                  : "अपने वादे निभाएं, बिना किसी तनाव या स्कोर के"}
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-leafsoft text-leaf">
                  <IconShield className="h-4 w-4" />
                </span>
                {lang === "en"
                  ? "Saved safely with your email — only you can see it"
                  : "आपके ईमेल से सुरक्षित — इसे सिर्फ आप देख सकते हैं"}
              </li>
            </ul>
          </section>

          <section className="md:col-span-6">
            <div className="anim-pop-in rounded-3xl border border-line bg-white/95 p-6 shadow-card sm:p-8">
              {!configured ? (
                <div className="space-y-4">
                  <h2 className="text-xl font-extrabold text-ink">{t.setupTitle}</h2>
                  <p className="text-sm leading-relaxed text-ink/75">{t.setupBody}</p>
                  <div className="rounded-2xl border border-line bg-cream/70 p-4 font-mono text-xs text-leaf">
                    <p>NEXT_PUBLIC_SUPABASE_URL=...</p>
                    <p className="mt-1">NEXT_PUBLIC_SUPABASE_ANON_KEY=...</p>
                  </div>
                </div>
              ) : checkInbox ? (
                <div className="anim-pop-in py-4 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-leafsoft text-leaf">
                    <IconMail className="h-7 w-7" />
                  </div>
                  <h2 className="mt-4 text-xl font-extrabold text-ink">{t.checkEmailTitle}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink/75">{t.checkEmailBody}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckInbox(false);
                      setMode("signin");
                    }}
                    className="mt-6 min-h-[48px] w-full rounded-2xl bg-leaf px-5 text-sm font-bold text-white transition hover:bg-moss"
                  >
                    {t.backToSignIn}
                  </button>
                </div>
              ) : (
                <>
                  {/* Mode switcher */}
                  <div className="grid grid-cols-2 rounded-2xl bg-cream p-1" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "signin"}
                      onClick={() => {
                        setMode("signin");
                        setError("");
                      }}
                      className={`min-h-[44px] rounded-xl text-sm font-bold transition ${
                        mode === "signin"
                          ? "bg-white text-leaf shadow-sm"
                          : "text-ink/65 hover:text-ink"
                      }`}
                    >
                      {t.signIn}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "signup"}
                      onClick={() => {
                        setMode("signup");
                        setError("");
                      }}
                      className={`min-h-[44px] rounded-xl text-sm font-bold transition ${
                        mode === "signup"
                          ? "bg-white text-leaf shadow-sm"
                          : "text-ink/65 hover:text-ink"
                      }`}
                    >
                      {t.signUp}
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="auth-email" className="block text-sm font-bold text-ink">
                        {t.email}
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.emailPlaceholder}
                        className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-line bg-cream/40 px-4 text-base text-ink outline-none transition placeholder:text-ink/40 focus:border-moss focus:bg-white focus:ring-2 focus:ring-leafsoft"
                      />
                    </div>

                    <div>
                      <label htmlFor="auth-password" className="block text-sm font-bold text-ink">
                        {t.password}
                      </label>
                      <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={6}
                        autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.passwordPlaceholder}
                        className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-line bg-cream/40 px-4 text-base text-ink outline-none transition placeholder:text-ink/40 focus:border-moss focus:bg-white focus:ring-2 focus:ring-leafsoft"
                      />
                    </div>

                    {error ? (
                      <p
                        role="alert"
                        className="rounded-2xl border border-clay/30 bg-claysoft px-4 py-3 text-sm font-semibold text-clay"
                      >
                        {error}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-[52px] w-full rounded-2xl bg-leaf px-5 text-base font-bold text-white shadow-sm transition hover:bg-moss active:scale-[0.99] disabled:opacity-60"
                    >
                      {busy
                        ? mode === "signin"
                          ? t.signingIn
                          : t.creatingAccount
                        : mode === "signin"
                          ? t.signInButton
                          : t.signUpButton}
                    </button>
                  </form>
                </>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
