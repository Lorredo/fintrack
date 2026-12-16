package services

import "testing"

func TestDayBudget(t *testing.T) {
	ptr := func(v float64) *float64 { return &v }
	cases := []struct {
		name             string
		spendable, spent float64
		daysLeft         int
		budget, left     float64
		tomorrow         *float64
	}{
		// ₱5,000 at the start of the day over 10 days is ₱500 today. Spending
		// ₱320 leaves ₱180 today, and the ₱180 unspent spreads over 9 days.
		{"under", 4680, 320, 10, 500, 180, ptr(520)},
		{"nothing spent", 5000, 0, 10, 500, 500, ptr(555.56)},
		// Going ₱120 over today lowers the coming days.
		{"over", 4380, 620, 10, 500, -120, ptr(486.67)},
		// Payday is tomorrow: there's no "from tomorrow".
		{"last day", 200, 300, 1, 500, 200, nil},
		// Already short before today: nothing to spend, all of it is over.
		{"short", -500, 100, 5, 0, -100, ptr(0)},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got := dayBudget(c.spendable, c.spent, c.daysLeft)
			if got.Budget != c.budget || got.Spent != c.spent || got.Left != c.left {
				t.Fatalf("got budget %v spent %v left %v, want %v %v %v", got.Budget, got.Spent, got.Left, c.budget, c.spent, c.left)
			}
			if (got.TomorrowPerDay == nil) != (c.tomorrow == nil) ||
				(got.TomorrowPerDay != nil && *got.TomorrowPerDay != *c.tomorrow) {
				t.Fatalf("tomorrow = %v, want %v", got.TomorrowPerDay, c.tomorrow)
			}
		})
	}
}
