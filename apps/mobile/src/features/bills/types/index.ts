export type BillFrequency = 'weekly' | 'monthly' | 'yearly';
export type BillStatus = 'overdue' | 'due_soon' | 'upcoming' | 'paused';
export type PaySchedule = 'semi_monthly' | 'irregular';

export interface Bill {
  id: string;
  accountId: string | null;
  name: string;
  category: string;
  amount: number;
  frequency: BillFrequency;
  /** The first due date, YYYY-MM-DD. */
  startDate: string;
  remindDaysBefore: number;
  active: boolean;
  notes: string | null;
  /** The earliest unpaid due date, which may be overdue. */
  nextDue: string;
  /** Days from today to nextDue, negative when overdue. */
  daysUntil: number;
  overdueCount: number;
  status: BillStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBillInput {
  accountId?: string | null;
  name: string;
  category?: string;
  amount: number;
  frequency: BillFrequency;
  startDate: string;
  remindDaysBefore?: number;
  notes?: string | null;
}

export interface UpdateBillInput extends Partial<CreateBillInput> {
  id: string;
  active?: boolean;
}

export interface PayBillInput {
  id: string;
  dueDate: string;
  date: string;
  amount?: number;
  accountId?: string;
}

export interface SkipBillInput {
  id: string;
  dueDate: string;
}

/** Pay besides the salary that arrives every month, such as an allowance. */
export interface RegularIncome {
  name: string;
  amount: number;
  /** 'day': on day `day` of the month. 'weekday': the `nth` `weekday`, where nth 5 is the last. */
  kind: 'day' | 'weekday';
  day?: number;
  nth?: number;
  /** 0 is Sunday. */
  weekday?: number;
  /** The wallet it lands in; null or missing means the salary's wallet. */
  accountId?: string | null;
}

export interface ExpectedIncome {
  name: string;
  amount: number;
  date: string;
}

export interface PaySettings {
  paySchedule: PaySchedule | null;
  savingsPerPayday: number;
  billReminders: boolean;
  /** 0 means Safe to Spend uses wallet balances only. */
  salaryPerPayday: number;
  /** Share of income above the salary (overtime, bonuses) that goes to savings. */
  extraToSavingsPercent: 0 | 50 | 100;
  regularIncomes: RegularIncome[];
  /** The wallet the salary lands in, for Record pay. Send '' to clear it. */
  salaryAccountId: string | null;
}

export interface ReservedBill {
  billId: string;
  name: string;
  dueDate: string;
  amount: number;
  overdue: boolean;
}

/**
 * Today's spending against the day's amount. The budget is set from what was
 * left at the start of the day, so it doesn't shrink as expenses are added.
 */
export interface DaySpending {
  budget: number;
  spent: number;
  /** Negative once today's amount is passed. */
  left: number;
  /** The daily amount from tomorrow, after today's spending; null when payday is tomorrow. */
  tomorrowPerDay: number | null;
}

export interface SafeToSpend {
  configured: boolean;
  paySchedule: PaySchedule | null;
  today: string;
  nextPayday: string;
  /** Why payday isn't on the 15th or 30th, e.g. "Moved from Nov 30 · Bonifacio Day". */
  nextPaydayNote?: string;
  daysLeft: number;
  /** The next salary while it can still be recorded early (within a week). */
  earlyPay?: PayItem | null;
  balance: number;
  billsReserved: number;
  savingsTarget: number;
  savingsMoved: number;
  savingsReserved: number;
  spendable: number;
  perDay: number;
  /** Today's spending against the day's amount. Older servers don't send it. */
  todaySpending?: DaySpending;
  bills: ReservedBill[];

  mode: 'salary' | 'balance';
  periodStart: string;
  /** The balance-based amount, which also caps the salary plan. */
  balanceLeft: number;
  limitedByBalance: boolean;

  // Salary mode.
  salary: number;
  incomeRecorded: number;
  /** Salary and allowances recorded so far, without extra income. Older servers leave it out. */
  salaryRecorded?: number;
  /** True until the salary has been recorded as income this period. */
  payEstimated: boolean;
  /** Salary plus the regular income due this period. */
  expectedPay: number;
  regularIncome: ExpectedIncome[];
  pay: number;
  extraIncome: number;
  extraSaved: number;
  billsThisPeriod: number;
  periodBills: ReservedBill[];
  spendingMoney: number;
  spentSincePayday: number;
  plannedLeft: number;
}

/** A salary or allowance due on a date, for Record pay. */
export interface PayItem {
  /** 'salary', or 'income:' plus the allowance's name in lower case. */
  key: string;
  name: string;
  kind: 'salary' | 'allowance';
  amount: number;
  /** When it arrives: the working day before when the due date is a weekend or holiday. */
  date: string;
  /** The date it's scheduled for, which the server records it under. Older servers leave it out. */
  payDate?: string;
  accountId: string | null;
}

export interface PendingPay {
  /** Due today or earlier this pay period, not yet recorded. */
  pending: PayItem[];
  /** Due after today, this period and the next. */
  upcoming: PayItem[];
}

export interface RecordPayInput {
  key: string;
  payDate: string;
  date: string;
  amount?: number;
  accountId?: string;
}

/** How one pay period turned out, for Pay period history. */
export interface PayPeriodSummary {
  start: string;
  /** The last day, inclusive. */
  end: string;
  current: boolean;
  daysLeft: number;
  /** False without a salary or regular income; result is then what was kept. */
  hasPlan: boolean;
  /** No plan was saved for this period, so current settings were used. */
  planEstimated: boolean;
  received: number;
  extraIncome: number;
  pay: number;
  payEstimated: boolean;
  /** Bills, paluwagan contributions and utang paid back. */
  bills: number;
  savingsTarget: number;
  movedToSavings: number;
  spendingMoney: number;
  spent: number;
  /** Spending money − spent: positive is under plan, negative is over. */
  result: number;
}

export interface SafeToSpendHistory {
  periods: PayPeriodSummary[];
  /** Pass as `before` for older periods; null when there are none. */
  nextBefore: string | null;
  totals: { periods: number; under: number; over: number; result: number; movedToSavings: number };
}
