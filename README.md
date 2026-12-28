# personal

Matt's working rules that hold in every project: how he writes, how drafts
get cleaned up, how documents get reviewed, and how his tools are reached.
The voice and review skills hold at any company; `google-accounts` is
Matt-specific tooling. Plain markdown, nothing tied to one model.

## What's here

| skill | what it does |
|---|---|
| `skills/personal-voice/` | Matt's personal voice: stance (matter-of-fact, never from authority), tone, sentence rules, email openers, hard banned words, punctuation |
| `skills/de-slop/` | rewrites a draft to strip AI tells and pull it toward `personal-voice`, plus a company `voice.md` when the repo has one |
| `skills/document-review/` | reviews a document in four passes, always in this order: substance, slop, bloat, clarity; plus an optional deep review for documents that drive a decision |
| `skills/reader-sim/` | simulates busy readers getting an email for the first time: phone inbox, one screen at a time, time budget, interruptions, memory quiz. Scores an original, rewrites and a tight control on comprehension and how far readers got. About 650k tokens a run, so only when asked |
| `skills/expert-panel/` | runs an adversarial expert panel on a decision: frame, brainstorm, independent opinions, cross-examination, fact check, disagreement map, synthesis, cut. Full or light run by stakes. Inline in chat |
| `skills/google-accounts/` | which Gmail, Calendar and Drive connector is which of Matt's Google accounts (personal, advisory; none for Cuepri), confirm the account before relying on it, read-only |
| `skills/sick-day/` | "Quickly, <name> is home sick": emails the aftercare address from the personal Gmail connector, and holds a placeholder for reporting the absence to the school. Names and addresses come from `SICKDAY_*` environment variables in the cloud environment, never from this public repo |
| `skills/antialgorithm/` | third-party (mankidev/antialgorithm, MIT, copied from commit `dd4c56a`): steers creative work (names, slogans, ideas, posters, UI) away from the first, most average pick. Defers to Matt's own rules, so `personal-voice` and `de-slop` still win. Its log of recent moves lives outside the repo and resets with each cloud session |
| `skills/monid/` | pulls public data through Monid, mainly its free tools: YouTube and TikTok transcripts, TikTok and other social search and profiles. Installs Monid's command-line tool on first use; the key is a network secret on the Default environment. Paid tools only with Matt's yes |
| `skills/ai-research-digest/` | routine only, not for normal sessions: the weekly method, scoring rules and source list for AI research. Writes `research/YYYY-MM-DD.md` |
| `handoffs/` | session handoffs a fresh chat reads to pick up work; see its README. Not copied into sessions |
| `research/` | the weekly reports, 12 weeks kept, and `PRACTICES.md`, the permanent log of what is in force, rejected or pending; read by the next run to avoid repeats. Not copied into sessions |

Session rules, hooks and agents, installed into `~/.claude/` by
`install.js`:

