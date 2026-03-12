import type { DatabaseSync } from "node:sqlite";

import type { PlannerProfile } from "../schema.js";

type UserProfileRow = {
  timezone: string;
  morning_time: string;
  evening_time: string;
  weekly_review_day: string;
  weekly_review_time: string;
};

export async function saveUserProfile(
  db: DatabaseSync,
  profile: PlannerProfile
): Promise<PlannerProfile> {
  const now = new Date().toISOString();

  db.prepare(
    `
      INSERT INTO user_profile (
        id,
        timezone,
        morning_time,
        evening_time,
        weekly_review_day,
        weekly_review_time,
        created_at,
        updated_at
      )
      VALUES (1, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        timezone = excluded.timezone,
        morning_time = excluded.morning_time,
        evening_time = excluded.evening_time,
        weekly_review_day = excluded.weekly_review_day,
        weekly_review_time = excluded.weekly_review_time,
        updated_at = excluded.updated_at
    `
  ).run(
    profile.timezone,
    profile.morningTime,
    profile.eveningTime,
    profile.weeklyReviewDay,
    profile.weeklyReviewTime,
    now,
    now
  );

  return profile;
}

export async function getUserProfile(db: DatabaseSync): Promise<PlannerProfile | null> {
  const row = db.prepare(
    `
      SELECT
        timezone,
        morning_time,
        evening_time,
        weekly_review_day,
        weekly_review_time
      FROM user_profile
      WHERE id = 1
    `
  ).get() as UserProfileRow | undefined;

  if (!row) {
    return null;
  }

  return {
    timezone: row.timezone,
    morningTime: row.morning_time,
    eveningTime: row.evening_time,
    weeklyReviewDay: row.weekly_review_day,
    weeklyReviewTime: row.weekly_review_time
  };
}
