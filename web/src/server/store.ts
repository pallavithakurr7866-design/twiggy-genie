/** Genie's own schema: one chat per user, deleted after 30 days of silence. */
import pg from 'pg';
import { type AgentState, emptyState, type Usage } from '../agent/types';
import { env } from './env';

let ready: Promise<pg.Pool> | undefined;

async function open(): Promise<pg.Pool> {
  const pool = new pg.Pool({ connectionString: env.databaseUrl(), max: 5 });
  await pool.query(`
    CREATE SCHEMA IF NOT EXISTS genie;
    CREATE TABLE IF NOT EXISTS genie.chats (
      user_id uuid PRIMARY KEY,
      state jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS genie.turns (
      id bigserial PRIMARY KEY,
      user_id uuid NOT NULL,
      model text,
      input_tokens integer NOT NULL,
      output_tokens integer NOT NULL,
      tool_calls integer NOT NULL,
      ms integer NOT NULL,
      at timestamptz NOT NULL DEFAULT now()
    );
    DELETE FROM genie.chats WHERE updated_at < now() - interval '30 days';
    DELETE FROM genie.turns WHERE at < now() - interval '30 days';
  `);
  return pool;
}

async function pool() {
  ready ??= open().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function loadState(userId: string): Promise<AgentState> {
  const { rows } = await (await pool()).query('SELECT state FROM genie.chats WHERE user_id = $1', [
    userId,
  ]);
  return { ...emptyState(), ...(rows[0]?.state as Partial<AgentState> | undefined) };
}

export async function saveState(userId: string, state: AgentState): Promise<void> {
  await (await pool()).query(
    `INSERT INTO genie.chats (user_id, state) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET state = excluded.state, updated_at = now()`,
    [userId, JSON.stringify(state)],
  );
}

export async function recordTurn(userId: string, usage: Usage): Promise<void> {
  await (await pool()).query(
    `INSERT INTO genie.turns (user_id, model, input_tokens, output_tokens, tool_calls, ms)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, usage.model, usage.inputTokens, usage.outputTokens, usage.toolCalls, usage.ms],
  );
}

export const ping = async () => {
  await (await pool()).query('select 1');
};
