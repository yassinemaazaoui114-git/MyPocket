import { getLocales } from 'expo-localization';

/** Amounts are whole thousandths of a unit (12.50 = 12500), so sums never drift and any currency fits. */
export type Milli = number;

export type Currency = { code: string; name: string; symbol: string; decimals: 0 | 2 | 3 };

export const CURRENCIES: Currency[] = [
  { code: 'USD', name: 'US dollar', symbol: '$', decimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2 },
  { code: 'GBP', name: 'British pound', symbol: '£', decimals: 2 },
  { code: 'AED', name: 'UAE dirham', symbol: 'AED', decimals: 2 },
  { code: 'ARS', name: 'Argentine peso', symbol: 'AR$', decimals: 2 },
  { code: 'AUD', name: 'Australian dollar', symbol: 'A$', decimals: 2 },
  { code: 'BDT', name: 'Bangladeshi taka', symbol: '৳', decimals: 2 },
  { code: 'BGN', name: 'Bulgarian lev', symbol: 'лв', decimals: 2 },
  { code: 'BHD', name: 'Bahraini dinar', symbol: 'BHD', decimals: 3 },
  { code: 'BRL', name: 'Brazilian real', symbol: 'R$', decimals: 2 },
  { code: 'CAD', name: 'Canadian dollar', symbol: 'CA$', decimals: 2 },
  { code: 'CHF', name: 'Swiss franc', symbol: 'CHF', decimals: 2 },
  { code: 'CLP', name: 'Chilean peso', symbol: 'CL$', decimals: 0 },
  { code: 'CNY', name: 'Chinese yuan', symbol: 'CN¥', decimals: 2 },
  { code: 'COP', name: 'Colombian peso', symbol: 'CO$', decimals: 0 },
  { code: 'CZK', name: 'Czech koruna', symbol: 'Kč', decimals: 2 },
  { code: 'DKK', name: 'Danish krone', symbol: 'kr', decimals: 2 },
  { code: 'DZD', name: 'Algerian dinar', symbol: 'DA', decimals: 2 },
  { code: 'EGP', name: 'Egyptian pound', symbol: 'E£', decimals: 2 },
  { code: 'GHS', name: 'Ghanaian cedi', symbol: 'GH₵', decimals: 2 },
  { code: 'HKD', name: 'Hong Kong dollar', symbol: 'HK$', decimals: 2 },
  { code: 'HUF', name: 'Hungarian forint', symbol: 'Ft', decimals: 0 },
  { code: 'IDR', name: 'Indonesian rupiah', symbol: 'Rp', decimals: 0 },
  { code: 'ILS', name: 'Israeli shekel', symbol: '₪', decimals: 2 },
  { code: 'INR', name: 'Indian rupee', symbol: '₹', decimals: 2 },
  { code: 'JOD', name: 'Jordanian dinar', symbol: 'JD', decimals: 3 },
  { code: 'JPY', name: 'Japanese yen', symbol: '¥', decimals: 0 },
  { code: 'KES', name: 'Kenyan shilling', symbol: 'KSh', decimals: 2 },
  { code: 'KRW', name: 'South Korean won', symbol: '₩', decimals: 0 },
  { code: 'KWD', name: 'Kuwaiti dinar', symbol: 'KD', decimals: 3 },
  { code: 'MAD', name: 'Moroccan dirham', symbol: 'DH', decimals: 2 },
  { code: 'MXN', name: 'Mexican peso', symbol: 'MX$', decimals: 2 },
  { code: 'MYR', name: 'Malaysian ringgit', symbol: 'RM', decimals: 2 },
  { code: 'NGN', name: 'Nigerian naira', symbol: '₦', decimals: 2 },
  { code: 'NOK', name: 'Norwegian krone', symbol: 'kr', decimals: 2 },
  { code: 'NZD', name: 'New Zealand dollar', symbol: 'NZ$', decimals: 2 },
  { code: 'PHP', name: 'Philippine peso', symbol: '₱', decimals: 2 },
  { code: 'PKR', name: 'Pakistani rupee', symbol: 'Rs', decimals: 2 },
  { code: 'PLN', name: 'Polish zloty', symbol: 'zł', decimals: 2 },
  { code: 'QAR', name: 'Qatari riyal', symbol: 'QR', decimals: 2 },
  { code: 'RON', name: 'Romanian leu', symbol: 'lei', decimals: 2 },
  { code: 'SAR', name: 'Saudi riyal', symbol: 'SR', decimals: 2 },
  { code: 'SEK', name: 'Swedish krona', symbol: 'kr', decimals: 2 },
  { code: 'SGD', name: 'Singapore dollar', symbol: 'S$', decimals: 2 },
  { code: 'THB', name: 'Thai baht', symbol: '฿', decimals: 2 },
  { code: 'TND', name: 'Tunisian dinar', symbol: 'DT', decimals: 3 },
  { code: 'TRY', name: 'Turkish lira', symbol: '₺', decimals: 2 },
  { code: 'TWD', name: 'New Taiwan dollar', symbol: 'NT$', decimals: 0 },
  { code: 'UAH', name: 'Ukrainian hryvnia', symbol: '₴', decimals: 2 },
  { code: 'VND', name: 'Vietnamese dong', symbol: '₫', decimals: 0 },
  { code: 'XOF', name: 'West African CFA franc', symbol: 'CFA', decimals: 0 },
  { code: 'ZAR', name: 'South African rand', symbol: 'R', decimals: 2 },
];

