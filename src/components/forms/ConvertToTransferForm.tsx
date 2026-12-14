"use client";

import { useActionState } from "react";
import { useI18n } from "@/i18n/client";
import type { FormState } from "@/lib/validation";
import { FieldError, FormMessage } from "./FormFeedback";

/** Ausgaben-Regel in eine wiederkehrende Umbuchung umwandeln (Zielkonto wählen). */
export function ConvertToTransferForm({
  action,
  accounts,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  accounts: { id: string; name: string }[];
}) {
  const { t } = useI18n();
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="grid gap-3">
      <div>
        <label htmlFor="convertTo" className="field-label">{t.transactionForm.toAccount}</label>
        <select id="convertTo" name="toAccountId" className="field" defaultValue={accounts[0]?.id}>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        <FieldError state={state} name="toAccountId" />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-secondary" disabled={pending}>
          {pending ? t.common.saving : t.recurring.convertButton}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
