export function isoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

export function thisWeekend() {
  const date = new Date();
  const day = date.getDay();
  const untilSaturday = day === 6 ? 0 : (6 - day + 7) % 7;
  date.setDate(date.getDate() + untilSaturday);
  return isoDate(date);
}

export function formatDay(iso: string, lang: "en" | "hi") {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  return date.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
  });
}

export function formatTime(hhmm: string, lang: "en" | "hi") {
  const [hours, minutes] = hhmm.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return hhmm;
  const date = new Date(2026, 0, 1, hours, minutes);
  return date.toLocaleTimeString(lang === "hi" ? "hi-IN" : "en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
