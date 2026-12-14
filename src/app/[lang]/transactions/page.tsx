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
import { AccountFilter } from "@/components/AccountFilter";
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
  const { t, fmt, href } = await getI18n();
  const { month: monthParam, type: typeParam, account: accountParam } = await searchParams;
  const month = isValidMonth(monthParam) ? monthParam : currentMonth();
  const filter = typeof typeParam === "string" && typeParam in TYPE_LABEL_KEYS ? (typeParam as TypeFilter) : "all";

  await materializeRecurring();
  const accounts = await getAccounts({ includeArchived: true });
  // Unbekannte Konto-IDs ignorieren
  const accountId = accounts.some((a) => a.id === accountParam) ? (accountParam as string) : null;
  const { start, end } = monthRange(month);
  const [transactions, totals] = await Promise.all([
    db.transaction.findMany({
      where: { date: { gte: start, lt: end }, ...typeWhere(filter, accountId) },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { account: { select: { name: true } } },
    }),
    getMonthTotals(month, accountId),
  ]);
  const routes = await getTransferRoutes(transactions.flatMap((tx) => (tx.transferId ? [tx.transferId] : [])));
  const query = (over: { type?: TypeFilter; account?: string | null; month?: string | null }) =>
    buildQuery({ month, type: filter, account: accountId, ...over });

  return (
    <section className="grid gap-4">
      {/* Monatsauswahl in eigener Zeile, damit „Heute“ (nur in anderen Monaten) nichts umbrechen lässt */}
      <MonthFilter month={month} basePath="/transactions" query={query({ month: null })} />
      <div className="flex flex-wrap items-center gap-2">
        <TypeFilterButtons active={filter} hrefFor={(type) => withQuery(href("/transactions"), query({ type }))} />
        {accounts.length > 1 && (
          <AccountFilter
            label={t.cashflow.accountFilterLabel}
            allLabel={t.cashflow.allAccounts}
            accounts={accounts.map(({ id, name }) => ({ id, name }))}
            value={accountId ?? ""}
            baseHref={href("/transactions")}
            query={query({ account: null })}
          />
        )}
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
        <TransactionList
          transactions={transactions}
          showAccount={accounts.length > 1 && !accountId}
          transferRoutes={routes}
          accountView={accountId !== null}
        />
      </div>
    </section>
  );
}

/**
 * Filter der Buchungsliste (`?type=`), optional auf ein Konto (`?account=`) beschränkt.
 * Ohne Konto erscheint eine Umbuchung als eine Zeile (ihr Abgang); mit Konto die Hälfte
 * dieses Kontos (wie auf dem Kontoauszug). Einnahmen/Ausgaben immer ohne Umbuchungen.
 */
function typeWhere(filter: TypeFilter, accountId: string | null): Prisma.TransactionWhereInput {
  const acc = accountId ? { accountId } : {};
  switch (filter) {
    case "income":
      return { ...acc, type: "INCOME", transferId: null };
    case "expense":
      return { ...acc, type: "EXPENSE", transferId: null };
    case "transfer":
      return accountId ? { accountId, transferId: { not: null } } : { type: "EXPENSE", transferId: { not: null } };
    default:
      return accountId ? { accountId } : { OR: [{ transferId: null }, { type: "EXPENSE" }] };
  }
}

const TYPE_LABEL_KEYS = { all: "filterAll", income: "income", expense: "expenses", transfer: "transfers" } as const;
type TypeFilter = keyof typeof TYPE_LABEL_KEYS;

/** Query-String aus den aktiven Filtern; Standardwerte werden weggelassen. */
function buildQuery(p: { month: string | null; type: TypeFilter; account: string | null }) {
  const params = new URLSearchParams();
  if (p.month && p.month !== currentMonth()) params.set("month", p.month);
  if (p.type !== "all") params.set("type", p.type);
  if (p.account) params.set("account", p.account);
  return params.toString();
}

const withQuery = (base: string, qs: string) => (qs ? `${base}?${qs}` : base);

async function TypeFilterButtons({ active, hrefFor }: { active: TypeFilter; hrefFor: (type: TypeFilter) => string }) {
  const { t } = await getI18n();
  return (
    <div className="flex gap-1" role="group" aria-label={t.cashflow.filterLabel}>
      {(Object.keys(TYPE_LABEL_KEYS) as TypeFilter[]).map((key) => (
        <Link
          key={key}
          href={hrefFor(key)}
          aria-current={active === key ? "page" : undefined}
          className={`rounded-md px-2.5 py-1 text-sm font-medium ${
            active === key ? "bg-ink text-canvas" : "text-ink-2 hover:bg-surface-2"
          }`}
        >
          {t.cashflow[TYPE_LABEL_KEYS[key]]}
        </Link>
      ))}
    </div>
  );
}