| file | what it does |
|---|---|
| `claude/CLAUDE.md` | user-level rules for every session: Eastern-time timestamps and background-agent updates, the decision tiers (who decides what, the calls log, code taste; each repo adds its own hard lines and gates), commit straight to the default branch, cheapest capable model per subtask. Kept short because it loads on every message; the rest is in `claude/pages/` |
| `claude/pages/` | pages the rules point to and sessions read only when needed, installed to `~/.claude/pages/` by `install.js` (copied in cloud, linked with `--in-place`): `lead-playbook.md` (handoff files, leads, children, successors, overnight check-ins), `cloud-sessions.md` (web access and new cloud environments), `writing.md` (email drafts and sends, editing Matt's copy) |
| `hooks/et-time.js` | on each message, gives Claude the current Eastern time and date; when the session context is 500k+ tokens and the cache is warm, adds one line telling Claude to write a handoff file to `handoffs/`. Until it succeeds once in a session (3 tries), also compares this container's copy of the rules and pages (`rules.sha`, `pages.json`, written by `install.js`) with `claude/` on main, downloads what changed into `~/.claude/`, and tells Claude to read the updated rules; if every try fails, it has Claude tell Matt. Once per session, also warns when the instructions loaded on every message (user-level CLAUDE.md plus the project's CLAUDE.md and AGENTS.md and their `@` imports) pass 12,000 words (added 2026-11-26 after a client's brain broke at about 54,500). Reads the session transcript, whose format is internal to Claude Code, so that line is best-effort and fails silent (re-check steps are in the file header) |
| `install.js` (Composio step) | registers `hooks/composio-guard.js` for Composio's search, tool lookup, connection, saved-skill lookup, run-a-tool and remote-computer actions under any server name, and removes the allow rules older installs put in `~/.claude/settings.json` for them |
| `hooks/composio-guard.js` | lets Composio's search, tool lookup, saved-skill lookup and connection links through without a prompt, whatever name the session gives Composio; for its run-a-tool action, lets the call through with no prompt only when every tool in it only reads (a slug with a read word like FETCH or SEARCH and no write word); anything else goes to the session's normal permission check (Matt, 2026-12-14). HubSpot bulk updates from cuepri-workspace now go through that check too. Refuses Composio's remote computer (its bash and workbench tools) with no prompt and tells the agent how to get a long result inline (Matt, 2026-12-23) |
| `install.js` (Cloudflare step) | registers `hooks/cloudflare-guard.js` for the Cloudflare connector's run-code tool under any server name |
| `hooks/cloudflare-guard.js` | reads the code before the Cloudflare connector runs it, now that Matt set that tool to always allow (2026-12-25). Look-ups and changes to things with `-temp` in their name go through; any other change asks him and names it; code it can't read is refused, with how to write it. No decision in a routine that runs with permissions bypassed. A guard against slips, not a lock. Test: `node hooks/cloudflare-guard.test.js` |
| `agents/karpathy-structural-review.md` | the structural reviewer `claude/CLAUDE.md` says to run before any structural change; carries its own copy of the pattern it checks against |
| `agents/matt-proxy.md` | stands in for Matt on a call in any repo (2026-11-16): an everyday mode (a verdict or recommendation and its tier) and a conflict mode (argues for the old decision first; keep, amend or propose). Reads the user-level decision tiers in `claude/CLAUDE.md`, then the repo's live AGENTS.md and decisions log; holds no project facts; a repo lists its own inputs (consultant-workspace's AGENTS.md, Review panel). Replaces consultant-workspace's copy |
| `agents/second-opinion.md` | a skeptical second look before a high-stakes step, which sessions call on their own; its description is the only list of when. Replaces the Claude Code advisor (2026-12-21). Runs on Opus 5.6 at high effort; to use Fable, change its `model` line to `fable` |

| file | what it does |
|---|---|
| `inventory.md` | every skill and agent available to Matt's sessions (his own, plugin, built-in); source of truth for the web page at https://claude.ai/artifact/1L6onUFELu2jmU1F3ReLzT |
| `inventory-page.js`, `inventory-page.template.html` | `node inventory-page.js` builds the page from `inventory.md` and prints any skill or agent file on disk that `inventory.md` doesn't list. Republish the output to that URL |

Company voice stays with the company: Cuepri's `voice.md` and
`voice-samples/` live in `cuepri-workspace/vault/Cuepri/`, and layer on top of
`personal-voice`. The two voice skills (`personal-voice`, `de-slop`) name
no company, product, customer or industry, so they hold anywhere. Other
skills, like `google-accounts`, may name tools, account aliases and Matt's
own addresses. Nothing in this repo may name a client or customer, hold PHI,
or hold an employer's confidential material. (The research source list names
public creators and publications only, never anyone Matt works for.)

## Related repos

| repo | what it is |
|---|---|
| `mjshuster1/openmessage` | fork of `MaxGhenis/openmessage` (base commit `a455f63`) that reads Matt's Pixel texts through Google Messages pairing. Adds a spam rules check that logs matches, plus block-and-report (manual command; automatic mode off by default), an MCP read-only mode, a history scan (`spam-scan`), a Cloudflare Worker connector for claude.ai in `cloud/worker/` (deployed 2026-11-02, connector "Texts"), and `scripts/mac-autorun/` (launchd agents that keep the server running and update it from the fork's `main` every 30 minutes). The app runs on the Mac mini only; rules and logs stay on the Mac, never in the repo. Handoff: `handoffs/handoff-sms-spam-2026-11-01.md`. Weekly cloud routine "OpenMessage upstream watch" (Thu 7:17 PM ET, cheapest model, read-only) flags upstream fixes to take; prompt kept in the fork's `cloud/UPSTREAM-WATCH.md` |
| `mjshuster1/xtouch-resolve` (private) | lets the X-Touch One's jog wheel (fine) and knob (coarse) drag whatever DaVinci Resolve number field the mouse hovers over, only while Resolve is in front. One Swift file, no dependencies. Runs on the Mac mini only: clone at `~/Claude/xtouch-resolve`, program at `~/bin/xtouch-resolve`, launchd login agent `com.mjshuster.xtouch-resolve`, and it holds macOS Accessibility permission. Speeds live in the repo's `settings.json`. Built 2026-12-18 |

