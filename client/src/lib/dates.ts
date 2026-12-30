const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

/** An ISO date from the API, e.g. "Dec 30, 2026". */
export const formatDate = (value: string) => dateFormat.format(new Date(value));
