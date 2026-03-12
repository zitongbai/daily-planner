import type { DatabaseSync } from "node:sqlite";

import type { PlannerItem } from "../schema.js";

export async function saveItem(db: DatabaseSync, item: PlannerItem): Promise<PlannerItem> {
  db.prepare(
    `
      INSERT INTO items (
        id,
        type,
        title,
        details,
        status,
        priority,
        source_text,
        due_at,
        defer_until,
        last_progress_at,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        type = excluded.type,
        title = excluded.title,
        details = excluded.details,
        status = excluded.status,
        priority = excluded.priority,
        source_text = excluded.source_text,
        due_at = excluded.due_at,
        defer_until = excluded.defer_until,
        last_progress_at = excluded.last_progress_at,
        updated_at = excluded.updated_at
    `
  ).run(
    item.id,
    item.type,
    item.title,
    item.details,
    item.status,
    item.priority,
    item.sourceText,
    item.dueAt,
    item.deferUntil,
    item.lastProgressAt,
    item.createdAt,
    item.updatedAt
  );

  return item;
}

export async function listItems(db: DatabaseSync): Promise<PlannerItem[]> {
  const rows = db.prepare(
    `
      SELECT
        id,
        type,
        title,
        details,
        status,
        priority,
        source_text,
        due_at,
        defer_until,
        last_progress_at,
        created_at,
        updated_at
      FROM items
      ORDER BY created_at ASC
    `
  ).all() as Array<Record<string, string | number | null>>;

  return rows.map((row) => ({
    id: String(row.id),
    type: row.type as PlannerItem["type"],
    title: String(row.title),
    details: row.details ? String(row.details) : null,
    status: row.status as PlannerItem["status"],
    priority: Number(row.priority),
    sourceText: String(row.source_text),
    dueAt: row.due_at ? String(row.due_at) : null,
    deferUntil: row.defer_until ? String(row.defer_until) : null,
    lastProgressAt: row.last_progress_at ? String(row.last_progress_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }));
}
