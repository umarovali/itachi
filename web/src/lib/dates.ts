// Даты на языке сайта. В некоторых браузерах нет казахских названий месяцев (выходит «2026 M12 3»),
// поэтому для такого случая месяц подставляется из своего списка.

const KK_MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];

const pad = (n: number) => String(n).padStart(2, "0");

function browserHasMonths(locale: string): boolean {
  return !/M\d/.test(new Date(2026, 11, 3).toLocaleDateString(locale, { month: "long" }));
}

/** «3 декабря 2026 г.»; with time: «03 декабря 2026 г., 14:05» */
export function formatDate(d: Date, locale: string, withTime = false): string {
  if (locale.startsWith("kk") && !browserHasMonths(locale)) {
    const day = `${withTime ? pad(d.getDate()) : d.getDate()} ${KK_MONTHS[d.getMonth()]} ${d.getFullYear()} ж.`;
    return withTime ? `${day}, ${pad(d.getHours())}:${pad(d.getMinutes())}` : day;
  }
  return withTime
    ? d.toLocaleString(locale, { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
}
