export function printResult(payload: unknown, mode: "json" | "pretty"): void {
  if (mode === "json") {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    return;
  }
  const data = payload && typeof payload === "object" && "data" in payload
    ? (payload as { data: unknown }).data : payload;
  if (Array.isArray(data)) {
    if (data.length === 0) {
      process.stdout.write("No results returned.\n");
      return;
    }
    process.stdout.write(`${data.map((item) => JSON.stringify(item)).join("\n")}\n`);
    return;
  }
  if (data && typeof data === "object" && "items" in data && Array.isArray((data as { items: unknown }).items)) {
    const page = data as { items: unknown[]; total?: unknown; nextCursor?: unknown };
    if (page.items.length === 0) {
      process.stdout.write("No results returned on this page.\n");
    } else {
      process.stdout.write(`${page.items.map((item) => JSON.stringify(item)).join("\n")}\n`);
    }
    if (page.total !== undefined) process.stdout.write(`Total: ${String(page.total)}\n`);
    if (page.nextCursor !== undefined) process.stdout.write("More results are available (nextCursor present).\n");
    return;
  }
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}
