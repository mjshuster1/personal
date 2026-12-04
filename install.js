#!/usr/bin/env node
// Installs this repo's session rules, hooks, permissions and agents into ~/.claude/.
// Safe to re-run: it replaces its own pieces and leaves everything else alone.
//
//   node install.js             cloud: copies files into ~/.claude/
//   node install.js --in-place  local clone: points ~/.claude/ at this clone,
//                               so a git pull updates it (agents are linked
//                               separately, see README)
//
// Never exits non-zero, so it can't fail a cloud setup script.
const fs = require('fs');
const path = require('path');
const os = require('os');

const repo = __dirname;
const home = path.join(os.homedir(), '.claude');
const inPlace = process.argv.includes('--in-place');
const fwd = p => p.split(path.sep).join('/');
const log = m => console.log(`[personal install] ${m}`);
const START = '<!-- personal:start (managed by personal/install.js) -->';
const END = '<!-- personal:end -->';

function rules() {
  const src = path.join(repo, 'claude', 'CLAUDE.md');
  const dst = path.join(home, 'CLAUDE.md');
  const body = inPlace ? `@${fwd(src)}` : fs.readFileSync(src, 'utf8').trim();
  const block = `${START}\n${body}\n${END}`;
  let cur = fs.existsSync(dst) ? fs.readFileSync(dst, 'utf8') : '';
  const a = cur.indexOf(START), b = cur.indexOf(END);
  cur = a >= 0 && b > a
    ? cur.slice(0, a) + block + cur.slice(b + END.length)
    : (cur.trim() ? cur.trimEnd() + '\n\n' : '') + block + '\n';
  fs.writeFileSync(dst, cur);
  log(`CLAUDE.md ${inPlace ? 'imports' : 'copied from'} ${fwd(src)}`);
  // Git blob hash of the copied rules, so et-time.js can tell when main has
  // moved on. In-place installs read the clone live and need no check.
  const shaFile = path.join(home, 'hooks', 'personal', 'rules.sha');
  if (inPlace) { fs.rmSync(shaFile, { force: true }); return; }
  const buf = fs.readFileSync(src);
  const sha = require('crypto').createHash('sha1')
    .update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex');
  fs.mkdirSync(path.dirname(shaFile), { recursive: true });
  fs.writeFileSync(shaFile, sha + '\n');
}

// Pages the rules point to and sessions read only when needed (lead
// playbook, cloud sessions), so they don't load on every message. Always
// at ~/.claude/pages/, the path claude/CLAUDE.md names. Cloud: copied.
// In place: a link to the clone's folder (a junction on Windows), so a
// pull updates them like the rules.
function pages() {
  const src = path.join(repo, 'claude', 'pages');
  const dst = path.join(home, 'pages');
  fs.rmSync(dst, { recursive: true, force: true });
  if (inPlace) {
    fs.rmSync(path.join(home, 'hooks', 'personal', 'pages.json'), { force: true });
    fs.symlinkSync(src, dst, process.platform === 'win32' ? 'junction' : 'dir');
    log(`pages linked to ${fwd(src)}`);
    return;
  }
  fs.mkdirSync(dst, { recursive: true });
  // Git blob hash of each copied page, so et-time.js can tell when one on
  // main has changed (pagesNote), as rules.sha does for the rules.
  const shas = {};
  for (const f of fs.readdirSync(src).filter(f => f.endsWith('.md'))) {
    fs.copyFileSync(path.join(src, f), path.join(dst, f));
    const buf = fs.readFileSync(path.join(src, f));
    shas[f] = require('crypto').createHash('sha1')
      .update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex');
  }
  const shaFile = path.join(home, 'hooks', 'personal', 'pages.json');
  fs.mkdirSync(path.dirname(shaFile), { recursive: true });
  fs.writeFileSync(shaFile, JSON.stringify(shas) + '\n');
  log('pages copied');
}

function hooks() {
  let script = path.join(repo, 'hooks', 'et-time.js');
  if (!inPlace) {
    const dir = path.join(home, 'hooks', 'personal');
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(script, path.join(dir, 'et-time.js'));
    script = path.join(dir, 'et-time.js');
  }
  const file = path.join(home, 'settings.json');
  let s = {};
  if (fs.existsSync(file)) {
    try { s = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) { log(`settings.json didn't parse, hooks not registered: ${e.message}`); return; }
  }
  s.hooks = s.hooks || {};
  const groups = (s.hooks.UserPromptSubmit || [])
    .map(g => ({ ...g, hooks: (g.hooks || []).filter(h => !String(h.command || '').includes('et-time.js')) }))
    .filter(g => g.hooks.length);
  groups.push({ hooks: [{ type: 'command', command: `node "${fwd(script)}"`, timeout: 10 }] });
  s.hooks.UserPromptSubmit = groups;
  fs.writeFileSync(file, JSON.stringify(s, null, 2) + '\n');
  log(`hooks registered: ${fwd(script)}`);
}

// Composio tools Matt wants without a prompt. Merged into permissions.allow,
// never replacing rules already there. MULTI_EXECUTE_TOOL also runs writes;
// the read-only rule lives in skills/google-accounts and the routines'
// own rules. Still used by cuepri-workspace's HubSpot bulk updates.
const ALLOW = [
  'mcp__Composio__COMPOSIO_SEARCH_TOOLS',
  'mcp__Composio__COMPOSIO_GET_TOOL_SCHEMAS',
  'mcp__Composio__COMPOSIO_MANAGE_CONNECTIONS',
  'mcp__Composio__COMPOSIO_MULTI_EXECUTE_TOOL',
];

function permissions() {
  const file = path.join(home, 'settings.json');
  let s = {};
  if (fs.existsSync(file)) {
    try { s = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) { log(`settings.json didn't parse, permissions not set: ${e.message}`); return; }
  }
  s.permissions = s.permissions || {};
  const cur = s.permissions.allow || [];
  s.permissions.allow = [...cur, ...ALLOW.filter(r => !cur.includes(r))];
  fs.writeFileSync(file, JSON.stringify(s, null, 2) + '\n');
  log(`permissions allow: ${ALLOW.length} Composio tools`);
}

// Fable as the advisor in every new session (Matt, 2026-11-17). /advisor only
// lasts for one container, and a chat locks its advisor at its first turn,
// so it has to be set before Claude starts. Children are told in their brief
// not to call it.
function advisor() {
  const file = path.join(home, 'settings.json');
  let s = {};
  if (fs.existsSync(file)) {
    try { s = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) { log(`settings.json didn't parse, advisor not set: ${e.message}`); return; }
  }
  s.advisorModel = 'fable';
  fs.writeFileSync(file, JSON.stringify(s, null, 2) + '\n');
  log('advisor: fable');
}

function agents() {
  if (inPlace) return;
  const src = path.join(repo, 'agents');
  const dst = path.join(home, 'agents');
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src).filter(f => f.endsWith('.md'))) {
    fs.copyFileSync(path.join(src, f), path.join(dst, f));
  }
  log('agents copied');
}

for (const step of [rules, pages, hooks, permissions, advisor, agents]) {
  try { fs.mkdirSync(home, { recursive: true }); step(); }
  catch (e) { log(`${step.name} failed: ${e.message}`); }
}
process.exit(0);
