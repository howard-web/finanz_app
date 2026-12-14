"use client";

import { useActionState, useState } from "react";
import { categoriesFor, RECURRING_INTERVALS, type TransactionType } from "@/lib/categories";
import { useI18n } from "@/i18n/client";
import { categoryLabel } from "@/i18n/translate";
import type { FormState } from "@/lib/validation";
import { FieldError, FormMessage } from "./FormFeedback";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: {
    amount: string;
    type: TransactionType;
    category: string;
    note: string;
    interval: string;
    accountId: string;
    toAccountId: string;
  };
  accounts: { id: string; name: string }[];
  /** Wiederkehrende Umbuchung: Von/Auf-Konto statt Typ und Kategorie. */
  transfer?: boolean;
};

export function RecurringRuleForm({ action, defaults, accounts, transfer = false }: Props) {
  const { t } = useI18n();
  const [state, formAction, pending] = useActionState(action, {});
  const [type, setType] = useState<TransactionType>(defaults.type);
  const categories = categoriesFor(type);
  const v = { ...defaults, ...state.values };

  return (
    <form action={formAction} className="grid gap-4">
      {transfer && (
        <div className="grid grid-cols-2 gap-3">
          {(["accountId", "toAccountId"] as const).map((name) => (
            <div key={name}>
              <label htmlFor={name} className="field-label">
                {name === "accountId" ? t.transactionForm.fromAccount : t.transactionForm.toAccount}
              </label>
              <select id={name} name={name} key={v[name]} defaultValue={v[name]} className="field">
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
              <FieldError state={state} name={name} />
            </div>
          ))}
        </div>
      )}
      {!transfer && accounts.length > 1 && (
        <div>
          <label htmlFor="accountId" className="field-label">{t.common.account}</label>
          <select id="accountId" name="accountId" key={v.accountId} defaultValue={v.accountId} className="field">
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <FieldError state={state} name="accountId" />
        </div>
      )}
      {!transfer && accounts.length <= 1 && <input type="hidden" name="accountId" value={v.accountId} />}
      <div className="grid grid-cols-2 gap-3">
        {!transfer && (
          <div>
            <label htmlFor="type" className="field-label">{t.common.type}</label>
            <select id="type" name="type" value={type} onChange={(e) => setType(e.target.value as TransactionType)} className="field">
              <option value="EXPENSE">{t.common.expense}</option>
              <option value="INCOME">{t.common.income}</option>
            </select>
          </div>
        )}
        <div>
          <label htmlFor="interval" className="field-label">{t.common.interval}</label>
          <select id="interval" name="interval" defaultValue={v.interval} className="field">
            {RECURRING_INTERVALS.map((i) => (
              <option key={i} value={i}>{t.intervals[i]}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="amount" className="field-label">{t.common.amountEur}</label>
        <input id="amount" name="amount" inputMode="decimal" defaultValue={v.amount} className="field tabular-nums" required />
        <FieldError state={state} name="amount" />
      </div>
      {!transfer && (
        <div>
          <label htmlFor="category" className="field-label">{t.common.category}</label>
          <select
            id="category"
            name="category"
            key={`${type}-${v.category}`}
            defaultValue={categories.includes(v.category) ? v.category : categories[0]}
            className="field"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{categoryLabel(t, c)}</option>
            ))}
          </select>
          <FieldError state={state} name="category" />
        </div>
      )}
      <div>
        <label htmlFor="note" className="field-label">{t.common.note}</label>
        <input id="note" name="note" defaultValue={v.note} className="field" maxLength={500} />
      </div>
      <p className="text-xs text-ink-3">{t.recurring.editHint}</p>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? t.common.saving : t.common.save}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
