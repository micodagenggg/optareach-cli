import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

export interface CliConfig {
  platform?: string;
  output?: "json" | "pretty";
}

export function defaultConfigPath(): string {
  return join(homedir(), ".config", "optareach", "config.json");
}

export async function loadConfig(path?: string): Promise<CliConfig> {
  const configPath = resolve(path ?? defaultConfigPath());
  let raw: string;
  try {
    raw = await readFile(configPath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new Error(`Cannot read config file ${configPath}: ${(error as Error).message}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON in config file ${configPath}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Config must be a JSON object with optional platform and output properties");
  }
  const input = parsed as Record<string, unknown>;
  if (input.platform !== undefined && (typeof input.platform !== "string" || !input.platform.trim())) {
    throw new Error("Config property 'platform' must be a non-empty string");
  }
  if (input.output !== undefined && input.output !== "json" && input.output !== "pretty") {
    throw new Error("Config property 'output' must be 'json' or 'pretty'");
  }
  return { platform: input.platform as string | undefined, output: input.output as CliConfig["output"] };
}
