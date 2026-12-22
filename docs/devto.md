---
title: "Building OptaReach CLI with the OptaReach API"
description: "A practical developer walkthrough of optareach cli, including API boundaries, state handling, and production edge cases."
tags: api, typescript, webdev, sales
published: false
---

# Building OptaReach CLI with the OptaReach API

A CLI is a useful way to make an API integration inspectable. Instead of beginning with dashboards or mutation workflows, this project starts with a narrower question: can a developer query the OptaReach platform resources that the public API documents, while making credentials, errors, and incomplete data visible?

The result is OptaReach CLI, a Node.js and TypeScript command-line tool built with Commander.js. It is a small read-only client, not an alternate outreach engine. The code is in this repository; OptaReach information is at [optareach.com](https://optareach.com), and the [documentation](https://docs.optareach.com/) describes the service. The platform listing reference used to orient this project is [here](https://docs.optareach.com/api-reference/platforms/list-supported-platforms).

## Start from the contract

The first design decision is to treat the published OpenAPI description as the boundary, not as a hint for guessing what might exist. The API reference documents `GET /api/v1/platforms`, platform details and accounts, campaigns and stats, prospect lists and leads, conversations, unread summary, and overview analytics. Those are the inspection operations the CLI exposes.

The difference matters. A CLI can easily become an unsafe collection of speculative actions: guessing fields, adding convenience defaults that are not in the contract, or turning a read command into an accidental send. Here, every request is a GET against a documented path. There are no campaign creation, pause, resume, message-send, reply, import, or delete commands. The command-line interface does not silently mutate user resources. Expanding that surface should require a documented endpoint, explicit user intent, and tests around the request boundary.

The broader product goal can mention jobs, but an integration should not claim access merely because a feature sounds useful. The supplied API reference does not describe a jobs-list endpoint, so the current tool does not offer a jobs command. That limitation is visible rather than papered over with a guessed route.

## Keep the API boundary small

`src/client.ts` centralizes the service base URL, authentication header, response parsing and error conversion. The documented server-to-server authentication mechanism is the `x-api-key` header. `OPTAREACH_API_KEY` is read only from the process environment, and the client does not print it or put it into URL parameters. The local JSON config is deliberately limited to a default platform and output mode; credentials do not belong in it.

This division is helpful for code review. The command layer chooses among paths from the documented resource tree; the client is the only place that performs HTTP; and the output layer does not reinterpret API resources as a home-grown schema. A fake transport can be passed into client tests without changing command behavior or making requests to a real account.

The client returns the API response envelope rather than pretending to know every resource's shape. The reference describes many resource types as objects without enumerating all their fields. Keeping that content intact is safer than flattening it based on assumptions. In JSON mode, a caller receives the complete response as returned. Pretty mode unwraps the documented top-level `data` envelope and prints returned items without claiming field-specific semantics.

The same restraint applies to query parameters. For example, campaign-target and lead endpoints document cursor options, but this initial CLI uses each endpoint's default page rather than introducing partial pagination controls. It preserves the server response—including an available cursor—in JSON output. Pretty output notes that a cursor exists, and it does not imply that the CLI has collected every page.

## Model errors as outcomes

Successful HTTP status is only one possible state. The API's documented error envelope can include a code, message and optional details. The CLI preserves those values and labels common statuses distinctly: authentication failures, permission denials, not-found responses, validation errors, rate limiting and upstream failures. A malformed JSON response also produces a visible error rather than an empty success.

This is not a retry framework. Automatically retrying a rate-limited request without knowing the provider's retry guidance could worsen the situation; silently treating a 403 as an empty list would be even more misleading. The current behavior reports the outcome and exits unsuccessfully, leaving retry timing and access remediation to the operator and documented service guidance. Network-level errors also surface rather than being converted into an empty resource.

An empty result is different from an unavailable result. Empty arrays or pages receive an explicit message in pretty mode. An API error remains an error. The CLI avoids an invented progress display that would imply details it cannot know: a request either returns or reports the transport/API failure. For individual resources, it prints the returned data without promising that a value exists for an unspecified field.

## A deliberately small command surface

Representative invocations look like this:

```sh
export OPTAREACH_API_KEY='your-workspace-api-key'
optareach platforms list
optareach --platform linkedin campaigns list
optareach --platform linkedin prospects lists
optareach --platform linkedin inbox conversations
optareach analytics --json
```

Platform selection can be passed for a command or saved as a non-secret default in `~/.config/optareach/config.json`. `--json` makes scripting straightforward without changing the response data. Example IDs and platform values in documentation are command illustrations only; this repository contains no seeded account data and its tests never masquerade fixtures as live data.

The configuration parser distinguishes an absent file from a broken file. No config is a valid starting point; malformed JSON or invalid supported values are errors with a direct explanation. API credentials stay outside this config and the repository. The supplied `.env.example` documents the variable, but the CLI intentionally does not load `.env` files: operators can inject secrets through their shell or secret-management tooling without teaching application code to read a local secret file.

## Testing at the transport seam

Unit tests use Node's built-in test runner and a mock fetch implementation. They verify the request URL and API-key header, a successful response, a documented error envelope, invalid JSON, and configuration validation. There is no live integration test, no API key required to run the suite, and no network activity in tests. This gives contributors a fast way to exercise important boundary behavior without access to a workspace.

The useful test seam is the transport, not an imagined copy of every provider resource. When changing the client, the most valuable additions are tests for a documented behavior: status mapping, response parsing, or command-to-path selection. A test should not assert fields merely because a sample happened to include them if the schema does not guarantee them. Likewise, success fixtures should use only envelope shapes that the published reference actually documents.

## Build and operate

The project targets Node.js 18.17 or newer, uses TypeScript for source, and compiles with `tsc`. A fresh checkout can install dependencies and run `npm run build`; `npm test` compiles and runs deterministic tests. There is no separate daemon or backend to deploy, because this is a direct command-line client. The API key remains on the machine where the command executes and is sent to the documented API authentication header only when a request is made.

In an operational setting, first verify that the workspace key is set, then choose the platform only for platform-scoped resources. Platform listing and overview analytics are not scoped by that command-line setting in this CLI. When a result appears empty, distinguish the API's actual empty response from a request denied by permissions. When a list is paged, treat a next cursor as evidence that more results may be fetched—not evidence that this initial command fetched them already.

## Limitations and next steps

This first version is intentionally an inspector. It does not manage pagination beyond showing the response cursor, expose account credentials, produce analytics of its own, or automate outreach. Platform-specific support can differ, and access depends on the workspace and API. The CLI cannot turn an inaccessible resource into an available one; it reports the API's response instead.

A future change could add documented read endpoints such as platform capabilities or tracked-search inspection, with transport-mocked tests and clear cursor behavior. Mutations would need an even more careful review: a clear explicit command, validation based on the published contract, and no hidden side effects. The guiding constraint remains simple: add functionality only when it is documented and make every consequential action apparent to the person invoking it.

OptaReach CLI demonstrates a practical pattern for multi-platform outreach API work: keep secrets outside source and config, centralize HTTP, preserve uncertain response structures, distinguish empty from failed, and let a person deliberately choose every operation. Explore OptaReach at [https://optareach.com](https://optareach.com); current API details live in the [OptaReach docs](https://docs.optareach.com/).
