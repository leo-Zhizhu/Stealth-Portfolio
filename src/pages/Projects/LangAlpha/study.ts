// Eight independent sessions, normalized to a previous close of 100.
// Keeping the fixture small lets a reader check every match by hand.
export const sessions = [
  { open: 96, high: 101 }, { open: 98, high: 99 }, { open: 97, high: 100 },
  { open: 95, high: 98 }, { open: 99, high: 102 }, { open: 95, high: 99 },
  { open: 97, high: 98 }, { open: 98, high: 101 },
];

export function study(threshold: number) {
  const gaps = sessions.filter(day => day.open <= 100 - threshold);
  const fills = gaps.filter(day => day.high >= 100);
  return {
    threshold,
    matches: gaps.length,
    fills: fills.length,
    result: `${fills.length} of ${gaps.length} gaps filled`,
  };
}

export type Study = ReturnType<typeof study>;
