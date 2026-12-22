# OptaReach CLI

A small, read-only TypeScript command-line client for inspecting resources exposed by the OptaReach public API. It is built with Node.js and Commander.js and is **Built with the OptaReach API**.

> This project demonstrates platforms workflows using the OptaReach API for Multi Platform and related outreach operations. It inspects API data only; it does not create campaigns, send messages, reply, or mutate accounts.

[OptaReach](https://optareach.com) · [Documentation](https://docs.optareach.com/) · [API reference: supported platforms](https://docs.optareach.com/api-reference/platforms/list-supported-platforms)

## Features

- List supported platforms; inspect platform details and connected accounts.
- Inspect campaigns, campaign stats, targets, prospect lists and leads.
- Inspect conversations, conversation messages and unread summary.
- Read overview analytics.
- Configuration-file defaults and complete JSON response output.
- Explicit authentication, permission, not-found, validation, rate-limit, and upstream error reporting.

Only documented `GET` operations are currently exposed. The command-line interface does not automatically trigger outreach or make campaign changes. Although the broader project goal mentions jobs, the supplied API reference does not document a jobs-list endpoint, so this CLI does not claim to inspect jobs.

## Installation

Requires Node.js 18.17 or newer.

```sh
npm install
npm run build
```

For local development, invoke `npm start -- --help` after building. To install the CLI globally from a checkout, run `npm link`.

## Credentials and configuration

Set the workspace API key in the process environment. Do not commit it or put it in a config file.

```sh
export OPTAREACH_API_KEY='your-workspace-api-key'
```

`.env.example` documents the required variable; the CLI intentionally does not load `.env` files. Configure it through your shell or a secure secret manager.

Optional config JSON path: `~/.config/optareach/config.json` (or pass `--config path`). Supported properties are `platform` (default platform identifier) and `output` (`"pretty"` or `"json"`). Example:

```json
{
  "platform": "linkedin",
  "output": "pretty"
}
```

The platform example is illustrative; use an identifier supported by the API for your workspace. Command-line `--platform` overrides the configured default. `--json` overrides the output preference.

## Usage

```sh
optareach --help
optareach platforms list
optareach platforms show linkedin
optareach --platform linkedin platforms accounts
optareach campaigns list
optareach --platform linkedin campaigns show CAMPAIGN_ID
optareach --platform linkedin campaigns stats CAMPAIGN_ID
optareach --platform linkedin prospects lists
optareach --platform linkedin prospects leads LIST_ID
optareach --platform linkedin inbox conversations
optareach --platform linkedin inbox unread
optareach analytics --json
```

These commands make read-only requests and print the response returned by the API; IDs and platform values above are command examples, not seeded or live data. List commands that use API cursor pagination return the API's default page and do not silently claim to fetch every page. JSON output preserves the original response envelope and is suitable for scripting:

```sh
optareach --json --platform linkedin campaigns list
```

The CLI displays an explicit empty-result message for empty arrays/pages in pretty mode. It does not fabricate unavailable information. The API's own response content and pagination cursors are preserved in JSON output.

## Architecture

`src/index.ts` defines a read-only Commander command surface; `src/config.ts` validates local non-secret defaults; `src/client.ts` centralizes the API base, `x-api-key` header, response parsing and API error envelope; and `src/output.ts` renders raw response data without assuming undocumented resource fields. Credentials are read at runtime from `OPTAREACH_API_KEY` and never included in client output. All HTTP calls are GET requests to paths present in the supplied OptaReach OpenAPI reference.

The fixed service base is `https://optareach.com/api/v1`. No browser bundle or credential proxy is included.

## Screenshots

No screenshots are included. This repository is a terminal application and avoids presenting fabricated API results as screenshots.

## Project structure

```text
src/
  client.ts       OptaReach HTTP boundary and API errors
  config.ts       Non-secret JSON configuration
  index.ts        Commander CLI and documented read-only commands
  output.ts       JSON and human-readable response output
test/
  client.test.ts  Mocked transport success and API error coverage
  config.test.ts  Config parsing behavior
docs/
  devto.md        Local technical article
```

## Development and tests

```sh
npm test
```

Tests are deterministic, use mocked HTTP responses, and need no credentials or live service. No live integration test is provided. Consult the [OptaReach API documentation](https://docs.optareach.com/) for current platform support, API behavior and account guidance.

## Contributing

Issues and pull requests are welcome. Keep new API behavior tied to the published OpenAPI reference, add transport-mocked tests for response/error handling, and never commit API credentials or live customer data. Keep commands read-only unless a future change explicitly scopes and documents user-confirmed mutations.

## License

MIT; see [LICENSE](LICENSE).

## Explore OptaReach

Explore OptaReach at https://optareach.com