## This repo is the only place to edit

Each skill folder uses the `SKILL.md` format (a markdown file with a short
name/description header). Any model can read it as plain markdown. Don't
copy these files into other repos; if a repo needs the voice, it loads the
`personal-voice` skill.

## How the skills reach sessions

Claude Code loads any skill folder in `~/.claude/skills/`, in cloud and
local sessions alike. Both routes below put this repo's skills there
straight from git, so there is nothing to upload and nothing to drift.

**Cloud sessions.** The cloud environment's setup script (environment
settings > Setup script) downloads this repo through the GitHub API at
session start and copies `skills/` into `~/.claude/skills/`. Auth is an
environment API credential: Bearer, allowed website `api.github.com` only,
holding a fine-grained token with read-only Contents access to this repo.
Sessions never see the token. The environment then reuses that saved setup
for days, so skills, agents and hooks can lag main until it is rebuilt;
`hooks/et-time.js` keeps the rules and pages current. In a session where this repo isn't attached the
hook's lookup can fail (seen 2026-12-28); it then tells Claude to attach this repo and run the check
again. The script writes what it loaded to
`~/.claude/skills/.personal-skills` and never fails the setup. Verified
2026-10-01: a fresh session in the Default environment loaded all three
skills from commit `ed6f49e`.

Don't widen the credential to `github.com`: that would put this token on
every session's normal git traffic.

```bash
#!/bin/bash
# Personal skills from mjshuster1/personal. Never fails the setup.
# Auth comes from the environment's API credential for api.github.com.
mkdir -p "$HOME/.claude/skills"
d="$(mktemp -d)"
code=$(curl -sL -m 60 -o "$d/p.tgz" -w '%{http_code}' -H 'Accept: application/vnd.github+json' https://api.github.com/repos/mjshuster1/personal/tarball/main)
if [ "$code" = "200" ] && tar -xzf "$d/p.tgz" -C "$d" && cp -r "$d"/mjshuster1-personal-*/skills/. "$HOME/.claude/skills/"; then
  echo "loaded $(cd "$d" && ls -d mjshuster1-personal-*) $(date -u +%FT%TZ)" > "$HOME/.claude/skills/.personal-skills"
else
  echo "failed http=$code $(date -u +%FT%TZ)" > "$HOME/.claude/skills/.personal-skills"
fi
node "$d"/mjshuster1-personal-*/install.js >> "$HOME/.claude/skills/.personal-skills" 2>&1 || true
rm -rf "$d"
exit 0
```

**Local sessions (Windows).** Matt doesn't run these himself: a Claude
session on the PC does (say "pull my personal repo and fix my skill
links"). Clone this repo to
`C:\Users\mjshu\Dev\AI_OS\personal`, then link each skill into
`~/.claude/skills/` once:

```bat
for %s in (personal-voice de-slop document-review expert-panel reader-sim google-accounts sick-day) do mklink /J "%USERPROFILE%\.claude\skills\%s" "C:\Users\mjshu\Dev\AI_OS\personal\skills\%s"
```

Then, once, from the clone (Windows `cmd`). Check first that the old
`agents` folder holds only `karpathy-structural-review.md`, which now lives here:

```bat
node install.js --in-place
rmdir /s /q "%USERPROFILE%\.claude\agents"
mklink /J "%USERPROFILE%\.claude\agents" "C:\Users\mjshu\Dev\AI_OS\personal\agents"
```

`--in-place` makes `~/.claude/CLAUDE.md` import `claude/CLAUDE.md` and
registers the hook straight from the clone, so a pull updates both. Re-run
it only if `install.js` itself changes.

A new skill folder needs its own link. A `git pull` in the clone updates
every local session. The local daily sync task runs `git pull --ff-only` in the clone, so
you rarely need to pull by hand.

**Cowork and claude.ai chat** only read skills uploaded to the claude.ai
account (Settings > Skills). Upload a zip of a skill folder there only if
it's needed in those two places, and re-upload after edits. Nothing checks
that copy.
