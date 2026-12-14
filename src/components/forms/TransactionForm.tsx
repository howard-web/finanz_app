"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { categoriesFor, RECURRING_INTERVALS, type TransactionType } from "@/lib/categories";
import { useI18n } from "@/i18n/client";
import { categoryLabel } from "@/i18n/translate";
import type { FormState } from "@/lib/validation";
import { FieldError, FormMessage } from "./FormFeedback";

type Values = {
  amount: string;
  type: TransactionType;
  category: string;
  date: string;
  note: string;
  accountId: string;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: Values;
  /** Wählbare Konten; bei nur einem Konto wird kein Auswahlfeld angezeigt. */
  accounts: { id: string; name: string }[];
  /** Wiederkehrend-Option anzeigen (nur beim Anlegen). */
  allowRecurring?: boolean;
  submitLabel?: string;
  /** Vorgaben für ein neues Formular nach erfolgreichem Speichern. */
  resetOnSuccess?: boolean;
};

export function TransactionForm({
  action,
  defaults,
  accounts,
  allowRecurring = false,
  submitLabel,
  resetOnSuccess = false,
}: Props) {
  const { t } = useI18n();
  const [state, formAction, pending] = useActionState(action, {});
  const [type, setType] = useState<TransactionType>(defaults.type);
  // Checkbox-Zustand gilt nur für den aktuellen Action-State; danach zählt der
  // vom Server zurückgegebene Wert (bei Fehler erhalten, nach Erfolg leer).
  const [override, setOverride] = useState<{ state: FormState; on: boolean } | null>(null);
  const recurring = override?.state === state ? override.on : state.values?.isRecurring === "on";
  const formRef = useRef<HTMLFormElement>(null);
  const categories = categoriesFor(type);
  // Nach einer Action setzt React das Formular auf defaultValue zurück, daher
  // kommen die zuletzt eingegebenen Werte aus dem Action-State.
  const v = { ...defaults, ...state.values };

  useEffect(() => {
    if (state.ok && resetOnSuccess) {
      (formRef.current?.elements.namedItem("amount") as HTMLInputElement | null)?.focus();
    }
  }, [state, resetOnSuccess]);

  return (
    <form ref={formRef} action={formAction} className="grid gap-4">
      <fieldset>
        <legend className="field-label">{t.common.type}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["EXPENSE", "INCOME"] as const).map((kind) => (
            <label
              key={kind}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-medium ${
                type === kind
                  ? kind === "INCOME"
                    ? "border-pos bg-pos-soft text-pos"
                    : "border-neg bg-neg-soft text-neg"
                  : "border-line-strong text-ink-2 hover:bg-surface-2"
              }`}
            >
              <input
                type="radio"
                name="type"
                value={kind}
                checked={type === kind}
                onChange={() => setType(kind)}
                className="sr-only"
              />
              {kind === "INCOME" ? t.common.income : t.common.expense}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="amount" className="field-label">
            {t.common.amountEur}
          </label>
          <input
            id="amount"
            name="amount"
            inputMode="decimal"
            placeholder={t.common.amountPlaceholder}
            defaultValue={v.amount}
            className="field tabular-nums"
            required
          />
          <FieldError state={state} name="amount" />
        </div>
        <div>
          <label htmlFor="date" className="field-label">
            {recurring ? t.transactionForm.firstBookingOn : t.common.date}
          </label>
          <input id="date" name="date" type="date" defaultValue={v.date} className="field" required />
          <FieldError state={state} name="date" />
        </div>
      </div>

      {accounts.length > 1 ? (
        <div>
          <label htmlFor="accountId" className="field-label">
            {t.common.account}
          </label>
          <select id="accountId" name="accountId" key={v.accountId} defaultValue={v.accountId} className="field">
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <FieldError state={state} name="accountId" />
        </div>
      ) : (
        <input type="hidden" name="accountId" value={v.accountId} />
      )}

      <div>
        <label htmlFor="category" className="field-label">
          {t.common.category}
        </label>
        <select
          id="category"
          name="category"
          key={`${type}-${v.category}`}
          defaultValue={categories.includes(v.category) ? v.category : categories[0]}
          className="field"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {categoryLabel(t, c)}
            </option>
          ))}
        </select>
        <FieldError state={state} name="category" />
      </div>

      <div>
        <label htmlFor="note" className="field-label">
          {t.common.note} <span className="font-normal text-ink-4">{t.common.optional}</span>
        </label>
        <input id="note" name="note" defaultValue={v.note} className="field" maxLength={500} />
        <FieldError state={state} name="note" />
      </div>

      {allowRecurring && (
        <div className="rounded-lg bg-surface-2 p-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              name="isRecurring"
              checked={recurring}
              onChange={(e) => setOverride({ state, on: e.target.checked })}
              className="size-4"
            />
            {t.transactionForm.recurring}
          </label>
          {recurring && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <span className="text-ink-2">{t.transactionForm.intervalLabel}</span>
              <select name="interval" defaultValue={state.values?.interval ?? "MONTHLY"} className="field w-auto py-1">
                {RECURRING_INTERVALS.map((i) => (
                  <option key={i} value={i}>
                    {t.intervals[i]}
                  </option>
                ))}
              </select>
            </div>
          )}
          {recurring && (
            <p className="mt-2 text-xs text-ink-3">
              {t.transactionForm.recurringHint}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? t.common.saving : (submitLabel ?? t.common.save)}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
