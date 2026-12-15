#!/usr/bin/env node
// UserPromptSubmit hook, registered by install.js: adds "Current time: 11:52 AM ET"
// and "Today (ET): Tuesday, October 20, 2026" to Claude's context on each
// message. When the session context is large and its prompt cache is warm it adds
// one more line telling Claude to write a handoff file (see contextNote). Always exits
// 0, so a broken clock or transcript never blocks a prompt.
// The transcript format is internal to Claude Code, so this is best-effort and
// fails silent. To re-check after a Claude Code update: pipe
//   {"transcript_path":"<a long session .jsonl>","session_id":"x"}
// into this script; a session of 400k+ tokens should print a third line.
// A Stop-hook "Finished" line was tried 2026-10-04 and dropped: the Claude app
// didn't display it.
// Once per session it also compares the rules this container loaded
// (rules.sha, written by install.js) with claude/CLAUDE.md on main, and if they
// differ tells Claude to read the current rules from main (see rulesNote).
// It does the same for the pages under claude/pages (see pagesNote).
// Reading, not running the installer: a session's permission check refused
// the installer on Nov 13. Cloud containers are reused,
// so the setup script's copy can be days old.
// Once per session it also warns when the always-read instructions pass
// SIZE_WARN words (see sizeNote).
// Single file on purpose: install.js copies only this file into cloud sessions.
const fs = require('fs');
const os = require('os');
const path = require('path');

const WARN_AT = 400000;     // tokens: write a handoff once the context reaches this, while the cache is warm
const WARN_STEP = 100000;   // tokens: warn again only after this much further growth
const TTL_MIN = { '1h': 60, '5m': 5 };
const TAIL_STEPS = [1, 4, 16].map(m => m * 1024 * 1024); // widen only if no assistant turn is in the tail

function readTail(file, bytes) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const len = Math.min(size, bytes);
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, size - len);
    const text = buf.toString('utf8');
    return size > len ? text.slice(text.indexOf('\n') + 1) : text; // drop the partial first line
  } finally { fs.closeSync(fd); }
}

// Newest main-thread assistant turn with usage: {ctx, ts, tier}. The transcript
// format is internal to Claude Code and may change; anything unexpected gives null.
function lastTurn(text) {
  const lines = text.split('\n');
  let found = null, tier = null;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i]) continue;
    let d; try { d = JSON.parse(lines[i]); } catch (e) { continue; }
    const m = d && d.message;
    if (!d || d.isSidechain || !m || m.role !== 'assistant' || !m.usage || !d.timestamp) continue;
    const u = m.usage, cc = u.cache_creation || {};
    const t = (cc.ephemeral_1h_input_tokens || 0) > 0 ? '1h' : (cc.ephemeral_5m_input_tokens || 0) > 0 ? '5m' : null;
    if (!found) {
      // A turn that called the advisor sums several passes in its top-level usage (Claude's,
      // the advisor's read of the whole chat, Claude's again), about double the real context:
      // a false 401k at a real 200k handed Lead 141 off early (2026-12-15). Use Claude's own
      // last pass when the turn lists its passes.
      const own = Array.isArray(u.iterations) ? u.iterations.filter(x => x && x.type === 'message').pop() : null;
      const src = own || u;
      const ctx = (src.input_tokens || 0) + (src.cache_read_input_tokens || 0) + (src.cache_creation_input_tokens || 0);
      const ts = Date.parse(d.timestamp);
      if (!isFinite(ts) || !ctx) continue;
      found = { ctx, ts };
    }
    if (t) { tier = t; break; }
    if (i < lines.length - 400) break;
  }
  if (!found) return null;
  found.tier = tier || '5m'; // tier unknown: assume the shorter lifetime
  return found;
}

function statePath(sid) {
  return path.join(os.tmpdir(), 'claude-ctxwatch-' + String(sid).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64) + '.json');
}

// One line for Claude, or '' when there is nothing to say. Fires only while the
// cache is warm (writing a handoff is cheap then; after an idle gap the next reply
// pays for the rewrite anyway, so the warning waits for the following prompt) and
// repeats only after WARN_STEP of growth. The state file is disposable temp data.
function contextNote(input, nowMs) {
  if (!input || !input.transcript_path) return '';
  let t = null;
  for (const bytes of TAIL_STEPS) { t = lastTurn(readTail(input.transcript_path, bytes)); if (t) break; }
  if (!t) return '';
  const k = n => Math.round(n / 1000) + 'k';
  const sp = statePath(input.session_id || 'nosession');
  let st = {}; try { st = JSON.parse(fs.readFileSync(sp, 'utf8')); } catch (e) {}
  const idleMin = (nowMs - t.ts) / 60000;
  const cold = idleMin > TTL_MIN[t.tier];
  let line = '';
  if (t.ctx < WARN_AT) st.level = 0; // reset after a compaction or handoff
  if (!cold && t.ctx >= WARN_AT && !(st.level && t.ctx < st.level + WARN_STEP)) {
    const day = new Date(nowMs).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    const sid8 = String(input.session_id || 'nosession').replace(/[^A-Za-z0-9]/g, '').slice(0, 8);
    line = `Context is about ${k(t.ctx)} tokens and the cache is warm. Write the handoff file now to handoffs/${day}-${sid8}.md (overwrite it if it exists), then tell Matt the path and paste its Kickstart prompt in a copy-paste block in the same reply.`;
    st.level = t.ctx;
  }
  try { fs.writeFileSync(sp, JSON.stringify(st)); } catch (e) {}
  return line;
}

