import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const envFile = path.join(process.cwd(), ".env.local");
const envContents = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";
if (!/^SESSION_SECRET=/m.test(envContents)) {
  const prefix = envContents === "" || envContents.endsWith("\n") ? "" : "\n";
  fs.appendFileSync(envFile, `${prefix}SESSION_SECRET=${crypto.randomBytes(32).toString("hex")}\n`);
  console.log(`Generated a random SESSION_SECRET in ${envFile}`);
}

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "app.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
fs.rmSync(dbPath, { force: true });

const db = new Database(dbPath);
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));

const users = [
  { id: 1, name: "Asha Patel", email: "asha.patel@example.com", role: "analyst" },
  { id: 2, name: "Marcus Cole", email: "marcus.cole@example.com", role: "compliance" },
  { id: 3, name: "Dana Reyes", email: "dana.reyes@example.com", role: "admin" },
];

const cases = [
  ["Northwind Trading Ltd", "GB", "high", "pending", "2026-08-01T09:12:00Z", "PEP screening hit pending review.", null, null],
  ["Bluefin Capital", "US", "medium", "pending", "2026-08-01T11:45:00Z", "Source of funds documentation incomplete.", null, null],
  ["Kestrel Logistics", "DE", "low", "pending", "2026-08-02T08:05:00Z", "Standard onboarding, no adverse media.", null, null],
  ["Aurora Fintech GmbH", "DE", "high", "pending", "2026-08-02T14:30:00Z", "Complex ownership structure across 3 jurisdictions.", null, null],
  ["Silverbank Holdings", "CH", "medium", "recommended_approve", "2026-08-03T10:00:00Z", "Documents verified; recommend approval.", 1, null],
  ["Coral Bay Exports", "SG", "high", "recommended_reject", "2026-08-03T16:20:00Z", "Sanctions nexus identified; recommend rejection.", 1, null],
  ["Harborline Freight", "NL", "low", "recommended_approve", "2026-08-04T09:40:00Z", "Low risk, all checks clear.", 1, null],
  ["Vantage Metals", "ZA", "medium", "approved", "2026-07-28T12:15:00Z", "Approved after enhanced due diligence.", 1, 2],
  ["Orchid Payments", "IN", "high", "approved", "2026-07-29T13:05:00Z", "Approved with ongoing monitoring flag.", 1, 2],
  ["Redwood Ventures", "US", "low", "approved", "2026-07-30T15:50:00Z", "Straightforward corporate onboarding.", 1, 2],
  ["Meridian Offshore", "KY", "high", "rejected", "2026-07-26T10:25:00Z", "Unable to verify beneficial owners.", 1, 2],
  ["Tallow & Co", "IE", "medium", "rejected", "2026-07-27T11:10:00Z", "Adverse media on director; rejected.", 1, 2],
];

const insertUser = db.prepare("INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)");
const insertCase = db.prepare(
  `INSERT INTO kyc_cases
     (customer_name, country, risk_level, status, submitted_at, notes, recommended_by, decided_by)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);

db.transaction(() => {
  for (const user of users) insertUser.run(user.id, user.name, user.email, user.role);
  for (const row of cases) insertCase.run(...row);
})();

console.log(`Seeded ${users.length} users and ${cases.length} KYC cases into ${dbPath}`);
