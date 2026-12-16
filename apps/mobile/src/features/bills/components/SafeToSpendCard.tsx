import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { Button, Modal } from '@/components/ui';
import { useToast } from '@/features/toast/hooks/useToast';
import { formatCurrency, getLocalISODate } from '@/shared/utils/categories';
import { useSafeToSpend } from '../hooks/useBills';
import type { PayItem, ReservedBill, SafeToSpend } from '../types';
import { formatShortDate } from '../utils/billLabels';
import RecordPayModal from './RecordPayModal';
import { scheduleShortName } from '../utils/payScheduleLabels';
import { todayProgress } from '../utils/todayLabels';

function BreakdownLine({ label, value, minus, bold }: { label: string; value: number; minus?: boolean; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, gap: 12 }}>
      <Text style={{ flex: 1, fontSize: bold ? 15 : 14, fontWeight: bold ? '700' : '400', color: bold ? '#111827' : '#4B5563' }}>
        {label}
      </Text>
      <Text style={{ fontSize: bold ? 15 : 14, fontWeight: bold ? '700' : '500', color: minus ? '#DC2626' : '#111827' }}>
        {minus ? '−' : ''}{formatCurrency(value)}
      </Text>
    </View>
  );
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: '#E5E7EB', marginVertical: 6 }} />;
}

function BillLines({ bills }: { bills: ReservedBill[] }) {
  return (
    <>
      {bills.map((bill) => (
        <BreakdownLine
          key={`${bill.billId}-${bill.dueDate}`}
          label={`${bill.name} · ${bill.overdue ? 'overdue ' : ''}${formatShortDate(bill.dueDate)}`}
          value={bill.amount}
          minus
        />
      ))}
    </>
  );
}

function SavingsLine({ safe }: { safe: SafeToSpend }) {
  if (safe.savingsTarget <= 0) return null;
  const label =
    safe.savingsMoved > 0
      ? `Savings still to set aside (${formatCurrency(safe.savingsMoved)} of ${formatCurrency(safe.savingsTarget)} moved)`
      : 'Savings to set aside';
  return <BreakdownLine label={label} value={safe.savingsReserved} minus />;
}

/** The balance-based amount: what the wallets can actually cover. */
function BalanceBreakdown({ safe, title }: { safe: SafeToSpend; title: string }) {
  return (
    <View>
      <BreakdownLine label="Balance in counted wallets" value={safe.balance} />
      <BillLines bills={safe.bills} />
      <SavingsLine safe={safe} />
      <Divider />
      {/* Servers before the salary plan don't send balanceLeft. */}
      <BreakdownLine label={title} value={safe.balanceLeft ?? safe.spendable} bold />
    </View>
  );
}

function SalaryBreakdown({ safe }: { safe: SafeToSpend }) {
  const savingsPerPayday = safe.savingsTarget - safe.extraSaved;
  return (
    <View>
      <Text style={{ fontSize: 13, fontWeight: '600', color: '#6B7280', marginBottom: 4 }}>
        This pay period · {formatShortDate(safe.periodStart)} to {formatShortDate(safe.nextPayday)}
      </Text>
      {safe.salary > 0 && <BreakdownLine label="Salary" value={safe.salary} />}
      {(safe.regularIncome ?? []).map((income) => (
        <BreakdownLine
          key={`${income.name}-${income.date}`}
          label={`${income.name} · ${formatShortDate(income.date)}`}
          value={income.amount}
        />
      ))}
      {safe.payEstimated && (
        <Text style={{ fontSize: 12, color: '#B45309', paddingBottom: 4 }}>
          Expected: {formatCurrency(safe.expectedPay ?? safe.salary)}, recorded so far {formatCurrency(safe.salaryRecorded ?? safe.incomeRecorded)}.
          Record each one as income when it arrives.
        </Text>
      )}
      {safe.extraIncome > 0 && <BreakdownLine label="Extra income (overtime, bonus)" value={safe.extraIncome} />}
      <BillLines bills={safe.periodBills} />
      {savingsPerPayday > 0 && <BreakdownLine label="Savings" value={savingsPerPayday} minus />}
      {safe.extraSaved > 0 && <BreakdownLine label="Saved from extra income" value={safe.extraSaved} minus />}
      <Divider />
      <BreakdownLine label="Spending money this period" value={safe.spendingMoney} bold />
      <BreakdownLine label="Spent since payday" value={safe.spentSincePayday} minus />
      <Divider />
      <BreakdownLine label="Left to spend" value={safe.plannedLeft} bold />

      {safe.limitedByBalance && (
        <View style={{ marginTop: 16 }}>
          <Text style={{ fontSize: 13, color: '#B45309', marginBottom: 4 }}>
            Your wallets hold less than that, so Safe to Spend shows what they can cover:
          </Text>
          <BalanceBreakdown safe={safe} title="Covered by your wallets" />
        </View>
      )}
    </View>
  );
}

