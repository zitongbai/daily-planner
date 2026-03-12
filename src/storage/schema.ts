export type ItemType = "task" | "project" | "habit" | "goal";

export type ItemStatus = "active" | "completed" | "archived" | "blocked";

export type PlannerProfile = {
  timezone: string;
  morningTime: string;
  eveningTime: string;
  weeklyReviewDay: string;
  weeklyReviewTime: string;
};

export type PlannerSettings = PlannerProfile & {
  proactiveMessaging: boolean;
};

export type PlannerItem = {
  id: string;
  type: ItemType;
  title: string;
  details: string | null;
  status: ItemStatus;
  priority: number;
  sourceText: string;
  dueAt: string | null;
  deferUntil: string | null;
  lastProgressAt: string | null;
  createdAt: string;
  updatedAt: string;
};
