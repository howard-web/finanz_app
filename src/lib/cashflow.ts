import "server-only";
import { db } from "@/lib/db";
import { monthRange } from "@/lib/dates";
import { INTERVALS_PER_YEAR, type RecurringInterval } from "@/lib/categories";

/** Einnahmen/Ausgaben eines Monats ohne Umbuchungen; optional nur für ein Konto. */
export async function getMonthTotals(month: string, accountId?: string | null) {
  const { start, end } = monthRange(month);
  const groups = await db.transaction.groupBy({
    by: ["type"],
    where: { date: { gte: start, lt: end }, transferId: null, ...(accountId && { accountId }) },
    _sum: { amountCents: true },
  });
  const income = groups.find((g) => g.type === "INCOME")?._sum.amountCents ?? 0;
  const expense = groups.find((g) => g.type === "EXPENSE")?._sum.amountCents ?? 0;
  return { income, expense, net: income - expense };
}

export async function getExpensesByCategory(month: string) {
  const { start, end } = monthRange(month);
  const groups = await db.transaction.groupBy({
    by: ["category"],
    where: { type: "EXPENSE", date: { gte: start, lt: end }, transferId: null },
    _sum: { amountCents: true },
  });
  return groups
    .map((g) => ({ category: g.category, cents: g._sum.amountCents ?? 0 }))
    .filter((g) => g.cents > 0)
    .sort((a, b) => b.cents - a.cents);
}

/** Monatliche Fixkosten aus aktiven Abo-Regeln (andere Intervalle anteilig umgerechnet, z.B. wöchentlich ×52/12). */
export async function getMonthlyFixedCostsCents(): Promise<number> {
  const rules = await db.recurringRule.findMany({ where: { active: true, type: "EXPENSE" } });
  return Math.round(
    rules.reduce(
      (s, r) => s + (r.amountCents * (INTERVALS_PER_YEAR[r.interval as RecurringInterval] ?? 12)) / 12,
      0,
    ),
  );
}
