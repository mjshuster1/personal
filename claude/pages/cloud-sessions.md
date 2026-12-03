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
  blocked but `curl` is not, read pages with
  `curl -sL https://r.jina.ai/<full-url>` or plain `curl -sL <url>`.
- `r.jina.ai` refuses anonymous requests from cloud containers ("bad IP
  reputation", a 401 from Jina itself, seen 2026-11-15). It needs Matt's
  Jina key saved as a network secret on the environment
  (`request_credential` for `r.jina.ai`, bearer); the proxy adds it, so
  plain `curl` works and no script reads a variable. If a session gets
  that 401, ask for the key with `request_credential`; don't report the
  source as unreachable first.
- Connectors go through Anthropic's MCP proxy and are not subject to the
  egress policy.

Before spawning an agent that needs the web, check reachability with one
call (`curl -s -o /dev/null -w "%{http_code}" -m 10 <url>`). A 403 or `000`
from the proxy is a policy denial: report the blocked host to Matt; don't
retry, route around it, or switch to a pricier model. A 403 from the site
itself (the proxy shows `200 Connection Established`, then the site's own
server refuses) is not a policy denial: try WebFetch, then `r.jina.ai`,
before reporting it.
`curl -sS "$HTTPS_PROXY/__agentproxy/status"` lists recent denials.

A new cloud environment (for example one split off the Default for a
repo's keys) gets two things in the same step, or its sessions run
without these rules: the Default's setup script, which installs this
repo, and a `request_credential` for `api.github.com` with read access to
`mjshuster1/personal`. The tutoring-apps environment, created Nov 13
without either, ran on no rules. It also gets a `request_credential`
for `r.jina.ai` (Matt's Jina key), so web reads work there.

