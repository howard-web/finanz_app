import Link from "next/link";
import { deleteTransaction } from "@/actions/transactions";
import { DeleteButton } from "@/components/DeleteButton";
import { EmptyState } from "@/components/ui";
import { getI18n } from "@/i18n/server";
import { categoryLabel } from "@/i18n/translate";
import type { Transaction } from "@/generated/prisma/client";

type Row = Transaction & { account?: { name: string } };

/**
 * `showAccount`: Kontoname unter der Kategorie anzeigen (sinnvoll ab zwei Konten).
 * Umbuchungen erscheinen mit ihrem Abgang als eine Zeile „Quelle → Ziel“ in neutraler Farbe.
 */
export async function TransactionList({
  transactions,
  showAccount = false,
  transferRoutes,
  accountView = false,
}: {
  transactions: Row[];
  showAccount?: boolean;
  transferRoutes?: Map<string, { from: string; to: string }>;
  /** Ansicht eines einzelnen Kontos: Umbuchungen mit Vorzeichen (Zugang +, Abgang −). */
  accountView?: boolean;
}) {
  const { t, fmt, href } = await getI18n();
  if (transactions.length === 0) {
    return <EmptyState>{t.cashflow.empty}</EmptyState>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="border-b border-line">
          <tr>
            <th className="th-cell">{t.cashflow.colDate}</th>
            <th className="th-cell">{t.cashflow.colCategory}</th>
            <th className="th-cell">{t.cashflow.colParty}</th>
            <th className="th-cell text-right">{t.cashflow.colAmount}</th>
            <th className="th-cell" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">
          {transactions.map((tx) => {
            const route = tx.transferId ? transferRoutes?.get(tx.transferId) : undefined;
            const amountClass = tx.transferId ? "text-ink" : tx.type === "INCOME" ? "text-pos" : "text-neg";
            const sign = tx.transferId && !accountView ? "" : tx.type === "INCOME" ? "+" : "−";
            return (
            <tr key={tx.id} className="hover:bg-surface-2">
              <td className="td-cell whitespace-nowrap text-ink-2 tabular-nums">{fmt.date(tx.date)}</td>
              <td className="td-cell">
                <span className="inline-flex items-center gap-1.5">
                  {categoryLabel(t, tx.category)}
                  {tx.recurringRuleId && (
                    <span title={t.cashflow.recurringBadgeTitle} className="rounded bg-accent-soft px-1.5 py-0.5 text-[0.625rem] font-medium text-accent-ink">
                      {t.cashflow.recurringBadge}
                    </span>
                  )}
                </span>
                {route ? (
                  <div className="text-xs text-ink-3">{route.from} → {route.to}</div>
                ) : (
                  showAccount && tx.account && <div className="text-xs text-ink-3">{tx.account.name}</div>
                )}
              </td>
              <td className="td-cell max-w-xs">
                {tx.counterparty && <div className="truncate text-ink">{tx.counterparty}</div>}
                <div className="truncate text-xs text-ink-3" title={tx.note ?? undefined}>{tx.note}</div>
              </td>
              <td className={`td-cell text-right font-medium whitespace-nowrap tabular-nums ${amountClass}`}>
                {sign}
                {fmt.cents(tx.amountCents)}
              </td>
              <td className="td-cell text-right whitespace-nowrap">
                <Link href={href(`/transactions/${tx.id}/edit`)} className="btn-ghost">
                  {t.common.edit}
                </Link>
                <DeleteButton action={deleteTransaction.bind(null, tx.id)} />
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
