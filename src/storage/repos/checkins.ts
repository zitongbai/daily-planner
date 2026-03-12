import type { DatabaseSync } from "node:sqlite";

export type PlannerCheckin = {
  id: string;
  kind: "evening" | "weekly";
  content: string;
  summary: string | null;
  hurdles: string | null;
  createdAt: string;
};

export async function saveCheckin(
  db: DatabaseSync,
  checkin: PlannerCheckin
): Promise<PlannerCheckin> {
  db.prepare(
    `
      INSERT INTO checkins (id, kind, content, summary, hurdles, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `
  ).run(
    checkin.id,
    checkin.kind,
    checkin.content,
    checkin.summary,
    checkin.hurdles,
    checkin.createdAt
  );

  return checkin;
}

export async function listCheckins(db: DatabaseSync): Promise<PlannerCheckin[]> {
  const rows = db.prepare(
    "SELECT id, kind, content, summary, hurdles, created_at FROM checkins ORDER BY created_at ASC"
  ).all() as Array<Record<string, string | null>>;

  return rows.map((row) => ({
    id: String(row.id),
    kind: row.kind as PlannerCheckin["kind"],
    content: String(row.content),
    summary: row.summary ? String(row.summary) : null,
    hurdles: row.hurdles ? String(row.hurdles) : null,
    createdAt: String(row.created_at)
  }));
}
