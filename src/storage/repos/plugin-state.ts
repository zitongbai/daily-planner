import type { DatabaseSync } from "node:sqlite";

export async function getPluginState(
  db: DatabaseSync,
  key: string
): Promise<string | null> {
  const row = db
    .prepare("SELECT value FROM plugin_state WHERE key = ?")
    .get(key) as { value: string } | undefined;

  return row?.value ?? null;
}

export async function setPluginState(
  db: DatabaseSync,
  key: string,
  value: string
): Promise<void> {
  db.prepare(
    `
      INSERT INTO plugin_state (key, value)
      VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `
  ).run(key, value);
}
