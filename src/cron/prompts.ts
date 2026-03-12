export function buildMorningPrompt(): string {
  return "Review due work, stale projects, and long-term goals. Produce a realistic shortlist of 2-4 actions for today.";
}

export function buildEveningPrompt(): string {
  return "Ask what was completed, what slipped, and what felt blocked. Keep the check-in concise and actionable.";
}

export function buildWeeklyPrompt(): string {
  return "Summarize weekly progress, identify neglected work, and suggest a short set of priorities for next week.";
}
