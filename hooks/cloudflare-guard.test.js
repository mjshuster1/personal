// node hooks/cloudflare-guard.test.js
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const { check } = require('./cloudflare-guard.js');
const says = code => { const r = check(code); return r.unclear ? 'unclear' : r.live.length ? 'live' : 'fine'; };
const S = 'const S = `/accounts/${accountId}/workers/scripts`;';
const cases = {
  fine: [
    'async () => (await cloudflare.request({method:\'GET\', path:`/accounts/${accountId}/workers/scripts`})).result.map(s=>[s.id,s.modified_on])',
    'async () => { const r = await cloudflare.request({ method: "GET", path: `/accounts/${accountId}/r2/buckets` }); if (/x[/)]y/.test(r)) return 1; return r.result; }',
    'async () => cloudflare.request({method:\'POST\', path:`/accounts/${accountId}/workers/observability/telemetry/query`, body:{limit:5}})',
    `async () => { ${S} await cloudflare.request({ method: 'DELETE', path: \`\${S}/dictate-next-temp\` }); }`,
    `async () => { ${S} for (const n of ['a-temp', 'dictate-b-temp']) await cloudflare.request({ method: 'DELETE', path: \`\${S}/\${n}\` }); }`,
    `async () => { const T = 'x-temp', ns = 1; ${S} await cloudflare.request({ method: 'POST', path: S + '/' + T + '/subdomain', body: { enabled: true } }); }`,
    'async () => cloudflare.request({ method: "POST", path: `/accounts/${accountId}/r2/buckets`, body: { name: "carry-temp" } })',
    'async () => { const path = `/accounts/${accountId}/workers/scripts/a-temp`, body = {}; return cloudflare.request({ method: "PUT", path, body }); }',
    'async () => { const N = "f-temp"; return cloudflare.request({ method: "POST", path: `/accounts/${accountId}/containers/applications`, body: { name: N, x: { y: 1 } } }); }',
    'async () => { for (const o of list) await cloudflare.request({ method: "DELETE", path: `/accounts/${accountId}/r2/buckets/x-temp/objects/${o.key}` }); }',
    'async () => { const cur = {}; return cloudflare.request({ method: "POST", path: `/accounts/${accountId}/workers/scripts/x-temp/subdomain`, body: { ...cur, x: {} } }); }',
    // Source for a temporary Worker holds PUT, fetch and cloudflare as text.
    `async () => { ${S} const code = \`import { DurableObject } from 'cloudflare:workers'; export default { async fetch(req, env) { if (req.method !== 'PUT') return fetch('https://x/' + "a"); return \\\`\\\${1}\\\`; }, service: 1, id: 2 }\`;
      const f = new FormData(); f.append('m', new Blob([JSON.stringify({ main_module: 'c.js', bindings: [{ type: 'ai', name: 'AI' }, { type: 'r2_bucket', name: 'B', bucket_name: 'carry-temp' }] })]));
      await cloudflare.request({ method: 'PUT', path: \`\${S}/dictate-carry-temp\`, body: f }); return 'ok'; }`
  ],
  live: [
    `async () => { ${S} const cur = (await cloudflare.request({ method: 'GET', path: S })).result; await cloudflare.request({ method: 'PUT', path: \`\${S}/x-temp\`, body: { bindings: cur.bindings } }); }`,
    `async () => { ${S} const cur = {}; await cloudflare.request({ method: 'PUT', path: \`\${S}/x-temp\`, body: { bindings: [...cur.b, { type: 'ai', name: 'AI' }] } }); }`,
    `async () => { ${S} await cloudflare.request({ method: 'PUT', path: \`\${S}/x-temp\`, body: { "bindings": [{ "type": "d1", "id": "abc" }] } }); }`,
    `async () => { ${S} const bucket_name = 'a-temp'; await cloudflare.request({ method: 'PUT', path: \`\${S}/x-temp\`, body: { bindings: [{ type: 'r2_bucket', name: 'B', bucket_name }] } }); }`,
    'async () => cloudflare.request({ method: "DELETE", path: `/accounts/${accountId}/r2/buckets/dictate-data/objects/${o.key}` })',
    'async () => { const path = `/accounts/${accountId}/workers/scripts/dictate`; return cloudflare.request({ method: "PUT", path }); }',
    'async () => cloudflare.request({ method: "DELETE", path: `/accounts/${accountId}/workers/scripts/dictate` })',
    `async () => { ${S} const base = \`\${S}/dictate\`; await cloudflare.request({ method: 'PUT', path: base + '/content', body: f }); }`,
    `async () => { ${S} for (const n of ['a-temp', 'tutoring-apps']) await cloudflare.request({ method: 'DELETE', path: \`\${S}/\${n}\` }); }`,
    'async () => cloudflare.request({ method: "delete", path: `/accounts/${accountId}/workers/scripts/om-access-test` })',
    'async () => cloudflare.request({ method: "PUT", path: `/accounts/${accountId}/r2/buckets/dictate-data/objects/words-temp` })',
    'async () => cloudflare.request({ method: "POST", path: `/accounts/${accountId}/d1/database/abc/query`, body: { sql: "drop table x" } })',
    'async () => cloudflare.request({ method: "DELETE", path: `/accounts/${accountId}/storage/kv/namespaces/f15c84` })',
    'async () => cloudflare.request({ method: "POST", path: `/accounts/${accountId}/r2/buckets`, body: { name: "real" } })',
    'async () => cloudflare.request({ method: "POST", path: "/zones/1/dns_records", body: { name: "x-temp" } })',
    `async () => { ${S} const b = { bindings: [{ type: 'r2_bucket', name: 'B', bucket_name: 'dictate-builds' }] }; await cloudflare.request({ method: 'PUT', path: \`\${S}/up-temp\`, body: b }); }`,
    `async () => { ${S} const b = { bindings: [{ type: 'service', name: 'N', service: 'dictate' }] }; await cloudflare.request({ method: 'PUT', path: \`\${S}/up-temp\`, body: b }); }`,
    `async () => { ${S} const ns = '123'; const b = { bindings: [{ type: 'kv_namespace', name: 'K', namespace_id: ns }] }; await cloudflare.request({ method: 'PUT', path: \`\${S}/up-temp\`, body: b }); }`
  ],
  unclear: [
    "async () => { const cf = async (path, method = 'GET') => cloudflare.request({ method, path }); await cf(`/accounts/${accountId}/workers/scripts/dictate`, 'DELETE'); }",
    `async () => { ${S} const n = 'a-temp'; await Promise.all(['dictate'].map(n => cloudflare.request({ method: 'DELETE', path: \`\${S}/\${n}\` }))); }`,
    `async () => { ${S} const n = 'a-temp'; const go = async ({ n }) => cloudflare.request({ method: 'DELETE', path: \`\${S}/\${n}\` }); }`,
    `async () => { ${S} const n = 'a-temp'; { const { n } = x; await cloudflare.request({ method: 'DELETE', path: \`\${S}/\${n}\` }); } }`,
    'async () => { const path = `/x/${id}`; return cloudflare.request({ method: "PUT", path }); }',
    'async () => { const go = (method, path) => cloudflare.request({ method, path }); await go("DELETE", "/x"); }',
    'async () => { const g = (m, p) => cloudflare.request({ method: m, path: p }); return g("GET", "/x"); }',
    'async () => { const c = cloudflare; return c.request({ method: "GET", path: "/x" }); }',
    'async () => cloudflare["request"]({ method: "DELETE", path: "/x" })',
    'async () => { const { request } = cloudflare; }',
    'async () => { const o = { method: "DELETE", path: "/x" }; return cloudflare.request(o); }',
    'async () => { const o = { method: "DELETE" }; return cloudflare.request({ method: "GET", path: "/x", ...o }); }',
    'async () => fetch("https://api.cloudflare.com/client/v4/x", { method: "DELETE" })',
    `async () => { ${S} const l = (await cloudflare.request({ method: 'GET', path: S })).result; for (const s of l) await cloudflare.request({ method: 'DELETE', path: \`\${S}/\${s.id}\` }); }`,
    `async () => { ${S} let n = 'a-temp'; n = 'dictate'; await cloudflare.request({ method: 'DELETE', path: \`\${S}/\${n}\` }); }`,
    `async () => { ${S} const n = 'a-temp'; { const n = 'dictate'; await cloudflare.request({ method: 'DELETE', path: \`\${S}/\${n}\` }); } }`,
    'async () => { const x = `open'
  ]
};
for (const [want, codes] of Object.entries(cases)) for (const c of codes) assert.equal(says(c), want, c);

const run = (code, more = {}) => execFileSync('node', [require.resolve('./cloudflare-guard.js')], { input: JSON.stringify({ tool_name: 'mcp__cloudflare__execute', tool_input: { code }, ...more }) }).toString();
assert.equal(run(cases.fine[0]), '');
assert.equal(JSON.parse(run(cases.live[0])).hookSpecificOutput.permissionDecision, 'ask');
assert.equal(JSON.parse(run(cases.unclear[0])).hookSpecificOutput.permissionDecision, 'deny');
assert.equal(run(cases.live[0], { permission_mode: 'bypassPermissions' }), '');
assert.equal(run('fetch(1)', { tool_name: 'mcp__other__execute' }), '');
assert.equal(execFileSync('node', [require.resolve('./cloudflare-guard.js')], { input: 'nonsense' }).toString(), '');
console.log('cloudflare-guard: all pass');