/** Today's spending against the day's amount, with a bar. */
function TodayLine({ safe }: { safe: SafeToSpend }) {
  if (!safe.todaySpending) return null;
  const today = todayProgress(safe.todaySpending);
  const color = today.over ? '#B91C1C' : '#047857';
  return (
    <View style={{ marginTop: 12 }} accessible accessibilityLabel={[today.label, today.tomorrow].filter(Boolean).join('. ')}>
      <Text style={{ fontSize: 14, fontWeight: '600', color }}>{today.label}</Text>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: '#FFFFFFB3', marginTop: 6, overflow: 'hidden' }}>
        <View style={{ width: `${Math.round(today.share * 100)}%`, height: '100%', borderRadius: 4, backgroundColor: today.over ? '#DC2626' : '#10B981' }} />
      </View>
      {today.tomorrow && <Text style={{ fontSize: 12, color, marginTop: 4 }}>{today.tomorrow}</Text>}
    </View>
  );
}

function Breakdown({ safe }: { safe: SafeToSpend }) {
  const daily = safe.todaySpending?.budget ?? safe.perDay;
  return (
    <View>
      {safe.mode === 'salary' ? (
        <SalaryBreakdown safe={safe} />
      ) : (
        <BalanceBreakdown safe={safe} title={`Safe to spend until ${formatShortDate(safe.nextPayday)}`} />
      )}
      <Text style={{ fontSize: 13, color: '#6B7280', marginTop: 10 }}>
        {safe.daysLeft} day{safe.daysLeft === 1 ? '' : 's'} left, so about {formatCurrency(Math.max(daily, 0))} a day.
        Today’s amount is set at the start of the day, so it stays the same as you spend. What you don’t spend today
        is added to the coming days, and going over lowers them. Bill payments, transfers and wallets set to not count, like savings, aren’t treated as spending.
      </Text>
    </View>
  );
}

