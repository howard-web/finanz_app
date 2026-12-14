import "server-only";
import { db } from "@/lib/db";
import type { Account } from "@/generated/prisma/client";

export type AccountBalance = Account & {
  /** Startguthaben, falls gesetzt. */
  opening: { cents: number; date: Date } | null;
  /** Summe der Buchungen, die in den Kontostand einfließen. */
  flowCents: number;
  /** Buchungen am/vor dem Stichtag, die ignoriert werden (im Startguthaben enthalten). */
  ignoredCount: number;
  /** Aktueller Kontostand in Cent (Startguthaben + Buchungen nach dem Stichtag). */
  balanceCents: number;
  /** Anzahl aller Buchungen und Abo-Regeln des Kontos (0 = Konto darf gelöscht werden). */
  usageCount: number;
};

const ORDER = [{ archived: "asc" as const }, { sortOrder: "asc" as const }, { createdAt: "asc" as const }];

/** Konten in Anzeigereihenfolge; archivierte nur auf Wunsch (dann am Ende). */
export function getAccounts({ includeArchived = false } = {}) {
  return db.account.findMany({ where: includeArchived ? {} : { archived: false }, orderBy: ORDER });
}

/**
 * Standardkonto für Buchungen ohne ausdrückliche Kontowahl (CSV-Import, Dividenden):
 * das erste aktive Konto. Gibt es gar keins, wird ein Girokonto angelegt.
 */
export async function getDefaultAccountId(): Promise<string> {
  const first = await db.account.findFirst({ orderBy: ORDER, select: { id: true } });
  if (first) return first.id;
  const created = await db.account.create({ data: { name: "Girokonto", kind: "CHECKING" } });
  return created.id;
}

/** Kontostand eines Kontos: Startguthaben am Ende des Stichtags + alle Buchungen danach. */
async function balanceOf(account: Account): Promise<AccountBalance> {
  const opening =
    account.openingBalanceDate != null
      ? { cents: account.openingBalanceCents, date: account.openingBalanceDate }
      : null;
  const where = { accountId: account.id, ...(opening && { date: { gt: opening.date } }) };
  const [groups, ignoredCount, txCount, ruleCount] = await Promise.all([
    db.transaction.groupBy({ by: ["type"], where, _sum: { amountCents: true } }),
    opening ? db.transaction.count({ where: { accountId: account.id, date: { lte: opening.date } } }) : 0,
    db.transaction.count({ where: { accountId: account.id } }),
    db.recurringRule.count({ where: { OR: [{ accountId: account.id }, { toAccountId: account.id }] } }),
  ]);
  let flowCents = 0;
  for (const g of groups) {
    const sum = g._sum.amountCents ?? 0;
    flowCents += g.type === "INCOME" ? sum : -sum;
  }
  return {
    ...account,
    opening,
    flowCents,
    ignoredCount,
    balanceCents: (opening?.cents ?? 0) + flowCents,
    usageCount: txCount + ruleCount,
  };
}

/** Alle Konten (auch archivierte) mit Kontostand. */
export async function getAccountBalances(): Promise<AccountBalance[]> {
  const accounts = await getAccounts({ includeArchived: true });
  return Promise.all(accounts.map(balanceOf));
}

export async function getAccountBalance(id: string): Promise<AccountBalance | null> {
  const account = await db.account.findUnique({ where: { id } });
  return account ? balanceOf(account) : null;
}

/** Summe aller Kontostände (archivierte zählen mit, z.B. falls noch ein Rest drauf ist). */
export async function getTotalBalance() {
  const accounts = await getAccountBalances();
  return { balanceCents: accounts.reduce((s, a) => s + a.balanceCents, 0), accounts };
}
