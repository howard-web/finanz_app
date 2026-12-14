import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { deleteAccount, setAccountArchived, updateAccount } from "@/actions/accounts";
import { DeleteButton } from "@/components/DeleteButton";
import { AccountForm } from "@/components/forms/AccountForm";
import { PageHeader, Skeleton, signedClass } from "@/components/ui";
import { getI18n } from "@/i18n/server";
import { tf } from "@/i18n/translate";
import { getAccountBalance } from "@/lib/accounts";
import type { AccountKind } from "@/lib/categories";
import { db } from "@/lib/db";
import { toDateInput, todayUTC } from "@/lib/dates";
import { materializeRecurring } from "@/lib/recurring";

export default async function EditAccountPage({ params }: PageProps<"/[lang]/accounts/[id]/edit">) {
  const { t, href } = await getI18n();
  return (
    <>
      <PageHeader title={t.accounts.editTitle}>
        <Link href={href("/accounts")} className="btn-secondary">{t.common.back}</Link>
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-96 max-w-2xl" />}>
        <EditSections params={params} />
      </Suspense>
    </>
  );
}

async function EditSections({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const { lang, t, fmt } = await getI18n();
  const a = t.accounts;
  const s = t.settings;
  await materializeRecurring();
  const acc = await getAccountBalance(id);
  if (!acc) notFound();
  const [activeOthers, others] = await Promise.all([
    db.account.count({ where: { archived: false, id: { not: id } } }),
    db.account.count({ where: { id: { not: id } } }),
  ]);
  const today = toDateInput(todayUTC());

  return (
    <div className="grid max-w-2xl gap-6">
      <section className="card">
        <AccountForm
          action={updateAccount.bind(null, lang, acc.id)}
          maxDate={today}
          defaults={{
            name: acc.name,
            kind: acc.kind as AccountKind,
            openingAmount: acc.opening ? fmt.centsInput(acc.opening.cents) : "",
            openingDate: acc.opening ? toDateInput(acc.opening.date) : today,
          }}
        />
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">{s.reconcileTitle}</h2>
        <dl className="grid gap-2 text-sm">
          <Row label={acc.opening ? tf(s.openingOn, { date: fmt.date(acc.opening.date) }) : s.opening}>
            {acc.opening ? (
              <span className={signedClass(acc.opening.cents)}>{fmt.cents(acc.opening.cents)}</span>
            ) : (
              <span className="text-ink-4">{s.notSet}</span>
            )}
          </Row>
          <Row label={acc.opening ? s.flowSince : s.flowAll}>
            <span className={signedClass(acc.flowCents)}>
              {acc.flowCents > 0 ? "+" : ""}
              {fmt.cents(acc.flowCents)}
            </span>
          </Row>
          <div className="flex justify-between border-t border-line pt-2 font-semibold">
            <dt>{s.balanceApp}</dt>
            <dd className={`tabular-nums ${signedClass(acc.balanceCents)}`}>{fmt.cents(acc.balanceCents)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-ink-3">
          {s.reconcileHint}
          {acc.ignoredCount > 0 &&
            ` ${acc.ignoredCount === 1 ? s.ignoredOne : tf(s.ignoredMany, { count: acc.ignoredCount })}`}
        </p>
      </section>

      <section className="card">
        <h2 className="mb-1 font-semibold">{a.manageTitle}</h2>
        {acc.archived ? (
          <>
            <p className="mb-3 text-sm text-ink-3">{a.archivedHint}</p>
            <form action={setAccountArchived.bind(null, acc.id, false)}>
              <button type="submit" className="btn-secondary">{a.unarchive}</button>
            </form>
          </>
        ) : activeOthers > 0 ? (
          <>
            <p className="mb-3 text-sm text-ink-3">{a.archiveHint}</p>
            <form action={setAccountArchived.bind(null, acc.id, true)}>
              <button type="submit" className="btn-secondary">{a.archive}</button>
            </form>
          </>
        ) : (
          <p className="text-sm text-ink-3">{a.lastAccountHint}</p>
        )}
        {acc.usageCount === 0 && others > 0 && (
          <div className="mt-4 border-t border-line-soft pt-3">
            <DeleteButton action={deleteAccount.bind(null, lang, acc.id)} label={a.deleteAccount} />
          </div>
        )}
        {acc.usageCount > 0 && (
          <p className="mt-3 text-xs text-ink-3">{tf(a.cannotDelete, { count: acc.usageCount })}</p>
        )}
      </section>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-2">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}
