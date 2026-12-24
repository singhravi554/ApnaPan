"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  IconCalendar,
  IconGift,
  IconHome,
  IconMessage,
  IconPhone,
  IconX,
} from "@/components/Icons";
import { addPerson, addPromise, addReminder } from "@/lib/data";
import { addDays, thisWeekend } from "@/lib/dates";
import { COPY, KIND_LABELS, RELATION_LABELS, type Lang } from "@/lib/i18n";
import type { Kind, Person, Relation } from "@/lib/types";

export type SheetMode = "reminder" | "promise" | "person";

type QuickAddSheetProps = {
  mode: SheetMode;
  userId: string;
  people: Person[];
  initialPersonId?: string;
  lang: Lang;
  onClose: () => void;
  onSaved: (result: { mode: SheetMode; createdId?: string }) => Promise<void> | void;
};

const RELATIONS: Relation[] = ["family", "friend", "partner", "relative", "other"];
const KINDS: Kind[] = ["call", "visit", "message", "occasion"];

function KindIcon({ kind }: { kind: Kind }) {
  if (kind === "call") return <IconPhone className="h-4 w-4" />;
  if (kind === "visit") return <IconHome className="h-4 w-4" />;
  if (kind === "message") return <IconMessage className="h-4 w-4" />;
  return <IconGift className="h-4 w-4" />;
}

