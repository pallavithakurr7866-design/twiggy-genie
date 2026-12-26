import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

export type Database<S extends Record<string, unknown>> = NodePgDatabase<S> & { $client: pg.Pool };

/** Connects and applies this service's migrations. Each service owns one schema. */
export async function openDatabase<S extends Record<string, unknown>>(options: {
  url: string;
  schema: S;
  migrationsFolder: string;
  name: string;
}): Promise<Database<S>> {
  const pool = new pg.Pool({ connectionString: options.url, max: 10 });
  const db = drizzle({ client: pool, schema: options.schema });
  await migrate(db, {
    migrationsFolder: options.migrationsFolder,
    migrationsSchema: `${options.name}_meta`,
  });
  return db;
}
