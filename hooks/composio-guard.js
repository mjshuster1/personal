#!/usr/bin/env node
// PreToolUse hook, registered by install.js for Composio's meta tools under
// any server name (sessions call it "Composio" or by its connector ID). Search,
// tool lookup, connection links and reading saved skills always pass. The run-a-tool action
// (COMPOSIO_MULTI_EXECUTE_TOOL) passes without a prompt only when every
// Composio tool in it only reads (Matt,
// 2026-12-14: "be careful with tools that need write permissions, but I'm not
// too concerned about ones that need read"). Anything else gets no decision
// from this hook, so the session's normal permission check handles it: a
// prompt in the default mode, the auto-mode check in auto mode, and nothing
// in a routine that runs with permissions bypassed, so it never stalls one.
//
// Composio's remote computer (COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH)
// is refused outright, in every mode, with no prompt (Matt, 2026-12-23: "I can't
// sit here and babysit Composio permission requests"). It is not allowed instead
// because its code can call run_composio_tool, which would skip the read-only
// check below. Agents reached for it to open long results; the refusal tells
// them how to get those inline.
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

const NO_REMOTE = 'Composio\'s remote computer is off in Matt\'s setup (composio-guard.js), so do not retry it. '
  + 'To get a long result inline, run COMPOSIO_MULTI_EXECUTE_TOOL again with ONE tool per call and '
  + 'sync_response_to_workbench false. For GETANYAPI_WEB_SCRAPE, add jq ".data.markdown[0:12000]" to that tool\'s '
  + 'arguments, then [12000:24000] and so on. For other tools, ask for fewer fields or rows. If that cannot work, '
  + 'skip the source and say so. If Matt asked for the remote computer by name, tell him this hook blocks it.';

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
    if (/__COMPOSIO_REMOTE_(BASH_TOOL|WORKBENCH)$/.test(name)) {
      process.stdout.write(JSON.stringify({ hookSpecificOutput: {
        hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: NO_REMOTE,
      } }));
    } else if (/__COMPOSIO_(SEARCH_TOOLS|GET_TOOL_SCHEMAS|MANAGE_CONNECTIONS|SEARCH_SKILLS|USE_SKILL|WAIT_FOR_CONNECTIONS)$/.test(name)) allow('Composio lookup');
    else if (/__COMPOSIO_MULTI_EXECUTE_TOOL$/.test(name) && Array.isArray(tools) && tools.length
      && tools.every(t => readsOnly(t && t.tool_slug))) {
      allow(`Composio read-only: ${tools.map(t => t.tool_slug).join(', ')}`);
    }
  } catch { /* no decision: the normal permission check runs */ }
  process.exit(0);
});
}
