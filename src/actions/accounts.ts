"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { todayUTC } from "@/lib/dates";
import { revalidateApp } from "@/lib/revalidate";
import { hasLocale, localizePath, DEFAULT_LOCALE } from "@/i18n/config";
import { accountSchema, formToObject, msg, zodErrors, type FormState } from "@/lib/validation";

function parseAccount(formData: FormData) {
  const values = formToObject(formData);
  const parsed = accountSchema.safeParse(values);
  if (!parsed.success) return { error: zodErrors(parsed.error, values) };
  const { name, kind, openingAmount, openingDate } = parsed.data;
  if (openingDate && openingDate > todayUTC()) {
    return { error: { ok: false, values, errors: { openingDate: [msg("dateInFuture")] } } satisfies FormState };
  }
  const data = {
    name,
    kind,
    // Ohne Betrag kein Startguthaben: Kontostand = Summe aller Buchungen
    openingBalanceCents: openingAmount ?? 0,
    openingBalanceDate: openingAmount === null ? null : openingDate,
  };
  return { data, values };
}

export async function createAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = parseAccount(formData);
  if ("error" in result) return result.error!;
  const last = await db.account.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  await db.account.create({ data: { ...result.data, sortOrder: (last?.sortOrder ?? 0) + 1 } });
  revalidateApp();
  return {
    ok: true,
    message: msg("accountCreated", { name: result.data.name }),
    values: { name: "", kind: result.values.kind, openingAmount: "", openingDate: result.values.openingDate },
  };
}

export async function updateAccount(lang: string, id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const result = parseAccount(formData);
  if ("error" in result) return result.error!;
  await db.account.update({ where: { id }, data: result.data });
  revalidateApp();
  const l = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  redirect(localizePath(l, "/accounts"));
}

/** Archivieren/Reaktivieren. Das letzte aktive Konto kann nicht archiviert werden. */
export async function setAccountArchived(id: string, archived: boolean): Promise<void> {
  if (archived) {
    const active = await db.account.count({ where: { archived: false, id: { not: id } } });
    if (active === 0) return;
  }
  await db.account.update({ where: { id }, data: { archived } });
  revalidateApp();
}

/** Löschen nur für Konten ohne Buchungen und Abos, und nie das letzte Konto. */
export async function deleteAccount(lang: string, id: string): Promise<void> {
  const [tx, rules, others] = await Promise.all([
    db.transaction.count({ where: { accountId: id } }),
    db.recurringRule.count({ where: { OR: [{ accountId: id }, { toAccountId: id }] } }),
    db.account.count({ where: { id: { not: id } } }),
  ]);
  if (tx === 0 && rules === 0 && others > 0) {
    await db.account.delete({ where: { id } });
    revalidateApp();
  }
  const l = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  redirect(localizePath(l, "/accounts"));
}
