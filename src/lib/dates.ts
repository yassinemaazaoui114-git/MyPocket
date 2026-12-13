/** Days are local calendar days written as YYYY-MM-DD, months as YYYY-MM. */
const pad = (n: number) => String(n).padStart(2, '0');

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toDay(new Date());
export const monthOf = (day: string) => day.slice(0, 7);
export const dayNumber = (day: string) => Number(day.slice(8));

function parse(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
}

export function addDays(day: string, by: number) {
  const d = parse(day);
  d.setDate(d.getDate() + by);
  return toDay(d);
}

export function addMonths(month: string, by: number) {
  const d = parse(`${month}-01`);
  d.setMonth(d.getMonth() + by);
  return monthOf(toDay(d));
}

export function daysIn(month: string) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** A day of the month, or that month's last day when it is shorter. */
export const dayIn = (month: string, dom: number) => `${month}-${pad(Math.min(dom, daysIn(month)))}`;
/** The first time that day of the month comes, `from` included. */
export function nextOn(dom: number, from: string) {
  const here = dayIn(monthOf(from), dom);
  return here >= from ? here : dayIn(addMonths(monthOf(from), 1), dom);
}
/** 1st, 2nd, 3rd, 11th. */
export const nth = (n: number) => `${n}${n > 10 && n < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
export const dayAndMonth = (day: string) => `${dayNumber(day)} ${monthName(monthOf(day))}`;

export const monthName = (month: string) => MONTHS[Number(month.slice(5)) - 1];
export const monthShort = (month: string) => monthName(month).slice(0, 3);
export function monthLabel(month: string) {
  const year = month.slice(0, 4);
  return year === today().slice(0, 4) ? monthName(month) : `${monthName(month)} ${year}`;
}

export const weekdayShort = (day: string) => WEEKDAYS[parse(day).getDay()].slice(0, 3);

export function dayLabel(day: string) {
  const now = today();
  if (day === now) return 'Today';
  if (day === addDays(now, -1)) return 'Yesterday';
  const d = parse(day);
  const year = day.slice(0, 4) === now.slice(0, 4) ? '' : ` ${day.slice(0, 4)}`;
  return `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${year}`;
}
