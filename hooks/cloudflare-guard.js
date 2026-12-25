#!/usr/bin/env node
// PreToolUse hook, registered by install.js for the Cloudflare connector's
// run-code tool under any server name. Matt set that tool to always allow
// (2026-12-25: "so I don't have to keep babysitting it") and asked for this
// check beside it. The tool can change or delete anything in his account.
//
// - Code that only looks things up: no decision, so it runs.
// - Changes to temporary things (a name with -temp in it, like
//   dictate-live-temp): no decision, so it runs.
// - Any other change: asks Matt, naming what it would change.
// - Code this can't read (a method or path worked out as it runs): refused,
//   with how to write it. No prompt for Matt.
// - A routine that runs with permissions bypassed: no decision, so it never
//   stalls. Its own skill says what it may change.
//
// It reads the code, it doesn't run it: a guard against slips, not a lock.
// Test: node hooks/cloudflare-guard.test.js. Always exits 0.

const TEMP = /-temp(-|$)/;     // not "test": two services Matt keeps have it in their names
const WRITES = /^(PUT|POST|PATCH|DELETE)$/i;
// POSTs that only read, or only run a model.
const READS = /^\/(client\/v4\/)?graphql$|\/observability\/telemetry\/(query|keys|values)$|\/ai\/run\//;
// Things whose path holds their name, so a temporary one can be told apart.
const NAMED = /\/(?:workers\/scripts|workers\/services|r2\/buckets|pages\/projects)\/([^/?]+)/;
const CREATES = /\/(?:r2\/buckets|storage\/kv\/namespaces|d1\/database|pages\/projects|containers\/applications)$/;
const HOW = 'cloudflare-guard.js can\'t tell what this would change, so it did not run. Call cloudflare.request({ method: \'...\', path: `...` }) '
  + 'directly each time, with the method written out no ...spread, and the path made of text, accountId and constants set to plain text in the same code '
  + '(a list in "for (const x of [...])" is fine). No wrapper functions around it, no fetch(). Put -temp in the names of temporary things. '
  + 'Temporary storage: an R2 bucket named that way, not KV, whose paths hold an ID instead of a name.';

/** The code with everything inside strings blanked out, except ${...} in templates. Same length as the code. */
function mask(code) {
  const out = code.split('').map(c => (c === '\n' ? c : ' '));
  let i = 0;
  const run = end => {                                  // code, up to `end` at depth 0
    let depth = 0;
    while (i < code.length) {
      const c = code[i];
      if (c === end && !depth) return;
      if (code.startsWith('//', i)) { while (i < code.length && code[i] !== '\n') i++; continue; }
      if (code.startsWith('/*', i)) { i = code.indexOf('*/', i + 2); if (i < 0) throw new Error('open comment'); i += 2; continue; }
      if (c === '/' && /(^|[=(,:!&|?{};\n]|=>|return)\s*$/.test(code.slice(Math.max(0, i - 20), i))) { regex(); continue; }
      if (c === "'" || c === '"') { quoted(c); continue; }
      if (c === '`') { template(); continue; }
      if (c === '{') depth++;
      if (c === '}') depth--;
      out[i] = c; i++;
    }
    if (end) throw new Error('open ${');
  };
  const quoted = q => { out[i] = q; i++; while (code[i] !== q) { if (i >= code.length || code[i] === '\n') throw new Error('open string'); i += code[i] === '\\' ? 2 : 1; } out[i] = q; i++; };
  const regex = () => { let set = false; i++; while (set || code[i] !== '/') { if (i >= code.length || code[i] === '\n') throw new Error('open regex'); if (code[i] === '[') set = true; if (code[i] === ']') set = false; i += code[i] === '\\' ? 2 : 1; } i++; };
  const template = () => {
    out[i] = '`'; i++;
    while (code[i] !== '`') {
      if (i >= code.length) throw new Error('open template');
      if (code[i] === '\\') { i += 2; continue; }
      if (code.startsWith('${', i)) { out[i] = '$'; out[i + 1] = '{'; i += 2; run('}'); out[i] = '}'; }
      i++;
    }
    out[i] = '`'; i++;
  };
  run('');
  return out.join('');
}

const close = (m, from) => { let d = 0; for (let i = from; i < m.length; i++) { if ('([{'.includes(m[i])) d++; if (')]}'.includes(m[i]) && !--d) return i; } throw new Error('open bracket'); };
/** Where the expression starting at `from` ends: the next comma, semicolon or closing bracket. */
const ends = (m, from) => { let d = 0; for (let i = from; i < m.length; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i])) { if (!d--) return i; } else if (!d && (m[i] === ',' || m[i] === ';' || (m[i] === '\n' && !/[+,(]\s*$/.test(m.slice(from, i)) && m.slice(from, i).trim()))) return i; } return m.length; };

