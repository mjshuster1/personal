#!/usr/bin/env node
// UserPromptSubmit hook, registered by install.js: adds "Current time: 11:52 AM ET"
// and "Today (ET): Tuesday, October 20, 2026" to Claude's context on each
// message. When the session context is large and its prompt cache is warm it adds
// one more line telling Claude to write a handoff file (see contextNote). Always exits
// 0, so a broken clock or transcript never blocks a prompt.
// The transcript format is internal to Claude Code, so this is best-effort and
// fails silent. To re-check after a Claude Code update: pipe
//   {"transcript_path":"<a long session .jsonl>","session_id":"x"}
// into this script; a session of 500k+ tokens should print a third line.
// A Stop-hook "Finished" line was tried 2026-10-04 and dropped: the Claude app
// didn't display it.
// It also brings this container's copy of the rules and pages up to date with
// claude/ on main (see freshNote). Cloud containers are reused, so the setup
// script's copy can be days old: Lead 187 used a two-day-old naming rule and
// passed it on (2026-12-23). The hook writes the files itself because a
// session's permission check refused the installer on Nov 13.
// Once per session it also warns when the always-read instructions pass
// SIZE_WARN words (see sizeNote).
// Single file on purpose: install.js copies only this file into cloud sessions.
const fs = require('fs');
const os = require('os');
const path = require('path');

const WARN_AT = 500000;     // tokens: write a handoff once the context reaches this, while the cache is warm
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

// Brings this container's copy of the rules (~/.claude/CLAUDE.md and
// ~/.claude/pages) up to date with claude/ on main, and gives Claude the lines
// that are new, since the old copy is already loaded. Runs until it succeeds
// once in a session: a failed lookup is tried again on the next message, and
// after TRIES failures Claude is told. rules.sha and pages.json (git blob
// hashes) are written by install.js, and absent on in-place installs, which
// read live. Only text whose hash matches main is ever written.
// It reads this public repo with git, not GitHub's API: in a cloud session the API
// answers only for attached repos (HTTP 403 in every cuepri-workspace session,
// 2026-12-28), while git reads of a public repo need no attaching.
const REPO = 'https://github.com/mjshuster1/personal';
const TRIES = 3;
let gitError = 'unexpected reply';          // why the last git call failed
const NEW_MAX = 5000;       // characters of new lines to quote; past this, Claude reads the file
function git(args, ms) {
  const r = require('child_process').spawnSync('git', args,
    { timeout: Math.max(500, ms), env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  if (r.status === 0) return r.stdout;
  gitError = r.error ? r.error.code : (String(r.stderr).trim().split('\n').pop() || 'git exit ' + r.status).slice(0, 160);
  return null;
}
const blobSha = buf => require('crypto').createHash('sha1')
  .update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex');
// Write beside the file, then swap, so a killed hook never leaves half a file.
function put(file, text) { const t = `${file}.${process.pid}.new`; fs.writeFileSync(t, text); fs.renameSync(t, file); }
function freshNote(input) {
  const end = Date.now() + 7000; // register() in install.js gives the hook 10 seconds
  const home = path.join(os.homedir(), '.claude');
  const shaFile = path.join(__dirname, 'rules.sha'), pagesFile = path.join(__dirname, 'pages.json');
  let have; try { have = { 'CLAUDE.md': fs.readFileSync(shaFile, 'utf8').trim() }; } catch (e) { return ''; }
  let pages = {}; try { pages = JSON.parse(fs.readFileSync(pagesFile, 'utf8')); } catch (e) {}
  for (const f in pages) have['pages/' + f] = pages[f];
  const sp = statePath((input && input.session_id) || 'nosession').replace('ctxwatch', 'fresh');
  let tries = 0; try { tries = Number(fs.readFileSync(sp, 'utf8')) || 0; } catch (e) {}
  if (tries >= TRIES) return '';
  fs.writeFileSync(sp, String(tries + 1));
  const failed = why => `Could not confirm that your session rules are current (${why}); they may be days old. `
    + (tries + 1 < TRIES ? 'This is tried again on the next message; don\'t mention it to Matt yet, unless this is an unattended job: then note it in the final result.' : `That was the last of ${TRIES} tries: tell Matt in one line.`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-rules-'));
  try {
    // The newest commit's file list only; a file's text is fetched when it's read below.
    const list = git(['clone', '-q', '--bare', '--depth', '1', '--filter=blob:none', REPO, dir], 4000)
      && git(['-C', dir, 'ls-tree', '-r', 'HEAD:claude'], 1000);
    if (!list) return failed(`GitHub lookup failed: ${gitError}`);
    const tree = String(list).split('\n').map(l => /^\d+ blob (\w+)\t(.+)$/.exec(l)).filter(Boolean).map(m => ({ sha: m[1], path: m[2] }));
    const stale = tree.filter(f => /^(CLAUDE|pages\/[\w-]+)\.md$/.test(f.path) && have[f.path] !== f.sha);
    let note = '', missed = 0;
    const updated = [];
    for (const f of stale) {
      try {
        const left = end - Date.now();
        const buf = left > 500 ? git(['-C', dir, 'cat-file', 'blob', f.sha], Math.min(left, 3000)) : null;
        if (!buf || blobSha(buf) !== f.sha) { missed++; continue; }
        const text = buf.toString('utf8');
        if (f.path !== 'CLAUDE.md') {
          const name = path.basename(f.path);
          fs.mkdirSync(path.join(home, 'pages'), { recursive: true });
          put(path.join(home, 'pages', name), text);
          updated.push(name);
          pages[name] = f.sha;
          put(pagesFile, JSON.stringify(pages) + '\n');
          continue;
        }
        const file = path.join(home, 'CLAUDE.md'), cur = fs.readFileSync(file, 'utf8');
        const start = cur.indexOf('<!-- personal:start'), b = cur.indexOf('<!-- personal:end -->');
        if (start < 0 || b < start) { missed++; continue; }
        const a = cur.indexOf('\n', start) + 1;
        const old = new Set(cur.slice(a, b).split('\n').map(l => l.trim()));
        const fresh = text.split('\n').filter(l => l.trim() && !old.has(l.trim())).join('\n');
        put(file, cur.slice(0, a) + text.trim() + '\n' + cur.slice(b));
        note = 'Your session rules were out of date, and ~/.claude/CLAUDE.md has just been updated from main. Before other work, read that file and follow it over the rules loaded at session start. Tell Matt in one line that you read the updated rules.'
          + (fresh && fresh.length <= NEW_MAX ? ` New or changed lines:\n${fresh}` : '');
        put(shaFile, f.sha + '\n');
      } catch (e) { missed++; }
    }
    if (updated.length) note += (note ? '\n' : '') + `These rules pages were just updated from main: ${updated.join(', ')} in ~/.claude/pages. If you already read one in this session, read it again before relying on it.`;
    if (missed) note += (note ? '\n' : '') + failed('update failed');
    else try { fs.writeFileSync(sp, String(TRIES)); } catch (e) {}
    return note;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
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
  for (const note of [() => contextNote(input, now.getTime()), () => freshNote(input), () => sizeNote(input)]) {
    try { const n = note(); if (n) extra = extra ? extra + '\n' + n : n; } catch (e) {}
  }
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: `Current time: ${t}\nToday (ET): ${d}` + (extra ? '\n' + extra : '') },
  }));
} catch (e) {}
process.exit(0);
