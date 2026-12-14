"use client";

import { useRouter } from "next/navigation";

/** Konto-Auswahl im Cashflow; wechselt die Adresse (`?account=`), übrige Filter bleiben. */
export function AccountFilter({
  label,
  allLabel,
  accounts,
  value,
  baseHref,
  query,
}: {
  label: string;
  allLabel: string;
  accounts: { id: string; name: string }[];
  value: string;
  baseHref: string;
  /** Übrige Parameter ohne `account` */
  query: string;
}) {
  const router = useRouter();
  return (
    <select
      aria-label={label}
      className="field w-auto py-1 text-sm"
      value={value}
      onChange={(e) => {
        const params = new URLSearchParams(query);
        if (e.target.value) params.set("account", e.target.value);
        const qs = params.toString();
        router.push(qs ? `${baseHref}?${qs}` : baseHref);
      }}
    >
      <option value="">{allLabel}</option>
      {accounts.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
        </option>
      ))}
    </select>
  );
}
