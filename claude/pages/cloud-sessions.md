# Web access and environments in cloud sessions

Part of Matt's user-level rules, moved out of `~/.claude/CLAUDE.md` ("Web
access in cloud sessions") so it loads only when needed. Installed to
`~/.claude/pages/cloud-sessions.md` by `install.js`; edit the copy in
`mjshuster1/personal` (`claude/pages/`). Read it before a cloud session
reads the web, spawns an agent that needs it, or creates a cloud
environment.

Cloud sessions send outbound traffic through an egress proxy governed by
the environment's Network access setting. Local sessions are not
affected. Tested 2026-09-27:

- `WebSearch` runs server-side and works regardless of the setting. Its
  answer is a small-model summary: fine for finding sources, not a
  substitute for reading them when the facts matter.
- `WebFetch` is checked against the policy separately and did not pick up
  a Network access change made mid-session. Assumed to refresh on a new
  session; not yet confirmed.
- Shell (`curl`, scripts) follows the current setting. When `WebFetch` is
  blocked but `curl` is not, read pages with plain `curl -sL <url>`.
- When a page still won't load (blocked, the site's own 403, or only a
  summary), read it through Composio: search its tools for "scrape a web
  page" and run the web scrape tool (`GETANYAPI_WEB_SCRAPE` on 2026-12-12,
  about $0.001 a page; set `max_cost_usd` to 0.01). One page per call,
  with `jq` `.data.markdown[0:12000]`, then the next slice: several pages at
  once come back cut short, and Composio's remote computer, where the rest
  lands, is refused by `hooks/composio-guard.js` (Matt, 2026-12-23). It
  works wherever the Composio connector is attached, not from scripts. Jina
  (`r.jina.ai`) was dropped 2026-12-12 (Matt) after its prepaid balance ran
  out.
- Connectors go through Anthropic's MCP proxy and are not subject to the
  egress policy.

Before spawning an agent that needs the web, check reachability with one
call (`curl -s -o /dev/null -w "%{http_code}" -m 10 <url>`). A 403 or `000`
from the proxy is a policy denial: report the blocked host to Matt; don't
retry, route around it, or switch to a pricier model. A 403 from the site
itself (the proxy shows `200 Connection Established`, then the site's own
server refuses) is not a policy denial: try WebFetch, then Composio's web scrape,
before reporting it.
`curl -sS "$HTTPS_PROXY/__agentproxy/status"` lists recent denials.

A new cloud environment (for example one split off the Default for a
repo's keys) gets two things in the same step, or its sessions run
without these rules: the Default's setup script, which installs this
repo, and a `request_credential` for `api.github.com` with read access to
`mjshuster1/personal`. The tutoring-apps environment, created Nov 13
without either, ran on no rules.

## Changing things in Cloudflare

The Cloudflare connector's run-code tool runs without a prompt (Matt,
2026-12-25). `hooks/cloudflare-guard.js` reads the code first: look-ups and
changes to anything with `-temp` in its name go through, any other change asks
Matt, and code it can't read is refused with how to write it. If
`~/.claude/hooks/personal/cloudflare-guard.js` is missing, this session has no
guard: ask Matt before any change to something live. It is also off where
permissions are bypassed. It guards against slips and is not permission: a live
change still needs what the repo's rules say. So that tests don't interrupt him, put `-temp` in the name of every
temporary Worker, bucket and Container, and use a temporary R2 bucket, not KV.
Delete them all at the end. Deleting a Container, a KV namespace or a D1
database goes by ID, so it asks him: do those in one call.