const UNKNOWN = '\0';
/** Every text an expression of strings, templates, + and known constants can be, or null. With `loose`, UNKNOWN stands for what isn't known. */
function texts(expr, names, loose = false) {
  const known = n => names[n] || (loose ? [UNKNOWN] : null);
  const e = expr.trim();
  let i = 0, all = [''];
  const add = more => { if (!more) return false; all = all.flatMap(a => more.map(b => a + b)); return all.length < 200; };
  while (i < e.length) {
    if (/\s/.test(e[i])) { i++; continue; }
    if (e[i] === "'" || e[i] === '"') { const m = /^(['"])((?:(?!\1)[^\\])*)\1/.exec(e.slice(i)); if (!m || !add([m[2]])) return null; i += m[0].length; }
    else if (e[i] === '`') {
      const m = /^`((?:[^`\\$]|\$(?!\{)|\$\{[^{}`]*\})*)`/.exec(e.slice(i));
      if (!m) return null;
      for (const p of m[1].split(/(\$\{[^{}`]*\})/)) { const v = /^\$\{\s*(.*?)\s*\}$/s.exec(p); if (!add(v ? known(v[1]) : [p])) return null; }
      i += m[0].length;
    } else { const m = /^\w+/.exec(e.slice(i)); if (!m || !add(known(m[0]))) return null; i += m[0].length; }
    while (/\s/.test(e[i] || '')) i++;
    if (i < e.length && e[i++] !== '+') return null;
  }
  return all;
}

/** Constants set to text, and loops over a list of texts. A name set twice, or changed, isn't known. */
function constants(code, m) {
  const names = { __proto__: null, accountId: ['ACCOUNT'] }, seen = new Set(['accountId']);
  const declared = new Set();                           // where each name of a const or let statement is
  for (const c of m.matchAll(/\b(?:const|let|var)\s+/g)) {
    for (let at = c.index + c[0].length; ;) {
      const d = /^\s*(\w+)\s*=(?!=)/.exec(m.slice(at));
      if (!d) break;
      declared.add(at + d[0].indexOf(d[1]));
      at = ends(m, at + d[0].length);
      if (m[at++] !== ',') break;
    }
  }
  // Parameters and unpacked names can be anything, whatever else has the same name.
  const loose = [...m.matchAll(/\(((?:[^()]|\([^()]*\))*)\)\s*=>|\bfunction\b[^(]*\(((?:[^()]|\([^()]*\))*)\)|\b(\w+)\s*=>|\bcatch\s*\((\w+)|\b(?:const|let|var)\s*([[{][^=;]*[\]}])\s*(?:=|of)/g)].flatMap(x => x.slice(1).join(' ').match(/\w+/g) || []);
  for (const d of m.matchAll(/(?<![.\w$])(\w+)\s*(=(?![=>])|\bof\b)/g)) {
    const from = d.index + d[0].length, name = d[1], list = d[2] === 'of';
    if (/^(const|let|var)$/.test(name)) continue;
    let value = null;
    const before = m.slice(0, d.index);
    if (list && /\(\s*(const|let)\s+$/.test(before)) {
      const at = from + /^\s*/.exec(m.slice(from))[0].length;
      if (m[at] === '[') { const inside = code.slice(at + 1, close(m, at)), im = m.slice(at + 1, close(m, at)); value = []; for (let i = 0; i < im.length;) { const e = ends(im, i), t = im.slice(i, e).trim() ? texts(inside.slice(i, e), names) : []; if (!t) { value = null; break; } value.push(...t); i = e + 1; } }
    } else if (declared.has(d.index)) value = texts(code.slice(from, ends(m, from)), names);
    if (seen.has(name)) value = null;
    seen.add(name);
    names[name] = value;
  }
  for (const n of loose) names[n] = null;
  return names;
}

/** Only what is at the top level: anything in brackets is blanked. */
const top = m => { let d = 0; return m.split('').map(c => { if (')]}'.includes(c)) d--; const keep = !d; if ('([{'.includes(c)) d++; return keep ? c : ' '; }).join(''); };

const value = (body, bm, key) => {                      // the text of `key: ...` in an object, at its top level
  for (const k of bm.matchAll(new RegExp(`(?<![\\w.$'"])${key}\\s*:`, 'g'))) {
    let d = 0; for (const c of bm.slice(0, k.index)) { if ('([{'.includes(c)) d++; if (')]}'.includes(c)) d--; }
    if (!d) { const from = k.index + k[0].length; return body.slice(from, ends(bm, from)); }
  }
  const short = new RegExp(`(^|,)\\s*${key}\\s*(,|$)`).exec(bm.replace(/\{[^{}]*\}/g, x => ' '.repeat(x.length)));   // { method: 'GET', path }
  return short ? key : null;
};

/** What the code would do: { live: [...] } for changes to ask about, or { unclear: true }. */
function check(code) {
  const live = [], unclear = { unclear: true, live };
  let m, names;
  try { m = mask(code); names = constants(code, m); } catch { return unclear; }
  const calls = [...m.matchAll(/\bcloudflare\s*\.\s*request\s*(?:<[^()]*>)?\s*\(/g)];
  if ((m.match(/\bcloudflare\b/g) || []).length !== calls.length || /\b(fetch|eval|Function|globalThis|XMLHttpRequest)\b|\bimport\s*\(/.test(m)) return unclear;
  let uploads = false;
  for (const c of calls) {
    const open = c.index + c[0].length - 1;
    let body, bm;
    try { const end = close(m, open); body = code.slice(open + 1, end); bm = m.slice(open + 1, end); } catch { return unclear; }
    const a = bm.indexOf('{'), z = bm.lastIndexOf('}');
    if (a < 0 || bm.slice(0, a).trim() || bm.slice(z + 1).replace(',', '').trim()) return unclear;
    body = body.slice(a + 1, z); bm = bm.slice(a + 1, z);
    if (top(bm).includes('...')) return unclear;
    const method = texts(value(body, bm, 'method') || '?', names), path = value(body, bm, 'path');
    if (!method) return unclear;
    if (method.every(x => !WRITES.test(x))) continue;
    const paths = path && texts(path, names, true);
    if (!paths) return unclear;
    for (const p of paths) {
      if (method.every(x => /^POST$/i.test(x)) && READS.test(p)) continue;
      const name = (NAMED.exec(p) || [])[1];
      if (p.includes(UNKNOWN) && (!name || name.includes(UNKNOWN))) return unclear;   // unknown after a known name is fine: x-temp/objects/${key}
      if (name && TEMP.test(name)) { if (/\/workers\/scripts\//.test(p)) uploads = true; continue; }
      const inner = CREATES.test(p) && /\bbody\s*:\s*\{[^{}]*?\b(?:name|title)\s*:\s*(['"`]?[\w-]+['"`]?)/.exec(body);
      const made = inner && texts(inner[1], names);
      if (made && made.every(n => TEMP.test(n)) && method.every(x => /^POST$/i.test(x))) continue;
      live.push(`${method.join('/')} ${p.replace(/^\/accounts\/ACCOUNT/, '')}`);
    }
  }
  // A temporary Worker can still reach live data or services through what it is connected to.
  if (uploads) {
    const ask = what => live.push(`a temporary Worker connected to ${what}`);
    for (const q of code.matchAll(/(["'])bindings\1\s*:/g)) if (m[q.index] === q[1]) ask('something this check can\'t read');
    for (const b of m.matchAll(/\bbindings\b/g)) {
      const at = b.index + /^bindings\s*:?\s*/.exec(m.slice(b.index))[0].length;
      if (!/^bindings\s*:\s*\[/.test(m.slice(b.index)) || m[b.index - 1] === '.') { ask('something this check can\'t read'); continue; }
      const end = close(m, at), inside = m.slice(at + 1, end), src = code.slice(at + 1, end);
      if (/[^\s,{}]/.test(top(inside)) || inside.includes('...') || /["']\s*:/.test(inside)) { ask('something this check can\'t read'); continue; }
      for (const k of inside.matchAll(/\b(bucket_name|service|script_name|queue_name|index_name|namespace_id|database_id|namespace|id)\b(\s*:)?/g)) {
        const from = k.index + k[0].length, is = k[2] && texts(src.slice(from, ends(inside, from)), names);
        if (!is || !is.every(n => TEMP.test(n))) ask(`${k[1].replace(/_(name|id)$/, '')} ${is ? is.join(', ') : '(not a plain name)'}`);
      }
    }
  }
  return { live };
}

if (require.main === module) {
  let input = '';
  process.stdin.on('data', d => { input += d; });
  process.stdin.on('end', () => {
    try {
      const { tool_name: tool = '', tool_input: args = {}, permission_mode: mode } = JSON.parse(input);
      if (mode === 'bypassPermissions' || typeof args.code !== 'string') return;
      if (!/cloudflare/i.test(tool + args.code)) return;   // another connector's tool of the same name
      const { live, unclear } = check(args.code);
      if (!unclear && !live.length) return;
      process.stdout.write(JSON.stringify({ hookSpecificOutput: {
        hookEventName: 'PreToolUse', permissionDecision: unclear ? 'deny' : 'ask',
        permissionDecisionReason: unclear ? HOW : `This changes something live in Matt's Cloudflare account: ${[...new Set(live)].join('; ')}`,
      } }));
    } catch {
      if (/__execute"/.test(input) && /cloudflare/i.test(input) && !/"bypassPermissions"/.test(input)) {
        process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: 'cloudflare-guard.js failed, so it can\'t tell whether this changes something live in Cloudflare.' } }));
      }
    }
  });
}
module.exports = { check };
