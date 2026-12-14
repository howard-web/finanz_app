import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { convertRuleToTransfer, updateRecurringRule } from "@/actions/recurring";
import { ConvertToTransferForm } from "@/components/forms/ConvertToTransferForm";
import { RecurringRuleForm } from "@/components/forms/RecurringRuleForm";
import { PageHeader, Skeleton } from "@/components/ui";
import { getI18n } from "@/i18n/server";
import { db } from "@/lib/db";
import type { TransactionType } from "@/lib/categories";
import { getAccounts } from "@/lib/accounts";

export default async function EditRecurringPage({ params }: PageProps<"/[lang]/recurring/[id]/edit">) {
  const { t, href } = await getI18n();
  return (
    <>
      <PageHeader title={t.recurring.editTitle}>
        <Link href={href("/recurring")} className="btn-secondary">{t.common.back}</Link>
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-80 max-w-md" />}>
        <EditForm params={params} />
      </Suspense>
    </>
  );
}

async function EditForm({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { lang, t, fmt } = await getI18n();
  const r = await db.recurringRule.findUnique({ where: { id } });
  if (!r) notFound();
  const accounts = (await getAccounts({ includeArchived: true })).filter(
    (a) => !a.archived || a.id === r.accountId || a.id === r.toAccountId,
  );
  const targets = accounts.filter((a) => !a.archived && a.id !== r.accountId);
  return (
    <div className="grid max-w-md gap-6">
      <section className="card">
        <RecurringRuleForm
          action={updateRecurringRule.bind(null, lang, r.id)}
          accounts={accounts}
          transfer={r.type === "TRANSFER"}
          defaults={{
            accountId: r.accountId,
            toAccountId: r.toAccountId ?? "",
            amount: fmt.centsInput(r.amountCents),
            type: r.type as TransactionType,
            category: r.category,
            note: r.note ?? "",
            interval: r.interval,
          }}
        />
      </section>
      {r.type === "EXPENSE" && targets.length > 0 && (
        <section className="card">
          <h2 className="font-semibold">{t.recurring.convertTitle}</h2>
          <p className="mb-3 text-sm text-ink-3">{t.recurring.convertHint}</p>
          <ConvertToTransferForm action={convertRuleToTransfer.bind(null, lang, r.id)} accounts={targets} />
        </section>
      )}
    </div>
  );
}
