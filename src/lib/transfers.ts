import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { TRANSFER_CATEGORY } from "@/lib/categories";

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

/**
 * Legt eine Umbuchung als zwei verknüpfte Buchungen an: Abgang (EXPENSE) auf dem
 * Quellkonto und Zugang (INCOME) auf dem Zielkonto, beide mit derselben transferId.
 * Eine Abo-Regel hängt nur am Abgang (Unique-Constraint recurringRuleId+date).
 */
export async function createTransferLegs(
  tx: Tx,
  t: { amountCents: number; date: Date; note: string | null; fromId: string; toId: string; recurringRuleId?: string },
) {
  const transferId = randomUUID();
  const base = { amountCents: t.amountCents, date: t.date, note: t.note, category: TRANSFER_CATEGORY, transferId };
  await tx.transaction.create({
    data: { ...base, type: "EXPENSE", accountId: t.fromId, recurringRuleId: t.recurringRuleId },
  });
  await tx.transaction.create({ data: { ...base, type: "INCOME", accountId: t.toId } });
}

/** Beide Hälften einer Umbuchung: { out: Abgang, in: Zugang }. */
export async function getTransferLegs(transferId: string) {
  const legs = await db.transaction.findMany({ where: { transferId } });
  return { out: legs.find((l) => l.type === "EXPENSE"), in: legs.find((l) => l.type === "INCOME") };
}

/** Quell- und Zielkonto-Namen je transferId (für Listen). */
export async function getTransferRoutes(transferIds: string[]) {
  const legs = await db.transaction.findMany({
    where: { transferId: { in: transferIds } },
    select: { transferId: true, type: true, account: { select: { name: true } } },
  });
  const routes = new Map<string, { from: string; to: string }>();
  for (const l of legs) {
    const r = routes.get(l.transferId!) ?? { from: "", to: "" };
    if (l.type === "EXPENSE") r.from = l.account.name;
    else r.to = l.account.name;
    routes.set(l.transferId!, r);
  }
  return routes;
}
