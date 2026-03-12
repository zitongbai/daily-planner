import type { DatabaseSync } from "node:sqlite";

import { listCheckins } from "../storage/repos/checkins.js";
import { listItems } from "../storage/repos/items.js";
import { getUserProfile } from "../storage/repos/user-profile.js";

export async function plannerExport(args: {
  db: DatabaseSync;
}): Promise<string> {
  const [profile, items, checkins] = await Promise.all([
    getUserProfile(args.db),
    listItems(args.db),
    listCheckins(args.db)
  ]);

  return JSON.stringify(
    {
      profile,
      items,
      checkins
    },
    null,
    2
  );
}