const locale = getLocales()[0];
export const DECIMAL = locale?.decimalSeparator || '.';
const GROUP = locale?.digitGroupingSeparator || (DECIMAL === ',' ? '.' : ',');

export const currencyOf = (code: string) => CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];

/** The phone's own currency when we list it, otherwise US dollars. */
export const guessCurrency = () => currencyOf(locale?.currencyCode ?? 'USD').code;

const NBSP = ' ';
const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP);
const prefix = (c: Currency) => c.symbol + (c.symbol.length > 1 && !/[$¥£₵]$/.test(c.symbol) ? NBSP : '');

type Options = { sign?: boolean; trim?: boolean };

/** `sign` adds a plus to money coming in; `trim` drops the decimals when they are all zero. */
export function format(amount: Milli, code: string, { sign, trim }: Options = {}) {
  const c = currencyOf(code);
  const fixed = (Math.abs(amount) / 1000).toFixed(c.decimals);
  const [whole, part] = fixed.split('.');
  const zero = Number(fixed) === 0;
  const tail = part && !(trim && Number(part) === 0) ? DECIMAL + part : '';
  const lead = zero ? '' : amount < 0 ? '−' : sign ? '+' : '';
  return lead + prefix(c) + group(whole) + tail;
}

/** Short axis labels: 950, 1.2K, 12K, 3M. */
export function compact(amount: Milli) {
  const n = Math.abs(amount) / 1000;
  const short = (v: number, unit: string) => String(v < 10 ? Math.round(v * 10) / 10 : Math.round(v)).replace('.', DECIMAL) + unit;
  if (n >= 1e9) return short(n / 1e9, 'B');
  if (n >= 1e6) return short(n / 1e6, 'M');
  if (n >= 1e4) return short(n / 1e3, 'K');
  return group(String(Math.round(n)));
}

// Typed amounts are kept as the keys that were pressed ("12.", "0.5"), always with a dot inside.

export const toMilli = (typed: string): Milli => Math.round(Number(typed || '0') * 1000);
export const fromMilli = (amount: Milli) => (amount ? String(amount / 1000).replace(/\.(\d)$/, '.$10') : '');

export function typeKey(typed: string, key: string, decimals: number): string {
  if (key === 'del') return typed.slice(0, -1);
  if (key === '.') return decimals === 0 || typed.includes('.') ? typed : (typed || '0') + '.';
  const next = typed === '0' ? key : typed + key;
  const [whole, part = ''] = next.split('.');
  return whole.length > 9 || part.length > decimals ? typed : next;
}

export function showTyped(typed: string, code: string) {
  const [whole, part] = (typed || '0').split('.');
  return { symbol: prefix(currencyOf(code)), digits: group(whole || '0') + (part === undefined ? '' : DECIMAL + part) };
}
