'use client';
import { MONTHS, yearOptions } from '@/lib/dates';

export default function PeriodPicker({ year, month, onChange, allowAll = false }) {
  const years = yearOptions();
  if (year && !years.includes(Number(year))) years.push(Number(year));
  return (
    <>
      <select value={month} onChange={(e) => onChange({ year, month: e.target.value ? Number(e.target.value) : '' })} aria-label="חודש">
        {allowAll && <option value="">כל החודשים</option>}
        {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
      </select>
      <select value={year} onChange={(e) => onChange({ month, year: e.target.value ? Number(e.target.value) : '' })} aria-label="שנה">
        {allowAll && <option value="">כל השנים</option>}
        {years.sort().map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
    </>
  );
}
