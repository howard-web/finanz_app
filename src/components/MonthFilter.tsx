import Link from "next/link";
import { currentMonth, shiftMonth } from "@/lib/dates";
import { getI18n } from "@/i18n/server";

/**
 * Monatsauswahl; `basePath` ohne Sprachpräfix, z.B. "/transactions".
 * `query` sind weitere Parameter, die beim Monatswechsel erhalten bleiben (z.B. ein Filter).
 */
export async function MonthFilter({
  month,
  basePath,
  query = "",
}: {
  month: string;
  basePath: string;
  query?: string;
}) {
  const { t, fmt, href } = await getI18n();
  const base = href(basePath);
  const extra = query ? `&${query}` : "";
  const isCurrent = month === currentMonth();
  return (
    <div className="flex items-center gap-1">
      <Link href={`${base}?month=${shiftMonth(month, -1)}${extra}`} className="btn-secondary px-3" aria-label={t.common.prevMonth}>
        ←
      </Link>
      <span className="min-w-36 text-center text-sm font-medium whitespace-nowrap">{fmt.month(month)}</span>
      <Link href={`${base}?month=${shiftMonth(month, 1)}${extra}`} className="btn-secondary px-3" aria-label={t.common.nextMonth}>
        →
      </Link>
      {!isCurrent && (
        <Link href={query ? `${base}?${query}` : base} className="btn-ghost ml-1">
          {t.common.today}
        </Link>
      )}
    </div>
  );
}
