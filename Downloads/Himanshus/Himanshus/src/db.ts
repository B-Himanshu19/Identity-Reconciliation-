import { Pool } from "pg";

export type LinkPrecedence = "primary" | "secondary";

export interface Contact {
  id: number;
  phoneNumber: string | null;
  email: string | null;
  linkedId: number | null;
  linkPrecedence: LinkPrecedence;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});

export async function initDB(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS Contact (
      id              SERIAL PRIMARY KEY,
      "phoneNumber"   TEXT,
      email           TEXT,
      "linkedId"      INTEGER REFERENCES Contact(id),
      "linkPrecedence" TEXT NOT NULL CHECK("linkPrecedence" IN ('primary', 'secondary')),
      "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "deletedAt"     TIMESTAMPTZ
    );
  `);

  await pool.query(`CREATE INDEX IF NOT EXISTS idx_contact_email ON Contact(email);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_contact_phone ON Contact("phoneNumber");`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_contact_linked ON Contact("linkedId");`);
}

function rowToContact(row: any): Contact {
  return {
    id: row.id,
    phoneNumber: row.phoneNumber,
    email: row.email,
    linkedId: row.linkedId,
    linkPrecedence: row.linkPrecedence,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

export async function findMatchingContacts(
  email: string | null,
  phoneNumber: string | null
): Promise<Contact[]> {
  const { rows } = await pool.query(
    `SELECT id, "phoneNumber", email, "linkedId", "linkPrecedence",
            "createdAt", "updatedAt", "deletedAt"
     FROM Contact
     WHERE "deletedAt" IS NULL
       AND (
         (email IS NOT NULL AND email = $1)
         OR
         ("phoneNumber" IS NOT NULL AND "phoneNumber" = $2)
       )`,
    [email, phoneNumber]
  );
  return rows.map(rowToContact);
}

export async function findCluster(primaryId: number): Promise<Contact[]> {
  const { rows } = await pool.query(
    `SELECT id, "phoneNumber", email, "linkedId", "linkPrecedence",
            "createdAt", "updatedAt", "deletedAt"
     FROM Contact
     WHERE "deletedAt" IS NULL
       AND (
         id = $1
         OR "linkedId" = $1
         OR id IN (SELECT "linkedId" FROM Contact WHERE id = $1 AND "linkedId" IS NOT NULL)
       )`,
    [primaryId]
  );
  return rows.map(rowToContact);
}

export async function insertContact(
  email: string | null,
  phoneNumber: string | null,
  linkedId: number | null,
  linkPrecedence: LinkPrecedence
): Promise<number> {
  const { rows } = await pool.query(
    `INSERT INTO Contact ("phoneNumber", email, "linkedId", "linkPrecedence", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, NOW(), NOW())
     RETURNING id`,
    [phoneNumber, email, linkedId, linkPrecedence]
  );
  return rows[0].id;
}

export async function makeSecondary(id: number, linkedId: number): Promise<void> {
  await pool.query(
    `UPDATE Contact
     SET "linkedId" = $1,
         "linkPrecedence" = 'secondary',
         "updatedAt" = NOW()
     WHERE id = $2`,
    [linkedId, id]
  );
}

export { pool };