export function SafeToSpendCard() {
  const router = useRouter();
  const toast = useToast();
  const { data: safe } = useSafeToSpend();
  const [showBreakdown, setShowBreakdown] = useState(false);
  // The salary being recorded before payday.
  const [earlyPay, setEarlyPay] = useState<PayItem | null>(null);

  // Older servers don't have this yet, and there's nothing to show until it loads.
  if (!safe) return null;

  if (!safe.configured) {
    return (
      <Pressable
        onPress={() => router.push('/pay-settings')}
        accessibilityRole="button"
        className="active:opacity-70"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#EFF6FF', borderRadius: 16, padding: 16, marginBottom: 16 }}
      >
        <MaterialCommunityIcons name="calendar-cursor" size={24} color="#2563EB" />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E3A8A' }}>See how much is safe to spend</Text>
          <Text style={{ fontSize: 13, color: '#3B82F6', marginTop: 2 }}>Set your payday and salary to get a daily amount.</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color="#93C5FD" />
      </Pressable>
    );
  }

  const short = safe.spendable < 0;
  const tone = short ? '#B91C1C' : '#047857';
  const note = safe.limitedByBalance
    ? 'Limited by your wallet balance'
    : safe.mode === 'salary' && safe.payEstimated
      ? 'Using your expected pay until you record it'
      : null;

  return (
    <>
      <Pressable
        onPress={() => setShowBreakdown(true)}
        accessibilityRole="button"
        accessibilityHint="Shows how this is worked out"
        className="active:opacity-80"
        style={{ backgroundColor: short ? '#FEF2F2' : '#ECFDF5', borderRadius: 20, padding: 18, marginBottom: 16 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: tone }}>Safe to spend</Text>
          {/* Which pay type is in use, since the two plan very differently. */}
          <Pressable
            onPress={() => router.push('/pay-settings')}
            accessibilityRole="button"
            accessibilityLabel={`Pay type: ${scheduleShortName(safe.paySchedule)}. Change in Pay settings`}
            hitSlop={8}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFFFFB3', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}
          >
            <MaterialCommunityIcons name={safe.paySchedule === 'irregular' ? 'calendar-month' : 'calendar-range'} size={12} color={tone} />
            <Text style={{ fontSize: 11, fontWeight: '600', color: tone }}>{scheduleShortName(safe.paySchedule)}</Text>
          </Pressable>
        </View>
        {short ? (
          <>
            <Text style={{ fontSize: 28, fontWeight: '800', color: '#B91C1C', letterSpacing: -0.5, marginTop: 2 }}>
              {formatCurrency(-safe.spendable)} over
            </Text>
            <Text style={{ fontSize: 13, color: '#B91C1C', marginTop: 4 }}>
              {safe.mode === 'salary'
                ? `You've spent more than this pay allows before ${formatShortDate(safe.nextPayday)}.`
                : `Bills and savings before ${formatShortDate(safe.nextPayday)} are more than your balance.`}
            </Text>
          </>
        ) : (
          <>
            <Text style={{ fontSize: 30, fontWeight: '800', color: '#065F46', letterSpacing: -0.5, marginTop: 2 }}>
              {formatCurrency(safe.todaySpending?.budget ?? safe.perDay)}
              <Text style={{ fontSize: 16, fontWeight: '600' }}> / day</Text>
            </Text>
            <TodayLine safe={safe} />
            <Text style={{ fontSize: 13, color: tone, marginTop: 8 }}>
              {formatCurrency(safe.spendable)} left until payday on {formatShortDate(safe.nextPayday)} · {safe.daysLeft} day
              {safe.daysLeft === 1 ? '' : 's'}
            </Text>
          </>
        )}
        {!!safe.nextPaydayNote && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
            <MaterialCommunityIcons name="calendar-arrow-left" size={14} color={tone} />
            <Text style={{ fontSize: 12, color: tone }}>{safe.nextPaydayNote}</Text>
          </View>
        )}
        {note && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
            <MaterialCommunityIcons name="information-outline" size={14} color={tone} />
            <Text style={{ fontSize: 12, color: tone }}>{note}</Text>
          </View>
        )}
        <Text style={{ fontSize: 12, color: tone, marginTop: 8, opacity: 0.8 }}>Tap for details</Text>
      </Pressable>

      {safe.earlyPay && (
        <Pressable
          onPress={() => setEarlyPay(safe.earlyPay ?? null)}
          accessibilityRole="button"
          accessibilityHint="Records your salary now and starts the next pay period today"
          className="active:opacity-70"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -8, marginBottom: 16, paddingHorizontal: 4 }}
        >
          <MaterialCommunityIcons name="cash-fast" size={16} color="#2563EB" />
          <Text style={{ flex: 1, fontSize: 13, color: '#2563EB' }}>Got paid early? Record your salary now</Text>
        </Pressable>
      )}

      <Pressable
        onPress={() => router.push('/safe-to-spend-history')}
        accessibilityRole="button"
        className="active:opacity-70"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -8, marginBottom: 16, paddingHorizontal: 4 }}
      >
        <MaterialCommunityIcons name="history" size={16} color="#2563EB" />
        <Text style={{ flex: 1, fontSize: 13, color: '#2563EB' }}>Pay period history: see how past paydays went</Text>
        <MaterialCommunityIcons name="chevron-right" size={16} color="#93C5FD" />
      </Pressable>

      <RecordPayModal
        item={earlyPay}
        startDate={getLocalISODate()}
        onClose={() => setEarlyPay(null)}
        onRecorded={(item) => toast.success(`${item.name} recorded. Your new pay period starts today.`)}
      />

      {safe.mode === 'balance' && (
        <Pressable
          onPress={() => router.push('/pay-settings')}
          accessibilityRole="button"
          className="active:opacity-70"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -8, marginBottom: 16, paddingHorizontal: 4 }}
        >
          <MaterialCommunityIcons name="cash-plus" size={16} color="#2563EB" />
          <Text style={{ flex: 1, fontSize: 13, color: '#2563EB' }}>Add your salary to plan from each payday</Text>
        </Pressable>
      )}

      <Modal visible={showBreakdown} onClose={() => setShowBreakdown(false)} title="How it's worked out">
        <Breakdown safe={safe} />
        <View style={{ marginTop: 16 }}>
          <Button
            title="See pay period history"
            variant="outline"
            onPress={() => {
              setShowBreakdown(false);
              router.push('/safe-to-spend-history');
            }}
          />
        </View>
      </Modal>
    </>
  );
}
