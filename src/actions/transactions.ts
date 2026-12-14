"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { TRANSFER_CATEGORY } from "@/lib/categories";
import { materializeRecurring } from "@/lib/recurring";
import { revalidateApp } from "@/lib/revalidate";
import { createTransferLegs } from "@/lib/transfers";
import { hasLocale, localizePath, DEFAULT_LOCALE } from "@/i18n/config";
import { formToObject, msg, transactionSchema, zodErrors, type FormState } from "@/lib/validation";

export async function createTransaction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formToObject(formData);
  const parsed = transactionSchema.safeParse(values);
  if (!parsed.success) return zodErrors(parsed.error, values);
  const { amount, type, category, date, note, accountId, toAccountId, isRecurring, interval } = parsed.data;
  const isTransfer = type === "TRANSFER";
  const accountError = await checkAccounts(accountId, isTransfer ? toAccountId : null);
  if (accountError) return { ok: false, values, errors: accountError };

  if (isRecurring) {
    // Regel anlegen; fällige Buchungen (inkl. der ersten) erzeugt materializeRecurring.
    await db.recurringRule.create({
      data: {
        amountCents: amount,
        type,
        category: isTransfer ? TRANSFER_CATEGORY : category,
        note,
        interval,
        startDate: date,
        nextDue: date,
        accountId,
        toAccountId: isTransfer ? toAccountId : null,
      },
    });
    await materializeRecurring();
  } else if (isTransfer) {
    await db.$transaction((tx) =>
      createTransferLegs(tx, { amountCents: amount, date, note, fromId: accountId, toId: toAccountId }),
    );
  } else {
    await db.transaction.create({ data: { amountCents: amount, type, category, date, note, accountId } });
  }

  revalidateApp();
  return {
    ok: true,
    message: msg(isRecurring ? "recurringCreated" : isTransfer ? "transferSaved" : "transactionSaved"),
    // Typ, Kategorie, Datum und Konten für die nächste Eingabe behalten
    values: {
      type: values.type,
      category: values.category ?? "",
      date: values.date,
      accountId,
      toAccountId: values.toAccountId ?? "",
      amount: "",
      note: "",
    },
  };
}

export async function updateTransaction(
  lang: string,
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = formToObject(formData);
  const parsed = transactionSchema.safeParse(values);
  if (!parsed.success) return zodErrors(parsed.error, values);
  const { amount, type, category, date, note, accountId, toAccountId } = parsed.data;
  const current = await db.transaction.findUniqueOrThrow({ where: { id } });
  const isTransfer = current.transferId !== null;
  // Umbuchung bleibt Umbuchung, Einnahme/Ausgabe bleibt Einnahme/Ausgabe
  if (isTransfer !== (type === "TRANSFER")) return { ok: false, values, message: msg("invalid") };
  const accountError = await checkAccounts(accountId, isTransfer ? toAccountId : null);
  if (accountError) return { ok: false, values, errors: accountError };

  if (isTransfer) {
    const common = { amountCents: amount, date, note };
    await db.$transaction([
      db.transaction.updateMany({
        where: { transferId: current.transferId, type: "EXPENSE" },
        data: { ...common, accountId },
      }),
      db.transaction.updateMany({
        where: { transferId: current.transferId, type: "INCOME" },
        data: { ...common, accountId: toAccountId },
      }),
    ]);
  } else {
    await db.transaction.update({
      where: { id },
      data: { amountCents: amount, type, category, date, note, accountId },
    });
  }
  revalidateApp();
  const l = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  redirect(localizePath(l, `/transactions?month=${date.toISOString().slice(0, 7)}`));
}

/** Löscht die Buchung; bei einer Umbuchung beide Hälften. */
export async function deleteTransaction(id: string): Promise<void> {
  const tx = await db.transaction.findUnique({ where: { id }, select: { transferId: true } });
  if (tx?.transferId) await db.transaction.deleteMany({ where: { transferId: tx.transferId } });
  else if (tx) await db.transaction.delete({ where: { id } });
  revalidateApp();
}

/** Prüft, ob die Konten existieren; liefert Feldfehler oder null. */
async function checkAccounts(accountId: string, toAccountId: string | null) {
  const ids = toAccountId ? [accountId, toAccountId] : [accountId];
  const found = await db.account.count({ where: { id: { in: ids } } });
  if (found === ids.length) return null;
  return toAccountId ? { toAccountId: [msg("accountMissing")] } : { accountId: [msg("accountMissing")] };
}
