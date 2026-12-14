import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { saveDividendTaxRate } from "@/actions/dividends";
import { DividendTaxForm } from "@/components/forms/DividendTaxForm";
import { PageHeader, Skeleton } from "@/components/ui";
import { getI18n } from "@/i18n/server";
import { getDividendTaxRate } from "@/lib/dividends";
export default async function SettingsPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader title={t.settings.title} />
      <Suspense fallback={<Skeleton className="h-80 max-w-2xl" />}>
        <SettingsSections />
      </Suspense>
    </>
  );
}

async function SettingsSections() {
  await connection();
  const { t, fmt, href } = await getI18n();
  const s = t.settings;
  const taxRate = await getDividendTaxRate();

  return (
    <div className="grid max-w-2xl gap-6">
      <section className="card">
        <h2 className="font-semibold">{s.openingTitle}</h2>
        <p className="text-sm text-ink-3">
          {s.openingMoved} <Link href={href("/accounts")} className="underline">{s.toAccounts}</Link>
        </p>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">{s.dividendsTitle}</h2>
        <DividendTaxForm action={saveDividendTaxRate} defaultRate={fmt.number(taxRate * 100, 3)} />
      </section>
    </div>
  );
}
