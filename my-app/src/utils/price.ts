/** The store sells in one currency; change it here. */
export const CURRENCY = "UAH";

const formatter = new Intl.NumberFormat("uk-UA", {style: "currency", currency: CURRENCY});

/** "1 299,50 ₴" for 1299.5. Products created before prices existed have 0: show a placeholder for them. */
export const formatPrice = (price: number): string =>
    price > 0 ? formatter.format(price) : "No price yet";

/** "12,5" or " 12.50 " → "12.50"-like string the backend parses; people often type a comma. */
export const normalizePrice = (value: string): string => value.trim().replace(",", ".");