export default function QuickAddSheet({
  mode,
  userId,
  people,
  initialPersonId,
  lang,
  onClose,
  onSaved,
}: QuickAddSheetProps) {
  const t = COPY[lang];
  const relLabels = RELATION_LABELS[lang];
  const kindLabels = KIND_LABELS[lang];

  const [useNewPerson, setUseNewPerson] = useState(
    mode === "person" || people.length === 0,
  );
  const [personId, setPersonId] = useState(
    initialPersonId || people[0]?.id || "",
  );
  const [personName, setPersonName] = useState("");
  const [relation, setRelation] = useState<Relation>("family");
  const [note, setNote] = useState("");
  const [kind, setKind] = useState<Kind>("call");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(mode === "reminder" ? addDays(0) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const dateChips = [
    { label: t.today, value: addDays(0) },
    { label: t.tomorrow, value: addDays(1) },
    { label: t.thisWeekend, value: thisWeekend() },
    { label: t.nextWeek, value: addDays(7) },
  ];

  const sheetTitle =
    mode === "reminder"
      ? t.sheetTitleReminder
      : mode === "promise"
        ? t.sheetTitlePromise
        : t.sheetTitlePerson;

  const submitLabel =
    mode === "reminder"
      ? t.saveReminder
      : mode === "promise"
        ? t.savePromise
        : t.savePerson;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    let targetPersonId = personId;
    if (mode === "person" || useNewPerson) {
      if (!personName.trim()) {
        setError(t.errNameRequired);
        return;
      }
    } else if (!targetPersonId) {
      setError(t.errPersonRequired);
      return;
    }

    if (mode !== "person" && !title.trim()) {
      setError(t.errTitleRequired);
      return;
    }

    if (mode === "reminder" && !date) {
      setError(t.errDateRequired);
      return;
    }

    setBusy(true);
    try {
      if (mode === "person" || useNewPerson) {
        const created = await addPerson(userId, personName, relation, note);
        targetPersonId = created.id;
        if (mode === "person") {
          await onSaved({ mode, createdId: created.id });
          return;
        }
      }

      if (mode === "reminder") {
        const created = await addReminder(userId, {
          personId: targetPersonId,
          title,
          kind,
          remindOn: date,
        });
        await onSaved({ mode, createdId: created.id });
        return;
      }

      const promise = await addPromise(userId, targetPersonId, title, date || undefined);
      if (date) {
        await addReminder(userId, {
          personId: targetPersonId,
          title,
          kind: "occasion",
          remindOn: date,
          promiseId: promise.id,
        });
      }
      await onSaved({ mode, createdId: promise.id });
    } catch {
      setError(t.errSaveFailed);
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 anim-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-white p-6 shadow-card sm:rounded-3xl sm:p-7 anim-sheet-up">
        <div className="flex items-center justify-between gap-4">
          <h2 id="quick-add-title" className="text-xl font-extrabold text-leaf">
            {sheetTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-cream/60 text-ink/75 transition hover:bg-cream hover:text-ink"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Reminder type selector */}
          {mode === "reminder" ? (
            <div>
              <span className="block text-sm font-bold text-ink">{t.kindLabel}</span>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {KINDS.map((k) => {
                  const active = kind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setKind(k)}
                      className={`flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border px-3 text-sm font-bold transition ${
                        active
                          ? "border-leaf bg-leaf text-white shadow-sm"
                          : "border-line bg-cream/40 text-ink/80 hover:border-moss/50 hover:bg-leafsoft/50"
                      }`}
                    >
                      <KindIcon kind={k} />
                      <span>{kindLabels[k]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Person picker or inline creation */}
          {mode !== "person" ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-ink">{t.whoLabel}</span>
                {people.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setUseNewPerson((v) => !v)}
                    className="rounded-full px-3 py-1 text-xs font-bold text-clay transition hover:bg-claysoft"
                  >
                    {useNewPerson ? t.chooseExisting : `+ ${t.addNewInline}`}
                  </button>
                ) : null}
              </div>

              {!useNewPerson && people.length > 0 ? (
                <select
                  aria-label={t.whoLabel}
                  value={personId}
                  onChange={(e) => setPersonId(e.target.value)}
                  className="mt-2 min-h-[50px] w-full rounded-2xl border border-line bg-cream/40 px-4 text-base font-semibold text-ink outline-none transition focus:border-moss focus:bg-white focus:ring-2 focus:ring-leafsoft"
                >
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} ({relLabels[person.relation]})
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          ) : null}

          {/* New person fields */}
          {mode === "person" || useNewPerson ? (
            <div className="space-y-4 rounded-2xl border border-line bg-cream/45 p-4">
              <div>
                <label htmlFor="person-name" className="block text-sm font-bold text-ink">
                  {t.personNameLabel}
                </label>
                <input
                  id="person-name"
                  type="text"
                  autoFocus={mode === "person"}
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder={t.personNamePlaceholder}
                  className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-line bg-white px-4 text-base text-ink outline-none transition placeholder:text-ink/40 focus:border-moss focus:ring-2 focus:ring-leafsoft"
                />
              </div>

              <div>
                <span className="block text-sm font-bold text-ink">{t.relationLabel}</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {RELATIONS.map((rel) => {
                    const active = relation === rel;
                    return (
                      <button
                        key={rel}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setRelation(rel)}
                        className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold transition ${
                          active
                            ? "border-clay bg-clay text-white"
                            : "border-line bg-white text-ink/80 hover:border-clay/50 hover:bg-claysoft/60"
                        }`}
                      >
                        {relLabels[rel]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {mode === "person" ? (
                <div>
                  <label htmlFor="person-note" className="block text-sm font-bold text-ink">
                    {t.noteLabel}
                  </label>
                  <input
                    id="person-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t.notePlaceholder}
                    className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-line bg-white px-4 text-base text-ink outline-none transition placeholder:text-ink/40 focus:border-moss focus:ring-2 focus:ring-leafsoft"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Title for reminder or promise */}
          {mode !== "person" ? (
            <div>
              <label htmlFor="item-title" className="block text-sm font-bold text-ink">
                {mode === "reminder" ? t.reminderTitleLabel : t.promiseTitleLabel}
              </label>
              <input
                id="item-title"
                type="text"
                autoFocus={!useNewPerson}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  mode === "reminder"
                    ? t.reminderTitlePlaceholder
                    : t.promiseTitlePlaceholder
                }
                className="mt-1.5 min-h-[50px] w-full rounded-2xl border border-line bg-cream/40 px-4 text-base text-ink outline-none transition placeholder:text-ink/40 focus:border-moss focus:bg-white focus:ring-2 focus:ring-leafsoft"
              />
            </div>
          ) : null}

          {/* Date chips & custom picker */}
          {mode !== "person" ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="item-date" className="flex items-center gap-1.5 text-sm font-bold text-ink">
                  <IconCalendar className="h-4 w-4 text-leaf" />
                  {mode === "reminder" ? t.whenLabel : t.dueLabel}
                </label>
                {mode === "promise" && date ? (
                  <button
                    type="button"
                    onClick={() => setDate("")}
                    className="text-xs font-bold text-ink/60 hover:text-clay"
                  >
                    {t.clearDate}
                  </button>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap gap-2">
                {dateChips.map((chip) => {
                  const active = date === chip.value;
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDate(chip.value)}
                      className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold transition ${
                        active
                          ? "border-leaf bg-leafsoft text-leaf"
                          : "border-line bg-white text-ink/75 hover:border-moss/40"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <input
                id="item-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-2.5 min-h-[48px] w-full rounded-2xl border border-line bg-cream/40 px-4 text-base font-medium text-ink outline-none transition focus:border-moss focus:bg-white focus:ring-2 focus:ring-leafsoft"
              />
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-2xl border border-clay/30 bg-claysoft px-4 py-3 text-sm font-semibold text-clay"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-2xl border border-line bg-white px-5 text-sm font-bold text-ink/80 transition hover:bg-cream"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={busy}
              className={`min-h-[50px] rounded-2xl px-6 text-base font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60 ${
                mode === "promise"
                  ? "bg-clay hover:bg-[#a95122]"
                  : "bg-leaf hover:bg-moss"
              }`}
            >
              {busy ? t.saving : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
