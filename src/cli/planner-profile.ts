import type { PlannerPluginConfig } from "../config/plugin-config.js";
import type { PlannerSettings } from "../storage/schema.js";

export type PlannerCliProfileOptions = {
  timezone?: string;
  morningTime?: string;
  eveningTime?: string;
  weeklyReviewDay?: string;
  weeklyReviewTime?: string;
  proactiveMessaging?: boolean;
};

function resolveDefaultTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

function isValidWeeklyDay(value: string): boolean {
  return ["MO", "TU", "WE", "TH", "FR", "SA", "SU"].includes(value);
}

export function resolvePlannerCliProfile(args: {
  config: PlannerPluginConfig;
  options?: PlannerCliProfileOptions;
}): PlannerSettings {
  const options = args.options ?? {};
  const profile = {
    timezone: options.timezone ?? args.config.timezone ?? resolveDefaultTimezone(),
    morningTime: options.morningTime ?? args.config.morningTime ?? "08:30",
    eveningTime: options.eveningTime ?? args.config.eveningTime ?? "21:30",
    weeklyReviewDay: (options.weeklyReviewDay ?? args.config.weeklyReviewDay ?? "SU").toUpperCase(),
    weeklyReviewTime: options.weeklyReviewTime ?? args.config.weeklyReviewTime ?? "20:00",
    proactiveMessaging: options.proactiveMessaging ?? args.config.proactiveMessaging ?? true
  };

  if (!isValidTime(profile.morningTime)) {
    throw new Error(`Invalid morning time: ${profile.morningTime}`);
  }

  if (!isValidTime(profile.eveningTime)) {
    throw new Error(`Invalid evening time: ${profile.eveningTime}`);
  }

  if (!isValidTime(profile.weeklyReviewTime)) {
    throw new Error(`Invalid weekly review time: ${profile.weeklyReviewTime}`);
  }

  if (!isValidWeeklyDay(profile.weeklyReviewDay)) {
    throw new Error(`Invalid weekly review day: ${profile.weeklyReviewDay}`);
  }

  return profile;
}
