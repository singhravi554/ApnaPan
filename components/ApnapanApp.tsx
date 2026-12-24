"use client";

import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AuthView from "@/components/AuthView";
import { SparkBurst, ToastBanner, type ToastState } from "@/components/Celebration";
import {
  BrandMark,
  IconBell,
  IconCheck,
  IconChevronDown,
  IconGift,
  IconHeart,
  IconHome,
  IconLogOut,
  IconMessage,
  IconPhone,
  IconPlus,
  IconTrash,
  IconUsers,
} from "@/components/Icons";
import QuickAddSheet, { type SheetMode } from "@/components/QuickAddSheet";
import {
  completePromise,
  completeReminder,
  deletePerson,
  deletePromise,
  deleteReminder,
  listDoneReminders,
  listPeople,
  listPromises,
  listReminders,
} from "@/lib/data";
import { addDays, formatDay, isoDate } from "@/lib/dates";
import { COPY, KIND_LABELS, RELATION_LABELS, type Lang } from "@/lib/i18n";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { Kind, Person, PromiseRow, Reminder } from "@/lib/types";

type Tab = "reminders" | "promises" | "people";

function KindBadge({ kind, lang }: { kind: Kind; lang: Lang }) {
  const label = KIND_LABELS[lang][kind];
  const styles: Record<Kind, string> = {
    call: "bg-leafsoft text-leaf",
    visit: "bg-claysoft text-clay",
    message: "bg-cream text-ink/80",
    occasion: "bg-[#F9EFD8] text-[#8B5A12]",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${styles[kind]}`}>
      {kind === "call" && <IconPhone className="h-3 w-3" />}
      {kind === "visit" && <IconHome className="h-3 w-3" />}
      {kind === "message" && <IconMessage className="h-3 w-3" />}
      {kind === "occasion" && <IconGift className="h-3 w-3" />}
      <span>{label}</span>
    </span>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ApnapanApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [tab, setTab] = useState<Tab>("reminders");
  const [people, setPeople] = useState<Person[]>([]);
  const [promises, setPromises] = useState<PromiseRow[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [doneReminders, setDoneReminders] = useState<Reminder[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [sheet, setSheet] = useState<{ mode: SheetMode; personId?: string } | null>(null);
  const [showDoneReminders, setShowDoneReminders] = useState(false);
  const [showKeptPromises, setShowKeptPromises] = useState(false);

  const [completingIds, setCompletingIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimer = useRef<number | null>(null);
  const toastCloseTimer = useRef<number | null>(null);
  const deleteTimer = useRef<number | null>(null);

  const t = COPY[lang];
  const relLabels = RELATION_LABELS[lang];

  const showToast = useCallback((message: string, tone: ToastState["tone"]) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    if (toastCloseTimer.current) window.clearTimeout(toastCloseTimer.current);

    const id = Date.now();
    setToast({ id, message, tone, closing: false });

    toastTimer.current = window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? { ...prev, closing: true } : prev));
      toastCloseTimer.current = window.setTimeout(() => {
        setToast((prev) => (prev && prev.id === id ? null : prev));
      }, 250);
    }, 2900);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("apnapan-lang");
      if (saved === "en" || saved === "hi") setLang(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === "en" ? "hi" : "en";
      try {
        window.localStorage.setItem("apnapan-lang", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthReady(true);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [p, pr, r, dr] = await Promise.all([
        listPeople(),
        listPromises(),
        listReminders(),
        listDoneReminders(),
      ]);
      setPeople(p);
      setPromises(pr);
      setReminders(r);
      setDoneReminders(dr);
    } catch {
      showToast(t.errSaveFailed, "neutral");
    } finally {
      setLoadingData(false);
    }
  }, [user, showToast, t.errSaveFailed]);

  useEffect(() => {
    if (user) {
      void refreshData();
    } else {
      setPeople([]);
      setPromises([]);
      setReminders([]);
      setDoneReminders([]);
    }
  }, [user, refreshData]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (toastCloseTimer.current) window.clearTimeout(toastCloseTimer.current);
      if (deleteTimer.current) window.clearTimeout(deleteTimer.current);
    };
  }, []);

  const peopleById = useMemo(() => {
    const map = new Map<string, Person>();
    for (const person of people) map.set(person.id, person);
    return map;
  }, [people]);

  const todayIso = isoDate(new Date());
  const tomorrowIso = addDays(1);

  const dueNowReminders = useMemo(
    () => reminders.filter((r) => r.remind_on <= todayIso),
    [reminders, todayIso],
  );
  const upcomingReminders = useMemo(
    () => reminders.filter((r) => r.remind_on > todayIso),
    [reminders, todayIso],
  );
  const openPromises = useMemo(
    () => promises.filter((p) => p.status === "open"),
    [promises],
  );
  const keptPromises = useMemo(
    () => promises.filter((p) => p.status === "done"),
    [promises],
  );

  function friendlyDate(iso: string) {
    if (iso === todayIso) return t.today;
    if (iso === tomorrowIso) return t.tomorrow;
    if (iso < todayIso) return `${t.overdue} · ${formatDay(iso, lang)}`;
    return formatDay(iso, lang);
  }

  function greeting() {
    const hour = new Date().getHours();
    if (hour < 12) return t.greetingMorning;
    if (hour < 17) return t.greetingAfternoon;
    return t.greetingEvening;
  }

  function armDelete(id: string, onConfirmed: () => Promise<void>) {
    if (confirmDeleteId === id) {
      if (deleteTimer.current) window.clearTimeout(deleteTimer.current);
      setConfirmDeleteId(null);
      void onConfirmed();
      return;
    }
    setConfirmDeleteId(id);
    if (deleteTimer.current) window.clearTimeout(deleteTimer.current);
    deleteTimer.current = window.setTimeout(() => {
      setConfirmDeleteId(null);
    }, 3200);
  }

  async function handleCompleteReminder(reminder: Reminder) {
    if (completingIds[reminder.id]) return;
    setCompletingIds((prev) => ({ ...prev, [reminder.id]: true }));
    setPulseKey((k) => k + 1);
    showToast(t.toastReminderDone, "success");

    window.setTimeout(async () => {
      try {
        await completeReminder(reminder.id);
        setReminders((prev) => prev.filter((item) => item.id !== reminder.id));
        setDoneReminders((prev) => [
          { ...reminder, status: "done", completed_at: new Date().toISOString() },
          ...prev.slice(0, 9),
        ]);
      } catch {
        showToast(t.errSaveFailed, "neutral");
      } finally {
        setCompletingIds((prev) => {
          const next = { ...prev };
          delete next[reminder.id];
          return next;
        });
      }
    }, 520);
  }

  async function handleCompletePromise(promise: PromiseRow) {
    if (completingIds[promise.id]) return;
    setCompletingIds((prev) => ({ ...prev, [promise.id]: true }));
    setPulseKey((k) => k + 1);
    showToast(t.toastPromiseKept, "warm");

    window.setTimeout(async () => {
      try {
        await completePromise(promise.id);
        const nowIso = new Date().toISOString();
        setPromises((prev) =>
          prev.map((item) =>
            item.id === promise.id ? { ...item, status: "done", completed_at: nowIso } : item,
          ),
        );
        setReminders((prev) => prev.filter((r) => r.promise_id !== promise.id));
      } catch {
        showToast(t.errSaveFailed, "neutral");
      } finally {
        setCompletingIds((prev) => {
          const next = { ...prev };
          delete next[promise.id];
          return next;
        });
      }
    }, 520);
  }

  async function handleSheetSaved(result: { mode: SheetMode; createdId?: string }) {
    setSheet(null);
    await refreshData();
    setPulseKey((k) => k + 1);

    if (result.mode === "reminder") {
      setTab("reminders");
      showToast(t.toastReminderAdded, "success");
    } else if (result.mode === "promise") {
      setTab("promises");
      showToast(t.toastPromiseAdded, "warm");
    } else {
      setTab("people");
      showToast(t.toastPersonAdded, "success");
    }

    if (result.createdId) {
      setHighlightId(result.createdId);
      window.setTimeout(() => {
        setHighlightId((current) => (current === result.createdId ? null : current));
      }, 1800);
    }
  }

  async function handleSignOut() {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4">
        <BrandMark className="h-12 w-12 anim-float" />
        <p className="text-sm font-bold text-ink/65">{t.loading}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthView lang={lang} onToggleLang={toggleLang} />
        <ToastBanner toast={toast} />
      </>
    );
  }

  const renderReminderCard = (reminder: Reminder) => {
    const person = peopleById.get(reminder.person_id);
    const isCompleting = Boolean(completingIds[reminder.id]);
    const isHighlighted = highlightId === reminder.id;
    const isLate = reminder.remind_on < todayIso;

    return (
      <article
        key={reminder.id}
        className={`relative flex items-start gap-3.5 rounded-3xl border bg-white p-4 shadow-sm transition sm:p-5 ${
          isCompleting
            ? "anim-card-complete border-moss/40"
            : isHighlighted
              ? "anim-highlight-glow border-moss/50"
              : "border-line hover:border-moss/35"
        }`}
      >
        <button
          type="button"
          onClick={() => void handleCompleteReminder(reminder)}
          aria-label={`${t.markDone}: ${reminder.title}`}
          className={`relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition ${
            isCompleting
              ? "border-leaf bg-leaf text-white anim-check-pop"
              : "border-moss/45 bg-leafsoft/40 text-transparent hover:border-leaf hover:bg-leafsoft hover:text-leaf/60"
          }`}
        >
          {isCompleting ? <SparkBurst /> : null}
          <IconCheck className={`h-5 w-5 ${isCompleting ? "anim-check-draw" : ""}`} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <KindBadge kind={reminder.kind} lang={lang} />
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isLate
                  ? "bg-claysoft text-clay"
                  : reminder.remind_on === todayIso
                    ? "bg-leaf text-white"
                    : "bg-cream text-ink/70"
              }`}
            >
              {friendlyDate(reminder.remind_on)}
            </span>
          </div>

          <h3 className="mt-2 text-base font-extrabold leading-snug text-ink">
            {reminder.title}
          </h3>

          {person ? (
            <p className="mt-1 text-sm font-semibold text-ink/65">
              {person.name} · <span className="font-medium">{relLabels[person.relation]}</span>
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() =>
            armDelete(reminder.id, async () => {
              await deleteReminder(reminder.id);
              setReminders((prev) => prev.filter((item) => item.id !== reminder.id));
              showToast(t.toastRemoved, "neutral");
            })
          }
          className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${
            confirmDeleteId === reminder.id
              ? "bg-clay text-white"
              : "text-ink/45 hover:bg-cream hover:text-clay"
          }`}
          title={confirmDeleteId === reminder.id ? t.confirmDelete : t.deleteBtn}
        >
          <IconTrash className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {confirmDeleteId === reminder.id ? t.confirmDelete : t.deleteBtn}
          </span>
        </button>
      </article>
    );
  };

  const renderPromiseCard = (promise: PromiseRow) => {
    const person = peopleById.get(promise.person_id);
    const isCompleting = Boolean(completingIds[promise.id]);
    const isHighlighted = highlightId === promise.id;

    return (
      <article
        key={promise.id}
        className={`relative flex items-start gap-3.5 rounded-3xl border bg-white p-4 shadow-sm transition sm:p-5 ${
          isCompleting
            ? "anim-card-complete border-clay/40"
            : isHighlighted
              ? "anim-highlight-glow border-clay/50"
              : "border-line hover:border-clay/35"
        }`}
      >
        <button
          type="button"
          onClick={() => void handleCompletePromise(promise)}
          aria-label={`${t.markKept}: ${promise.title}`}
          className={`relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition ${
            isCompleting
              ? "border-clay bg-clay text-white anim-check-pop"
              : "border-clay/45 bg-claysoft/45 text-transparent hover:border-clay hover:bg-claysoft hover:text-clay/65"
          }`}
        >
          {isCompleting ? <SparkBurst /> : null}
          <IconCheck className={`h-5 w-5 ${isCompleting ? "anim-check-draw" : ""}`} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-claysoft px-2.5 py-0.5 text-xs font-bold text-clay">
              <IconHeart className="h-3 w-3" />
              {lang === "en" ? "Promise" : "वादा"}
            </span>
            <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-bold text-ink/70">
              {promise.due_on ? friendlyDate(promise.due_on) : t.noDate}
            </span>
          </div>

          <h3 className="mt-2 text-base font-extrabold leading-snug text-ink">
            {promise.title}
          </h3>

          {person ? (
            <p className="mt-1 text-sm font-semibold text-ink/65">
              {person.name} · <span className="font-medium">{relLabels[person.relation]}</span>
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() =>
            armDelete(promise.id, async () => {
              await deletePromise(promise.id);
              setPromises((prev) => prev.filter((item) => item.id !== promise.id));
              setReminders((prev) => prev.filter((r) => r.promise_id !== promise.id));
              showToast(t.toastRemoved, "neutral");
            })
          }
          className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${
            confirmDeleteId === promise.id
              ? "bg-clay text-white"
              : "text-ink/45 hover:bg-cream hover:text-clay"
          }`}
          title={confirmDeleteId === promise.id ? t.confirmDelete : t.deleteBtn}
        >
          <IconTrash className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {confirmDeleteId === promise.id ? t.confirmDelete : t.deleteBtn}
          </span>
        </button>
      </article>
    );
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-line/80 bg-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark className="h-9 w-9 sm:h-10 sm:w-10" />
            <div>
              <p className="text-lg font-extrabold leading-none tracking-tight text-leaf sm:text-xl">
                {t.appName}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-clay sm:text-xs">{t.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="min-h-[40px] rounded-full border border-line bg-white/85 px-3.5 text-sm font-bold text-ink transition hover:border-moss hover:bg-white"
            >
              {t.langSwitch}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-white/85 px-3.5 text-sm font-bold text-ink/80 transition hover:border-clay/50 hover:bg-white hover:text-clay"
            >
              <IconLogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{t.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Warm greeting & quick actions */}
        <section className="rounded-3xl border border-line bg-white/95 p-5 shadow-card sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                {greeting()}
              </h1>
              <p className="mt-1 text-sm font-semibold text-ink/70 sm:text-base">
                {t.summaryLine(dueNowReminders.length, openPromises.length)}
              </p>
            </div>

            <div
              key={pulseKey}
              className={`rounded-2xl bg-leafsoft px-3.5 py-2 text-center ${
                pulseKey > 0 ? "anim-badge-pulse" : ""
              }`}
            >
              <p className="text-xl font-extrabold leading-none text-leaf">
                {dueNowReminders.length + openPromises.length}
              </p>
              <p className="mt-0.5 text-[11px] font-bold text-moss">
                {lang === "en" ? "to show up" : "बाकी"}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setSheet({ mode: "reminder" })}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-leaf px-4 text-sm font-bold text-white shadow-sm transition hover:bg-moss active:scale-[0.98]"
            >
              <IconPlus className="h-4 w-4" />
              {t.quickAddReminder}
            </button>
            <button
              type="button"
              onClick={() => setSheet({ mode: "promise" })}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-clay px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#a95122] active:scale-[0.98]"
            >
              <IconHeart className="h-4 w-4" />
              {t.quickAddPromise}
            </button>
            <button
              type="button"
              onClick={() => setSheet({ mode: "person" })}
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-line bg-cream/65 px-4 text-sm font-bold text-ink transition hover:border-moss/40 hover:bg-leafsoft/50 active:scale-[0.98]"
            >
              <IconUsers className="h-4 w-4 text-leaf" />
              {t.quickAddPerson}
            </button>
          </div>
        </section>

        {/* Tabs */}
        <nav
          className="mt-6 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-white/75 p-1.5"
          role="tablist"
        >
          {(
            [
              { id: "reminders", label: t.tabReminders, count: reminders.length, Icon: IconBell },
              { id: "promises", label: t.tabPromises, count: openPromises.length, Icon: IconHeart },
              { id: "people", label: t.tabPeople, count: people.length, Icon: IconUsers },
            ] as const
          ).map(({ id, label, count, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-bold transition sm:gap-2 ${
                  active
                    ? "bg-leaf text-white shadow-sm"
                    : "text-ink/70 hover:bg-cream/80 hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
                <span
                  className={`hidden rounded-full px-2 py-0.5 text-xs font-extrabold sm:inline-block ${
                    active ? "bg-white/20 text-white" : "bg-cream text-ink/70"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Tab content */}
        <section className="mt-5 space-y-5">
          {loadingData && people.length === 0 && reminders.length === 0 && promises.length === 0 ? (
            <div className="rounded-3xl border border-line bg-white/80 p-10 text-center text-sm font-bold text-ink/60">
              {t.loading}
            </div>
          ) : tab === "reminders" ? (
            reminders.length === 0 && doneReminders.length === 0 ? (
              <div className="anim-fade-in rounded-3xl border border-dashed border-line bg-white/80 p-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-leafsoft text-leaf">
                  <IconBell className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-ink">{t.emptyRemindersTitle}</h2>
                <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink/70">{t.emptyRemindersBody}</p>
                <button
                  type="button"
                  onClick={() => setSheet({ mode: "reminder" })}
                  className="mt-5 min-h-[48px] rounded-2xl bg-leaf px-6 text-sm font-bold text-white transition hover:bg-moss"
                >
                  + {t.quickAddReminder}
                </button>
              </div>
            ) : (
              <>
                {dueNowReminders.length > 0 ? (
                  <div className="space-y-3">
                    <h2 className="px-1 text-xs font-extrabold uppercase tracking-wider text-clay">
                      {t.dueTodayGroup} ({dueNowReminders.length})
                    </h2>
                    {dueNowReminders.map(renderReminderCard)}
                  </div>
                ) : null}

                {upcomingReminders.length > 0 ? (
                  <div className="space-y-3">
                    <h2 className="px-1 text-xs font-extrabold uppercase tracking-wider text-ink/55">
                      {t.upcomingGroup} ({upcomingReminders.length})
                    </h2>
                    {upcomingReminders.map(renderReminderCard)}
                  </div>
                ) : null}

                {reminders.length === 0 ? (
                  <div className="rounded-3xl border border-line bg-leafsoft/55 p-6 text-center">
                    <p className="text-base font-extrabold text-leaf">
                      {lang === "en" ? "All caught up for now." : "अभी के लिए सब पूरा है।"}
                    </p>
                  </div>
                ) : null}

                {doneReminders.length > 0 ? (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowDoneReminders((v) => !v)}
                      className="flex min-h-[40px] items-center gap-2 px-1 text-sm font-bold text-ink/60 hover:text-leaf"
                    >
                      <IconChevronDown
                        className={`h-4 w-4 transition-transform ${showDoneReminders ? "rotate-180" : ""}`}
                      />
                      {t.doneRecently} ({doneReminders.length})
                    </button>
                    {showDoneReminders ? (
                      <div className="mt-2 space-y-2 anim-fade-in">
                        {doneReminders.map((r) => {
                          const person = peopleById.get(r.person_id);
                          return (
                            <div
                              key={r.id}
                              className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white/65 px-4 py-3 text-sm text-ink/60"
                            >
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leafsoft text-leaf">
                                <IconCheck className="h-3.5 w-3.5" />
                              </span>
                              <span className="min-w-0 flex-1 truncate line-through">{r.title}</span>
                              {person ? <span className="shrink-0 text-xs font-bold">{person.name}</span> : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </>
            )
          ) : tab === "promises" ? (
            openPromises.length === 0 && keptPromises.length === 0 ? (
              <div className="anim-fade-in rounded-3xl border border-dashed border-line bg-white/80 p-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-claysoft text-clay">
                  <IconHeart className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-ink">{t.emptyPromisesTitle}</h2>
                <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink/70">{t.emptyPromisesBody}</p>
                <button
                  type="button"
                  onClick={() => setSheet({ mode: "promise" })}
                  className="mt-5 min-h-[48px] rounded-2xl bg-clay px-6 text-sm font-bold text-white transition hover:bg-[#a95122]"
                >
                  + {t.quickAddPromise}
                </button>
              </div>
            ) : (
              <>
                {openPromises.length > 0 ? (
                  <div className="space-y-3">
                    <h2 className="px-1 text-xs font-extrabold uppercase tracking-wider text-clay">
                      {t.openPromisesGroup} ({openPromises.length})
                    </h2>
                    {openPromises.map(renderPromiseCard)}
                  </div>
                ) : (
                  <div className="rounded-3xl border border-line bg-leafsoft/55 p-6 text-center">
                    <p className="text-base font-extrabold text-leaf">
                      {lang === "en" ? "Every promise kept so far." : "अभी तक हर वादा निभाया।"}
                    </p>
                  </div>
                )}

                {keptPromises.length > 0 ? (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowKeptPromises((v) => !v)}
                      className="flex min-h-[40px] items-center gap-2 px-1 text-sm font-bold text-ink/60 hover:text-leaf"
                    >
                      <IconChevronDown
                        className={`h-4 w-4 transition-transform ${showKeptPromises ? "rotate-180" : ""}`}
                      />
                      {t.keptPromises} ({keptPromises.length})
                    </button>
                    {showKeptPromises ? (
                      <div className="mt-2 space-y-2 anim-fade-in">
                        {keptPromises.map((p) => {
                          const person = peopleById.get(p.person_id);
                          return (
                            <div
                              key={p.id}
                              className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white/65 px-4 py-3 text-sm text-ink/60"
                            >
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-claysoft text-clay">
                                <IconCheck className="h-3.5 w-3.5" />
                              </span>
                              <span className="min-w-0 flex-1 truncate line-through">{p.title}</span>
                              {person ? <span className="shrink-0 text-xs font-bold">{person.name}</span> : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </>
            )
          ) : people.length === 0 ? (
            <div className="anim-fade-in rounded-3xl border border-dashed border-line bg-white/80 p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-leafsoft text-leaf">
                <IconUsers className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-ink">{t.emptyPeopleTitle}</h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink/70">{t.emptyPeopleBody}</p>
              <button
                type="button"
                onClick={() => setSheet({ mode: "person" })}
                className="mt-5 min-h-[48px] rounded-2xl bg-leaf px-6 text-sm font-bold text-white transition hover:bg-moss"
              >
                + {t.quickAddPerson}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {people.map((person, index) => {
                const openCount =
                  reminders.filter((r) => r.person_id === person.id).length +
                  openPromises.filter((p) => p.person_id === person.id).length;
                const isHighlighted = highlightId === person.id;
                const avatarTone =
                  index % 2 === 0 ? "bg-leafsoft text-leaf" : "bg-claysoft text-clay";

                return (
                  <article
                    key={person.id}
                    className={`rounded-3xl border bg-white p-5 shadow-sm transition ${
                      isHighlighted
                        ? "anim-highlight-glow border-moss/50"
                        : "border-line hover:border-moss/35"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${avatarTone}`}>
                          {getInitials(person.name)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-extrabold text-ink">{person.name}</h3>
                          <p className="text-xs font-bold text-ink/60">
                            {relLabels[person.relation]}
                            {openCount > 0 ? ` · ${t.openCount(openCount)}` : ""}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          armDelete(person.id, async () => {
                            await deletePerson(person.id);
                            setPeople((prev) => prev.filter((item) => item.id !== person.id));
                            setPromises((prev) => prev.filter((item) => item.person_id !== person.id));
                            setReminders((prev) => prev.filter((item) => item.person_id !== person.id));
                            setDoneReminders((prev) => prev.filter((item) => item.person_id !== person.id));
                            showToast(t.toastRemoved, "neutral");
                          })
                        }
                        className={`flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition ${
                          confirmDeleteId === person.id
                            ? "bg-clay text-white"
                            : "text-ink/40 hover:bg-cream hover:text-clay"
                        }`}
                        aria-label={confirmDeleteId === person.id ? t.confirmDelete : t.deleteBtn}
                      >
                        <IconTrash className="h-3.5 w-3.5" />
                        {confirmDeleteId === person.id ? <span>{t.confirmDelete}</span> : null}
                      </button>
                    </div>

                    {person.note ? (
                      <p className="mt-3 rounded-2xl bg-cream/65 px-3.5 py-2 text-sm text-ink/80">
                        {person.note}
                      </p>
                    ) : null}

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSheet({ mode: "reminder", personId: person.id })}
                        className="min-h-[42px] rounded-xl border border-line bg-leafsoft/55 px-3 text-xs font-bold text-leaf transition hover:bg-leafsoft"
                      >
                        + {t.remindBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSheet({ mode: "promise", personId: person.id })}
                        className="min-h-[42px] rounded-xl border border-line bg-claysoft/60 px-3 text-xs font-bold text-clay transition hover:bg-claysoft"
                      >
                        + {t.promiseBtn}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mt-12 text-center text-xs font-semibold text-ink/45">
          {t.footerNote}
        </footer>
      </main>

      {sheet ? (
        <QuickAddSheet
          mode={sheet.mode}
          userId={user.id}
          people={people}
          initialPersonId={sheet.personId}
          lang={lang}
          onClose={() => setSheet(null)}
          onSaved={handleSheetSaved}
        />
      ) : null}

      <ToastBanner toast={toast} />
    </div>
  );
}
