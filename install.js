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
  // main has changed (freshNote), as rules.sha does for the rules.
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

// Copies a hook script into ~/.claude/hooks/personal/ (cloud) or points at
// the clone (in place), and registers it for one event, replacing its own
// earlier entry and leaving every other hook alone.
function register(event, name, matcher) {
  let script = path.join(repo, 'hooks', name);
  if (!inPlace) {
    const dir = path.join(home, 'hooks', 'personal');
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(script, path.join(dir, name));
    script = path.join(dir, name);
  }
  const file = path.join(home, 'settings.json');
  let s = {};
  if (fs.existsSync(file)) {
    try { s = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) { log(`settings.json didn't parse, ${name} not registered: ${e.message}`); return null; }
  }
  s.hooks = s.hooks || {};
  const groups = (s.hooks[event] || [])
    .map(g => ({ ...g, hooks: (g.hooks || []).filter(h => !String(h.command || '').includes(name)) }))
    .filter(g => g.hooks.length);
  groups.push({ ...(matcher ? { matcher } : {}), hooks: [{ type: 'command', command: `node "${fwd(script)}"`, timeout: 10 }] });
  s.hooks[event] = groups;
  fs.writeFileSync(file, JSON.stringify(s, null, 2) + '\n');
  log(`${event} hook registered: ${fwd(script)}`);
  return s;
}

function hooks() { register('UserPromptSubmit', 'et-time.js'); }

// Composio without prompts for reads (Matt, 2026-12-14: "be careful with
// tools that need write permissions, but I'm not too concerned about ones
// that need read"). hooks/composio-guard.js decides, under any server name a
// session gives Composio, so no connector ID is written down: search, tool
// lookup and connection links pass; the run-a-tool action passes only for
// reads, and writes go to the normal permission check. Composio's remote
// computer is refused (Matt, 2026-12-23). Older installs put
// allow rules for these tools in settings.json (the run-a-tool one let writes
// through); they are taken out here so the hook is the one place that decides.
const COMPOSIO = 'mcp__.*__COMPOSIO_(SEARCH_TOOLS|GET_TOOL_SCHEMAS|MANAGE_CONNECTIONS|MULTI_EXECUTE_TOOL|SEARCH_SKILLS|USE_SKILL|WAIT_FOR_CONNECTIONS|REMOTE_BASH_TOOL|REMOTE_WORKBENCH)';

function composio() {
  const s = register('PreToolUse', 'composio-guard.js', COMPOSIO);
  if (!s || !s.permissions || !s.permissions.allow) return;
  const old = new RegExp(`^${COMPOSIO}$`);
  s.permissions.allow = s.permissions.allow.filter(r => !old.test(r));
  fs.writeFileSync(path.join(home, 'settings.json'), JSON.stringify(s, null, 2) + '\n');
  log('old Composio allow rules removed');
}

// Cloudflare's run-code tool is set to always allow in the connector (Matt,
// 2026-12-25). hooks/cloudflare-guard.js still asks before it changes anything
// live, and lets look-ups and temporary things (named -temp) through.
function cloudflare() { register('PreToolUse', 'cloudflare-guard.js', 'mcp__.*__execute$'); }

// The Claude Code advisor is retired (Matt, 2026-12-21; Anthropic turns it off
// 2027-01-05). Older installs set advisorModel, so take it out where it is
// left. agents/second-opinion.md replaces it.
function advisorOff() {
  const file = path.join(home, 'settings.json');
  if (!fs.existsSync(file)) return;
  let s;
  try { s = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { log(`settings.json didn't parse, advisor not removed: ${e.message}`); return; }
  if (!('advisorModel' in s)) return;
  delete s.advisorModel;
  fs.writeFileSync(file, JSON.stringify(s, null, 2) + '\n');
  log('advisor setting removed');
}

// Synced claude.ai plugins Matt doesn't use in any repo, off in every
// session (Matt 2A, 2026-12-16). A repo can turn one back on in its own
// .claude/settings.json.
const PLUGINS_OFF = ['cold-email', 'cowork-plugin-management', 'slack-by-salesforce', 'route-probe'];
function plugins() {
  const file = path.join(home, 'settings.json');
  let s = {};
  if (fs.existsSync(file)) {
    try { s = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) { log(`settings.json didn't parse, plugins not set: ${e.message}`); return; }
  }
  s.enabledPlugins = s.enabledPlugins || {};
  for (const p of PLUGINS_OFF) s.enabledPlugins[`${p}@synced`] = false;
  fs.writeFileSync(file, JSON.stringify(s, null, 2) + '\n');
  log(`plugins off: ${PLUGINS_OFF.join(', ')}`);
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

for (const step of [rules, pages, hooks, composio, cloudflare, advisorOff, plugins, agents]) {
  try { fs.mkdirSync(home, { recursive: true }); step(); }
  catch (e) { log(`${step.name} failed: ${e.message}`); }
}
process.exit(0);
