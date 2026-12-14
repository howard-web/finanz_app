-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "openingBalanceCents" INTEGER NOT NULL DEFAULT 0,
    "openingBalanceDate" DATETIME,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Bestehendes (bisher einziges) Konto anlegen und Startguthaben aus AppSettings übernehmen
INSERT INTO "Account" ("id", "name", "kind", "openingBalanceCents", "openingBalanceDate", "sortOrder", "archived", "createdAt")
SELECT 'acc_girokonto', 'Girokonto', 'CHECKING',
       COALESCE((SELECT "openingBalanceCents" FROM "AppSettings" WHERE "id" = 1), 0),
       (SELECT "openingBalanceDate" FROM "AppSettings" WHERE "id" = 1),
       0, false, CURRENT_TIMESTAMP;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AppSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "dividendTaxRate" REAL NOT NULL DEFAULT 0.26375,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_AppSettings" ("dividendTaxRate", "id", "updatedAt") SELECT "dividendTaxRate", "id", "updatedAt" FROM "AppSettings";
DROP TABLE "AppSettings";
ALTER TABLE "new_AppSettings" RENAME TO "AppSettings";
CREATE TABLE "new_RecurringRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "amountCents" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "note" TEXT,
    "interval" TEXT NOT NULL,
    "startDate" DATETIME NOT NULL,
    "nextDue" DATETIME NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "accountId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RecurringRule_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_RecurringRule" ("accountId", "active", "amountCents", "category", "createdAt", "id", "interval", "nextDue", "note", "startDate", "type") SELECT 'acc_girokonto', "active", "amountCents", "category", "createdAt", "id", "interval", "nextDue", "note", "startDate", "type" FROM "RecurringRule";
DROP TABLE "RecurringRule";
ALTER TABLE "new_RecurringRule" RENAME TO "RecurringRule";
CREATE TABLE "new_Transaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "amountCents" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "note" TEXT,
    "recurringRuleId" TEXT,
    "counterparty" TEXT,
    "importKey" TEXT,
    "importBatch" TEXT,
    "assetSymbol" TEXT,
    "dividendKey" TEXT,
    "accountId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Transaction_recurringRuleId_fkey" FOREIGN KEY ("recurringRuleId") REFERENCES "RecurringRule" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Transaction_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Transaction" ("accountId", "amountCents", "assetSymbol", "category", "counterparty", "createdAt", "date", "dividendKey", "id", "importBatch", "importKey", "note", "recurringRuleId", "type") SELECT 'acc_girokonto', "amountCents", "assetSymbol", "category", "counterparty", "createdAt", "date", "dividendKey", "id", "importBatch", "importKey", "note", "recurringRuleId", "type" FROM "Transaction";
DROP TABLE "Transaction";
ALTER TABLE "new_Transaction" RENAME TO "Transaction";
CREATE UNIQUE INDEX "Transaction_importKey_key" ON "Transaction"("importKey");
CREATE UNIQUE INDEX "Transaction_dividendKey_key" ON "Transaction"("dividendKey");
CREATE INDEX "Transaction_date_idx" ON "Transaction"("date");
CREATE INDEX "Transaction_importBatch_idx" ON "Transaction"("importBatch");
CREATE INDEX "Transaction_counterparty_idx" ON "Transaction"("counterparty");
CREATE INDEX "Transaction_assetSymbol_idx" ON "Transaction"("assetSymbol");
CREATE INDEX "Transaction_accountId_idx" ON "Transaction"("accountId");
CREATE UNIQUE INDEX "Transaction_recurringRuleId_date_key" ON "Transaction"("recurringRuleId", "date");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

