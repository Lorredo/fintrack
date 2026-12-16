import { describe, expect, it } from '@jest/globals';

import { formatCurrency } from '@/shared/utils/categories';
import { todayProgress } from './todayLabels';

describe('todayProgress', () => {
  it('shows what is spent and left within today', () => {
    const p = todayProgress({ budget: 500, spent: 320, left: 180, tomorrowPerDay: 520 });
    expect(p.label).toBe(`Today: ${formatCurrency(320)} spent · ${formatCurrency(180)} left`);
    expect(p.over).toBe(false);
    expect(p.share).toBeCloseTo(0.64);
    expect(p.tomorrow).toBeNull();
  });

  it('says nothing is spent yet', () => {
    const p = todayProgress({ budget: 500, spent: 0, left: 500, tomorrowPerDay: 555.56 });
    expect(p.label).toBe('Today: nothing spent yet');
    expect(p.share).toBe(0);
  });

  it('shows the overspend and the lower amount from tomorrow', () => {
    const p = todayProgress({ budget: 500, spent: 620, left: -120, tomorrowPerDay: 486.67 });
    expect(p.label).toBe(`Today: ${formatCurrency(620)} spent · ${formatCurrency(120)} over`);
    expect(p.over).toBe(true);
    expect(p.share).toBe(1);
    expect(p.tomorrow).toBe(`From tomorrow: ${formatCurrency(486.67)} a day`);
  });

  it('has no tomorrow amount on the day before payday', () => {
    expect(todayProgress({ budget: 200, spent: 300, left: -100, tomorrowPerDay: null }).tomorrow).toBeNull();
  });

  it('fills the bar when there is nothing to spend today', () => {
    expect(todayProgress({ budget: 0, spent: 100, left: -100, tomorrowPerDay: 0 }).share).toBe(1);
  });
});
