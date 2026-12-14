import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createAccount } from "@/actions/accounts";
import { AccountForm } from "@/components/forms/AccountForm";
import { EmptyState, PageHeader, Skeleton, signedClass } from "@/components/ui";
import { getI18n } from "@/i18n/server";
import { tf } from "@/i18n/translate";
import { getTotalBalance } from "@/lib/accounts";
import type { AccountKind } from "@/lib/categories";
import { toDateInput, todayUTC } from "@/lib/dates";
import { materializeRecurring } from "@/lib/recurring";

export default async function AccountsPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader title={t.accounts.title} subtitle={t.accounts.subtitle} />
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <section className="card h-fit">
          <h2 className="mb-4 font-semibold">{t.accounts.newAccount}</h2>
          <Suspense fallback={<Skeleton className="h-96" />}>
            <NewAccountForm submitLabel={t.common.add} />
          </Suspense>
        </section>
        <Suspense fallback={<Skeleton className="h-96" />}>
          <AccountList />
        </Suspense>
      </div>
    </>
  );
}

async function NewAccountForm({ submitLabel }: { submitLabel: string }) {
  await connection(); // "heute" muss pro Request berechnet werden
  const today = toDateInput(todayUTC());
  return (
    <AccountForm
      action={createAccount}
      maxDate={today}
      submitLabel={submitLabel}
      defaults={{ name: "", kind: "CHECKING", openingAmount: "", openingDate: today }}
    />
  );
}

async function AccountList() {
  await connection();
  const { t, fmt, href } = await getI18n();
  const a = t.accounts;
  await materializeRecurring();
  const { balanceCents, accounts } = await getTotalBalance();
  if (accounts.length === 0) return <EmptyState>{a.empty}</EmptyState>;

  return (
    <section className="card p-2">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-line">
            <tr>
              <th className="th-cell">{a.name}</th>
              <th className="th-cell">{a.kind}</th>
              <th className="th-cell">{a.openingShort}</th>
              <th className="th-cell text-right">{a.balance}</th>
              <th className="th-cell" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {accounts.map((acc) => (
              <tr key={acc.id} className={`hover:bg-surface-2 ${acc.archived ? "text-ink-3" : ""}`}>
                <td className="td-cell font-medium">
                  {acc.name}
                  {acc.archived && (
                    <span className="ml-2 rounded bg-surface-3 px-1.5 py-0.5 text-[0.625rem] font-medium text-ink-3">{a.archivedBadge}</span>
                  )}
                </td>
                <td className="td-cell text-ink-2">{a.kinds[acc.kind as AccountKind] ?? acc.kind}</td>
                <td className="td-cell text-xs text-ink-3 tabular-nums">
                  {acc.opening
                    ? tf(a.openingOnShort, { amount: fmt.cents(acc.opening.cents), date: fmt.date(acc.opening.date) })
                    : a.noOpening}
                </td>
                <td className={`td-cell text-right font-medium whitespace-nowrap tabular-nums ${signedClass(acc.balanceCents)}`}>
                  {fmt.cents(acc.balanceCents)}
                </td>
                <td className="td-cell text-right">
                  <Link href={href(`/accounts/${acc.id}/edit`)} className="btn-ghost">{t.common.edit}</Link>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-line">
            <tr>
              <td className="td-cell font-semibold" colSpan={3}>{a.total}</td>
              <td className={`td-cell text-right font-semibold whitespace-nowrap tabular-nums ${signedClass(balanceCents)}`}>
                {fmt.cents(balanceCents)}
              </td>
              <td className="td-cell" />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
