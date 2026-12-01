/**
 * Error text that is safe to log. Drizzle query errors embed the query params
 * (fact values, names, phones), so for those only the Postgres error code is kept.
 */
export function errorLabel(error: unknown): string {
  if (!(error instanceof Error)) return "UnknownError";
  if (error.message.startsWith("Failed query")) {
    const code = (error.cause as { code?: string } | undefined)?.code ?? "unknown";
    return `${error.name}: query failed (pg ${code})`;
  }
  return `${error.name}: ${error.message.slice(0, 200)}`;
}
