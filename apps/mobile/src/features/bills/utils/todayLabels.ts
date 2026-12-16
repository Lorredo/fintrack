import { formatCurrency } from '@/shared/utils/categories';
import type { DaySpending } from '../types';

export interface TodayProgress {
  /** "Today: ₱320 spent · ₱180 left" */
  label: string;
  over: boolean;
  /** How much of today's amount is used, 0 to 1, for the bar. */
  share: number;
  /** Only when over: what the coming days drop to. */
  tomorrow: string | null;
}

/** The "Today" line on the Safe to Spend card. */
export function todayProgress(day: DaySpending): TodayProgress {
  const over = day.left < 0;
  const share = day.budget > 0 ? Math.min(day.spent / day.budget, 1) : day.spent > 0 ? 1 : 0;
  let label: string;
  if (day.spent <= 0) {
    label = 'Today: nothing spent yet';
  } else if (over) {
    label = `Today: ${formatCurrency(day.spent)} spent · ${formatCurrency(-day.left)} over`;
  } else {
    label = `Today: ${formatCurrency(day.spent)} spent · ${formatCurrency(day.left)} left`;
  }
  const tomorrow =
    over && day.tomorrowPerDay != null
      ? `From tomorrow: ${formatCurrency(day.tomorrowPerDay)} a day`
      : null;
  return { label, over, share, tomorrow };
}
