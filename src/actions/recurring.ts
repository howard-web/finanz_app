"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nextOccurrenceAfterToday } from "@/lib/recurring";
import { revalidateApp } from "@/lib/revalidate";
import { DEFAULT_LOCALE, hasLocale, localizePath } from "@/i18n/config";
import {
  formToObject,
  recurringRuleUpdateSchema,
  transferRuleUpdateSchema,
  zodErrors,
  type FormState,
} from "@/lib/validation";

export async function updateRecurringRule(
  lang: string,
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = formToObject(formData);
  const rule = await db.recurringRule.findUniqueOrThrow({ where: { id } });
  let data: Parameters<typeof db.recurringRule.update>[0]["data"];
  let interval: string;

  if (rule.type === "TRANSFER") {
    // Wiederkehrende Umbuchung: Typ und Kategorie bleiben, Konten sind änderbar.
    const parsed = transferRuleUpdateSchema.safeParse(values);
    if (!parsed.success) return zodErrors(parsed.error, values);
    const { amount, note, accountId, toAccountId } = parsed.data;
    interval = parsed.data.interval;
    data = { amountCents: amount, note, interval, accountId, toAccountId };
  } else {
    const parsed = recurringRuleUpdateSchema.safeParse(values);
    if (!parsed.success) return zodErrors(parsed.error, values);
    const { amount, type, category, note } = parsed.data;
    interval = parsed.data.interval;
    data = { amountCents: amount, type, category, note, interval };
  }
  // Intervallwechsel: nächster Termin neu berechnen, damit nichts nachgebucht wird.
  if (interval !== rule.interval) {
    data.nextDue = nextOccurrenceAfterToday({ startDate: rule.startDate, interval });
  }
  await db.recurringRule.update({ where: { id }, data });

  revalidateApp();
  redirect(localizePath(hasLocale(lang) ? lang : DEFAULT_LOCALE, "/recurring"));
}

export async function toggleRecurringRule(id: string): Promise<void> {
  const rule = await db.recurringRule.findUniqueOrThrow({ where: { id } });
  await db.recurringRule.update({
    where: { id },
    data: rule.active
      ? { active: false }
      : // Beim Fortsetzen werden verpasste Termine nicht nachgebucht.
        { active: true, nextDue: nextOccurrenceAfterToday(rule) },
  });
  revalidateApp();
}

/** Löscht die Regel. Bereits gebuchte Transaktionen bleiben erhalten. */
export async function deleteRecurringRule(id: string): Promise<void> {
  await db.recurringRule.delete({ where: { id } });
  revalidateApp();
}
