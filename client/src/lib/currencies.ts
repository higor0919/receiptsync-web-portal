export const CURRENCY_SYMBOLS: Record<string, string> = {
  JPY: '\u00a5', CNY: '\u00a5', USD: '$', CAD: 'C$', AUD: 'A$',
  EUR: '\u20ac', GBP: '\u00a3', KRW: 'KRW ', INR: 'INR ', THB: 'THB ',
  MXN: 'MX$', BRL: 'R$', SGD: 'S$', HKD: 'HK$', TWD: 'NT$',
  CHF: 'CHF', SEK: 'kr', NOK: 'kr', DKK: 'kr', NZD: 'NZ$',
  PHP: 'PHP ', ZAR: 'R',
};

export const SUPPORTED_CURRENCIES = Object.entries(CURRENCY_SYMBOLS).map(
  ([code, symbol]) => ({ code, label: `${code} (${symbol.trim()})` })
);

export function formatAmount(amount: number, currency = 'JPY'): string {
  const symbol = CURRENCY_SYMBOLS[currency?.toUpperCase()] ?? currency ?? '$';
  const decimals = (currency === 'JPY' || currency === 'KRW') ? 0 : 2;
  return `${symbol}${amount.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}
