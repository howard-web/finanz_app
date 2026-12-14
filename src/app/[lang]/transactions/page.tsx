import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createTransaction } from "@/actions/transactions";
import { TransactionForm } from "@/components/forms/TransactionForm";
import { MonthFilter } from "@/components/MonthFilter";
import { TransactionList } from "@/components/TransactionList";
import { PageHeader, Skeleton, StatCard } from "@/components/ui";
import { getI18n } from "@/i18n/server";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getAccounts, getDefaultAccountId } from "@/lib/accounts";
import { getMonthTotals } from "@/lib/cashflow";
import { getTransferRoutes } from "@/lib/transfers";
import { currentMonth, isValidMonth, monthRange, toDateInput, todayUTC } from "@/lib/dates";
import { materializeRecurring } from "@/lib/recurring";

export default async function TransactionsPage({ searchParams }: PageProps<"/[lang]/transactions">) {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader title={t.cashflow.title} />
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <section className="card h-fit">
          <h2 className="mb-4 font-semibold">{t.cashflow.newBooking}</h2>
          <Suspense fallback={<Skeleton className="h-96" />}>
            <NewTransactionForm submitLabel={t.common.add} />
          </Suspense>
        </section>
        <Suspense fallback={<Skeleton className="h-96" />}>
          <MonthView searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function NewTransactionForm({ submitLabel }: { submitLabel: string }) {
  await connection(); // "heute" muss pro Request berechnet werden
  const [accounts, defaultAccountId] = await Promise.all([getAccounts(), getDefaultAccountId()]);
  return (
    <TransactionForm
      action={createTransaction}
      accounts={accounts}
      kinds={["EXPENSE", "INCOME", "TRANSFER"]}
      allowRecurring
      resetOnSuccess
      submitLabel={submitLabel}
      defaults={{
        amount: "",
        type: "EXPENSE",
        category: "Lebensmittel",
        date: toDateInput(todayUTC()),
        note: "",
        accountId: defaultAccountId,
      }}
    />
  );
}

async function MonthView({ searchParams }: { searchParams: PageProps<"/[lang]/transactions">["searchParams"] }) {
  await connection();
  const { t, fmt } = await getI18n();
  const { month: monthParam, type: typeParam } = await searchParams;
  const month = isValidMonth(monthParam) ? monthParam : currentMonth();
  const filter = typeof typeParam === "string" && typeParam in TYPE_FILTERS ? (typeParam as TypeFilter) : "all";

  await materializeRecurring();
  const { start, end } = monthRange(month);
  const [transactions, totals] = await Promise.all([
    db.transaction.findMany({
      where: { date: { gte: start, lt: end }, ...TYPE_FILTERS[filter] },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { account: { select: { name: true } } },
    }),
    getMonthTotals(month),
  ]);
  const accountCount = await db.account.count();
  const routes = await getTransferRoutes(transactions.flatMap((tx) => (tx.transferId ? [tx.transferId] : [])));

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TypeFilterButtons month={month} active={filter} />
        <MonthFilter month={month} basePath="/transactions" query={filter === "all" ? "" : `type=${filter}`} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <StatCard label={t.cashflow.income} value={fmt.cents(totals.income)} tone={totals.income > 0 ? "positive" : "neutral"} />
        <StatCard label={t.cashflow.expenses} value={fmt.cents(totals.expense)} tone={totals.expense > 0 ? "negative" : "neutral"} />
        <StatCard
          label={t.cashflow.net}
          value={fmt.cents(totals.net)}
          tone={totals.net > 0 ? "positive" : totals.net < 0 ? "negative" : "neutral"}
        />
      </div>
      <div className="card p-2">
        <TransactionList transactions={transactions} showAccount={accountCount > 1} transferRoutes={routes} />
      </div>
    </section>
  );
}

/**
 * Filter der Buchungsliste; Schlüssel = Wert von `?type=`.
 * Eine Umbuchung erscheint als eine Zeile (ihr Abgang), Einnahmen/Ausgaben ohne Umbuchungen.
 */
const TYPE_FILTERS: Record<"all" | "income" | "expense" | "transfer", Prisma.TransactionWhereInput> = {
  all: { OR: [{ transferId: null }, { type: "EXPENSE" }] },
  income: { type: "INCOME", transferId: null },
  expense: { type: "EXPENSE", transferId: null },
  transfer: { type: "EXPENSE", transferId: { not: null } },
};
type TypeFilter = keyof typeof TYPE_FILTERS;

async function TypeFilterButtons({ month, active }: { month: string; active: TypeFilter }) {
  const { t, href } = await getI18n();
  const labels: Record<TypeFilter, string> = {
    all: t.cashflow.filterAll,
    income: t.cashflow.income,
    expense: t.cashflow.expenses,
    transfer: t.cashflow.transfers,
  };
  return (
    <div className="flex gap-1" role="group" aria-label={t.cashflow.filterLabel}>
      {(Object.keys(TYPE_FILTERS) as TypeFilter[]).map((key) => {
        const params = new URLSearchParams();
        if (month !== currentMonth()) params.set("month", month);
        if (key !== "all") params.set("type", key);
        const qs = params.toString();
        return (
          <Link
            key={key}
            href={qs ? `${href("/transactions")}?${qs}` : href("/transactions")}
            aria-current={active === key ? "page" : undefined}
            className={`rounded-md px-2.5 py-1 text-sm font-medium ${
              active === key ? "bg-ink text-canvas" : "text-ink-2 hover:bg-surface-2"
            }`}
          >
            {labels[key]}
          </Link>
        );
      })}
    </div>
  );
}
