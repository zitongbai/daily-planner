import type { DatabaseSync } from "node:sqlite";

export type CronBinding = {
  key: string;
  jobId: string;
  scheduleHash: string;
  updatedAt: string;
};

type CronBindingRow = {
  key: string;
  job_id: string;
  schedule_hash: string;
  updated_at: string;
};

export async function saveCronBinding(
  db: DatabaseSync,
  key: string,
  jobId: string,
  scheduleHash: string
): Promise<void> {
  db.prepare(
    `
      INSERT INTO cron_bindings (key, job_id, schedule_hash, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET
        job_id = excluded.job_id,
        schedule_hash = excluded.schedule_hash,
        updated_at = excluded.updated_at
    `
  ).run(key, jobId, scheduleHash, new Date().toISOString());
}

export async function getCronBinding(
  db: DatabaseSync,
  key: string
): Promise<CronBinding | null> {
  const row = db
    .prepare(
      "SELECT key, job_id, schedule_hash, updated_at FROM cron_bindings WHERE key = ?"
    )
    .get(key) as CronBindingRow | undefined;

  if (!row) {
    return null;
  }

  return {
    key: row.key,
    jobId: row.job_id,
    scheduleHash: row.schedule_hash,
    updatedAt: row.updated_at
  };
}
