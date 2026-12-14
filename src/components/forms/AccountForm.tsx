"use client";

import { useActionState, useState } from "react";
import { ACCOUNT_KINDS, DEBT_ACCOUNT_KINDS, type AccountKind } from "@/lib/categories";
import { useI18n } from "@/i18n/client";
import type { FormState } from "@/lib/validation";
import { FieldError, FormMessage } from "./FormFeedback";

type Values = { name: string; kind: AccountKind; openingAmount: string; openingDate: string };

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: Values;
  maxDate: string;
  submitLabel?: string;
};

export function AccountForm({ action, defaults, maxDate, submitLabel }: Props) {
  const { t } = useI18n();
  const a = t.accounts;
  const [state, formAction, pending] = useActionState(action, {});
  const v = { ...defaults, ...state.values } as Values;
  // Art steuert nur den Hinweistext; nach einer Action gilt der Wert vom Server.
  const [kindOverride, setKindOverride] = useState<{ state: FormState; kind: AccountKind } | null>(null);
  const kind = kindOverride?.state === state ? kindOverride.kind : v.kind;

  return (
    <form action={formAction} className="grid gap-4">
      <div>
        <label htmlFor="name" className="field-label">{a.name}</label>
        <input id="name" name="name" defaultValue={v.name} placeholder={a.namePlaceholder} className="field" maxLength={60} required />
        <FieldError state={state} name="name" />
      </div>
      <div>
        <label htmlFor="kind" className="field-label">{a.kind}</label>
        <select
          id="kind"
          name="kind"
          key={v.kind}
          defaultValue={v.kind}
          onChange={(e) => setKindOverride({ state, kind: e.target.value as AccountKind })}
          className="field"
        >
          {ACCOUNT_KINDS.map((k) => (
            <option key={k} value={k}>{a.kinds[k]}</option>
          ))}
        </select>
        <FieldError state={state} name="kind" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="openingAmount" className="field-label">
            {a.openingAmount} <span className="font-normal text-ink-4">{t.common.optional}</span>
          </label>
          <input id="openingAmount" name="openingAmount" inputMode="decimal" placeholder={a.openingAmountPlaceholder} defaultValue={v.openingAmount} className="field tabular-nums" />
          <FieldError state={state} name="openingAmount" />
        </div>
        <div>
          <label htmlFor="openingDate" className="field-label">{a.openingDate}</label>
          <input id="openingDate" name="openingDate" type="date" max={maxDate} defaultValue={v.openingDate} className="field" />
          <FieldError state={state} name="openingDate" />
        </div>
      </div>
      <p className="text-xs text-ink-3">
        {a.openingHint} {DEBT_ACCOUNT_KINDS.includes(kind) ? a.openingHintDebt : a.openingHintOverdraft}
      </p>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? t.common.saving : (submitLabel ?? t.common.save)}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
