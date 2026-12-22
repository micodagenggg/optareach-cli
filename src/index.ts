#!/usr/bin/env node
import { Command, InvalidArgumentError } from "commander";
import { loadConfig } from "./config";
import { ApiError, OptaReachClient } from "./client";
import { printResult } from "./output";

const program = new Command();
program.name("optareach").description("Inspect OptaReach platforms and outreach resources.").version("1.0.0");
program.option("--config <path>", "config JSON file (defaults to ~/.config/optareach/config.json)");
program.option("--platform <platform>", "platform identifier (overrides config)");
program.option("--json", "print the complete API response as JSON");

const resourceCommands = program.command("platforms").description("Inspect supported platforms and platform resources");
resourceCommands.command("list").description("List supported platforms").action(async () => {
  await runRequest("/platforms", false);
});
resourceCommands.command("show <platform>").description("Get platform details").action(async (platform: string) => {
  await runRequest(`/platforms/${segment(platform)}`, false);
});
resourceCommands.command("accounts [platform]").description("List connected accounts for a platform").action(async (platform?: string) => {
  const selected = await requiredPlatform(platform);
  await runRequest(`/platforms/${segment(selected)}/accounts`, false);
});

const campaigns = program.command("campaigns").description("Inspect campaigns (read-only)");
campaigns.command("list").description("List campaigns").action(async () => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/campaigns`, false);
});
campaigns.command("show <campaignId>").description("Get a campaign").action(async (id: string) => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/campaigns/${segment(id)}`, false);
});
campaigns.command("stats <campaignId>").description("Get campaign stats").action(async (id: string) => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/campaigns/${segment(id)}/stats`, false);
});
campaigns.command("targets <campaignId>").description("List campaign targets (API default page)").action(async (id: string) => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/campaigns/${segment(id)}/targets`, false);
});

const prospects = program.command("prospects").description("Inspect prospect lists and leads (read-only)");
prospects.command("lists").description("List prospect lists").action(async () => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/prospect-lists`, false);
});
prospects.command("list <listId>").description("Get one prospect list").action(async (id: string) => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/prospect-lists/${segment(id)}`, false);
});
prospects.command("leads <listId>").description("List leads in a prospect list (API default page)").action(async (id: string) => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/prospect-lists/${segment(id)}/leads`, false);
});

const inbox = program.command("inbox").description("Inspect conversations and unread summary (read-only)");
inbox.command("conversations").description("List conversations (API default page)").action(async () => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/conversations`, false);
});
inbox.command("unread").description("Get unread summary").action(async () => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/inbox/unread-summary`, false);
});
inbox.command("messages <conversationId>").description("Get messages in a conversation").action(async (id: string) => {
  const p = await requiredPlatform(); await runRequest(`/platforms/${segment(p)}/conversations/${segment(id)}/messages`, false);
});

program.command("analytics").description("Get overview analytics").action(async () => {
  await runRequest("/analytics/overview", true);
});

function segment(value: string): string { return encodeURIComponent(value); }
let client: OptaReachClient | undefined;
let selectedOutput: "json" | "pretty" = "pretty";
async function setup(): Promise<void> {
  const options = program.opts<{ config?: string; platform?: string; json?: boolean }>();
  const config = await loadConfig(options.config);
  if (options.platform !== undefined) config.platform = options.platform;
  selectedOutput = options.json ? "json" : config.output ?? "pretty";
  const apiKey = process.env.OPTAREACH_API_KEY;
  if (!apiKey) throw new Error("OPTAREACH_API_KEY is required. Set it in your environment; see .env.example.");
  client = new OptaReachClient(apiKey);
}
async function requiredPlatform(argument?: string): Promise<string> {
  const explicit = argument;
  if (explicit) return explicit;
  const options = program.opts<{ config?: string; platform?: string }>();
  const config = await loadConfig(options.config);
  const platform = options.platform ?? config.platform;
  if (!platform) throw new Error("A platform is required. Use --platform <platform> or configure 'platform' in your config file.");
  return platform;
}
async function runRequest(path: string, noPlatform: boolean): Promise<void> {
  if (!noPlatform) await setup(); else await setup();
  const response = await client!.get(path);
  printResult(response, selectedOutput);
}
program.configureOutput({
  writeErr: (text) => process.stderr.write(text),
});
program.showHelpAfterError();
program.parseAsync(process.argv).catch((error: unknown) => {
  if (error instanceof ApiError) {
    const category = error.status === 401 ? "Authentication" : error.status === 403 ? "Permission" : error.status === 422 ? "Validation" : error.status === 429 ? "Rate limit" : error.status >= 500 ? "Upstream" : "API";
    process.stderr.write(`${category} error: ${error.message}${error.code ? ` [${error.code}]` : ""}\n`);
    process.exitCode = 1;
    return;
  }
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
