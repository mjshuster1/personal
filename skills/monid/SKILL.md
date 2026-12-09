---
name: monid
description: Pull public data through Monid (monid.ai), mainly its free tools - YouTube and TikTok transcripts, TikTok, YouTube, Reddit, X, Instagram and LinkedIn search and profiles. Use for social or video research, transcripts beyond the YouTube connector's 10-a-day limit, or when asked to use Monid.
---

# Monid

Monid is a pay-per-call gateway to data tools. The API key is a network
secret on Matt's Default cloud environment for `api.monid.ai`; the proxy adds
it. Never ask for, print or store the key.

## Setup, once per session

```bash
command -v monid >/dev/null || npm install -g @monid-ai/cli@latest
monid keys list 2>/dev/null | grep -q proxy || monid keys add -k monid_live_proxyinjectedplaceholder000000 -l proxy
export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1   # in every shell call that runs monid
```

The placeholder key only satisfies the CLI's format check; the proxy swaps in
the real one. Without `NODE_USE_ENV_PROXY=1` the CLI skips the proxy and
fails with "API key is expired or invalid". Check with `monid balance`.

## Free tools first

Provider `sft`, $0 a call. Limit: 50 an hour, 200 a day shared by the social
tools, 300 a day for all of them, per workspace. Find more with
`monid discover -q "<platform>" --tags free`; read inputs with
`monid inspect -p sft -e <endpoint>` before a first run.

| Need | Endpoint | Body |
|---|---|---|
| YouTube transcript | `/free/youtube/transcript` | `{"video":"<url or id>"}` (full text in `text`; tested on a 2-hour video) |
| TikTok search | `/free/tiktok/search` | `{"query":"...","limit":20,"postedWithin":"this-month","sortBy":"most-liked"}` |
| TikTok profile | `/free/tiktok/profile` | `{"handle":"name"}` |

Run: `monid run -p sft -e <endpoint> -i '<json>' -w 120 -o <file>`. Calls
take about 30 seconds, so run several at once in the background and `wait`.
Searches rank by relevance and return at most 20: filter and sort the results
yourself. `postedWithin` is a rolling window, not a calendar month.

## Paid tools

Anything not tagged free costs money from the wallet. `monid inspect` shows
the price. Ask Matt before a paid run, and say what it cost afterwards.