// Once per session: '' if the loaded rules match main, the check can't run, or
// it already ran. rules.sha is absent on in-place installs, which read live.
const RULES_URL = 'https://api.github.com/repos/mjshuster1/personal/contents/claude/CLAUDE.md?ref=main';
function rulesNote(input) {
  let have = '';
  try { have = fs.readFileSync(path.join(__dirname, 'rules.sha'), 'utf8').trim(); } catch (e) { return ''; }
  const sp = statePath((input && input.session_id) || 'nosession').replace('ctxwatch', 'rulescheck');
  if (fs.existsSync(sp)) return '';
  try { fs.writeFileSync(sp, '1'); } catch (e) {}
  const r = require('child_process').spawnSync('curl',
    ['-s', '-m', '4', '-H', 'Accept: application/vnd.github+json', RULES_URL], { encoding: 'utf8', timeout: 5000 });
  let want = ''; try { want = JSON.parse(r.stdout).sha || ''; } catch (e) {}
  if (!want || want === have) return '';
  return `Your session rules are out of date: claude/CLAUDE.md on main changed after this container loaded it. Before other work, read the current rules with: curl -s -H 'Accept: application/vnd.github.raw' '${RULES_URL}' Follow them over the rules loaded at session start, and tell Matt in one line that you read the updated rules.`;
}

// Once per session, beside rulesNote: '' if every page in ~/.claude/pages
// matches claude/pages on main, the check can't run, or it already ran.
// pages.json (name -> git blob hash) is written by install.js, absent on
// in-place installs, whose pages are a link to the clone.
const PAGES_URL = 'https://api.github.com/repos/mjshuster1/personal/contents/claude/pages?ref=main';
function pagesNote(input) {
  let have = null;
  try { have = JSON.parse(fs.readFileSync(path.join(__dirname, 'pages.json'), 'utf8')); } catch (e) { return ''; }
  const sp = statePath((input && input.session_id) || 'nosession').replace('ctxwatch', 'pagescheck');
  if (fs.existsSync(sp)) return '';
  try { fs.writeFileSync(sp, '1'); } catch (e) {}
  const r = require('child_process').spawnSync('curl',
    ['-s', '-m', '4', '-H', 'Accept: application/vnd.github+json', PAGES_URL], { encoding: 'utf8', timeout: 5000 });
  let list = null; try { list = JSON.parse(r.stdout); } catch (e) {}
  if (!Array.isArray(list)) return '';
  const changed = list.filter(f => f.name.endsWith('.md') && have[f.name] !== f.sha).map(f => f.name);
  if (!changed.length) return '';
  const raw = (n) => `https://api.github.com/repos/mjshuster1/personal/contents/claude/pages/${n}?ref=main`;
  return `Your rules pages are out of date: ${changed.join(', ')} in claude/pages on main changed after this container copied them to ~/.claude/pages. When the rules send you to one of those pages, read it from main instead: curl -s -H 'Accept: application/vnd.github.raw' '${raw(changed[0])}' (same URL with the page's name for the others).`;
}

// Once per session: '' unless the instructions loaded on every message are over
// SIZE_WARN words: the user-level CLAUDE.md plus the project's CLAUDE.md and
// AGENTS.md, with their @imports one level deep. Mike's brain broke at about
// 54,500 always-read words (Nov 25); this catches the slide early.
const SIZE_WARN = 12000;
function words(file) {
  try { return fs.readFileSync(file, 'utf8').split(/\s+/).filter(Boolean).length; } catch (e) { return 0; }
}
function sizeNote(input) {
  const sp = statePath((input && input.session_id) || 'nosession').replace('ctxwatch', 'sizecheck');
  if (fs.existsSync(sp)) return '';
  try { fs.writeFileSync(sp, '1'); } catch (e) {}
  const cwd = (input && input.cwd) || process.cwd();
  const seen = new Set();
  let total = 0;
  const add = (file, depth) => {
    const f = path.resolve(file);
    if (seen.has(f) || !fs.existsSync(f)) return;
    seen.add(f); total += words(f);
    if (depth > 0) {
      let text = ''; try { text = fs.readFileSync(f, 'utf8'); } catch (e) {}
      for (const m of text.matchAll(/^@(\S+)/gm)) add(path.join(path.dirname(f), m[1].replace(/^~/, os.homedir())), depth - 1);
    }
  };
  add(path.join(os.homedir(), '.claude', 'CLAUDE.md'), 1);
  add(path.join(cwd, 'CLAUDE.md'), 1);
  add(path.join(cwd, 'AGENTS.md'), 1);
  if (total <= SIZE_WARN) return '';
  return `The instructions loaded on every message here are about ${Math.round(total / 1000)}k words, over the ${SIZE_WARN / 1000}k line. Tell Matt in one line, and offer once to move what doesn't need to apply to every message onto pages read when needed.`;
}

try {
  const now = new Date();
  const t = now.toLocaleTimeString('en-US', {
    timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit',
  }) + ' ET';
  // The date too: cloud sessions report "today" in UTC, a day ahead in the evening.
  const d = now.toLocaleDateString('en-US', {
    timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
  let input = null, extra = '';
  try { if (!process.stdin.isTTY) input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch (e) {}
  for (const note of [() => contextNote(input, now.getTime()), () => rulesNote(input), () => pagesNote(input), () => sizeNote(input)]) {
    try { const n = note(); if (n) extra = extra ? extra + '\n' + n : n; } catch (e) {}
  }
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: `Current time: ${t}\nToday (ET): ${d}` + (extra ? '\n' + extra : '') },
  }));
} catch (e) {}
process.exit(0);
