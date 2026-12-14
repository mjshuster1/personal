#!/usr/bin/env node
// PreToolUse hook, registered by install.js for Composio's meta tools under
// any server name (sessions call it "Composio" or by its connector ID). Search,
// tool lookup and connection links always pass. The run-a-tool action
// (COMPOSIO_MULTI_EXECUTE_TOOL) passes without a prompt only when every
// Composio tool in it only reads (Matt,
// 2026-12-14: "be careful with tools that need write permissions, but I'm not
// too concerned about ones that need read"). Anything else gets no decision
// from this hook, so the session's normal permission check handles it: a
// prompt in the default mode, the auto-mode check in auto mode, and nothing
// in a routine that runs with permissions bypassed, so it never stalls one.
//
// A tool only reads when its slug (like GMAIL_FETCH_EMAILS) has a read word
// and no write word. Unknown words count as writes. Always exits 0.

const READ = new Set(['GET', 'GETS', 'LIST', 'FETCH', 'SEARCH', 'READ', 'FIND', 'QUERY',
  'RETRIEVE', 'LOOKUP', 'DESCRIBE', 'VIEW', 'ANSWER', 'CONTENTS', 'SCRAPE', 'DOWNLOAD',
  'COUNT', 'CHECK', 'PREVIEW']);
const WRITE = new Set(['SEND', 'CREATE', 'UPDATE', 'DELETE', 'POST', 'PATCH', 'PUT', 'ADD',
  'REMOVE', 'MOVE', 'TRASH', 'UNTRASH', 'SHARE', 'REPLY', 'FORWARD', 'INSERT', 'UPLOAD',
  'MODIFY', 'SET', 'ARCHIVE', 'MARK', 'APPLY', 'EXECUTE', 'RUN', 'INVITE', 'CANCEL',
  'SCHEDULE', 'MERGE', 'EDIT', 'WRITE', 'REVOKE', 'GRANT', 'ASSIGN', 'CLOSE', 'OPEN',
  'START', 'STOP', 'PUBLISH', 'SUBMIT', 'APPROVE', 'COPY', 'RENAME', 'LABEL', 'UNLABEL',
  'DRAFT', 'BATCH', 'BULK', 'UPSERT', 'IMPORT', 'REACT', 'PIN', 'UNPIN', 'ENABLE',
  'DISABLE', 'CHARGE', 'REFUND', 'PAY', 'TRANSFER', 'ACCEPT', 'DECLINE', 'RESPOND']);

function readsOnly(slug) {
  const words = String(slug || '').toUpperCase().split(/[^A-Z]+/).filter(Boolean);
  if (!words.length || words.some(w => WRITE.has(w))) return false;
  return words.some(w => READ.has(w));
}

if (require.main === module) {
let input = '';
process.stdin.on('data', d => { input += d; });
process.stdin.on('end', () => {
  try {
    const { tool_name: name = '', tool_input: args = {} } = JSON.parse(input);
    const allow = why => process.stdout.write(JSON.stringify({ hookSpecificOutput: {
      hookEventName: 'PreToolUse', permissionDecision: 'allow', permissionDecisionReason: why,
    } }));
    const tools = args.tools;
    if (/__COMPOSIO_(SEARCH_TOOLS|GET_TOOL_SCHEMAS|MANAGE_CONNECTIONS)$/.test(name)) allow('Composio lookup');
    else if (/__COMPOSIO_MULTI_EXECUTE_TOOL$/.test(name) && Array.isArray(tools) && tools.length
      && tools.every(t => readsOnly(t && t.tool_slug))) {
      allow(`Composio read-only: ${tools.map(t => t.tool_slug).join(', ')}`);
    }
  } catch { /* no decision: the normal permission check runs */ }
  process.exit(0);
});
}
