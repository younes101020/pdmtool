import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const databaseUrl =
  process.env.DATABASE_URL ?? "postgresql://physiq:physiq@localhost:5433/physiq";
const pool = new Pool({ connectionString: databaseUrl });

try {
  const migrationsFolder = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../drizzle",
  );
  await migrate(drizzle(pool), { migrationsFolder });
  console.info("Database migrations applied.");
} finally {
  await pool.end();
}
