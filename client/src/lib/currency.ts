const currencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const compactCurrencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const wholeCurrencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const formatCurrency = (value: number) => currencyFormat.format(value);
export const formatCompactCurrency = (value: number) =>
  compactCurrencyFormat.format(value);

/** For headline figures, where cents are noise. */
export const formatWholeCurrency = (value: number) =>
  wholeCurrencyFormat.format(value);
