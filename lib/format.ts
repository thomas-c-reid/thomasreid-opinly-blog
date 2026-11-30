const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** "30 November 2026". Fixed locale and timezone, so server output is deterministic. */
export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));
