---
name: google-accounts
description: "Which Gmail, Calendar and Drive connector is which of Matt's Google accounts (personal, advisory; none for Cuepri), and the rules for using them. Load before any Gmail, Calendar or Drive call, or a task that needs venture or personal mail, events or files."
---

# Google accounts

Matt has two Google accounts connected, each as its own claude.ai
connector for Gmail, Calendar and Drive. His Cuepri (day job) Google
account can no longer be connected to Claude at all (Matt, 2026-12-16):
there is no Cuepri mail, calendar or Drive connector, so don't look for
one or stand another account in for it. The tool names don't say which
account they reach, so use this map.

## Map

Verified 2026-11-23 by reading each connector's own mail, primary calendar
and recent files.

| Account | Address | Gmail | Calendar | Drive |
|---|---|---|---|---|
| Personal | mjshuster1@gmail.com | `Gmail_527aaf42` | `Google_Calendar_d18f7842` | `Google_Drive_bacfd4b6` |
| Advisory (venture) | matt@shusteradvisory.com | `Gmail_dbc3ba55` | `Google_Calendar_ad556c3c` | `Google_Drive_9fa03802` |

Tool names are `mcp__<connector>__<tool>`, for example
`mcp__Gmail_527aaf42__search_threads`.

Google Docs, Sheets and Slides have one connector each (`Google_Docs`,
`Google_Sheets`, `Google_Slides`). Which account they reach is not checked
yet; confirm it from the first result before relying on it.

The code after the underscore is the start of the connector's own id
(seen in the CRM routine's connector list, 2026-11-23), so it stays the
same unless Matt removes and reconnects that account, which probably
makes a new id (unverified). That's why rule 2 still confirms the account from the first result.

## Rules

1. **Pick the account on purpose.** Use the connector for the account the
   task is about. Venture work uses Advisory; family and personal use
   Personal.
2. **Confirm before relying on it.** The first result from a connector
   shows its account: the sender on a sent message, `creator`/`organizer`
   with `self: true` or the `summary` on a primary-calendar event, a file's
   `owner`. If it doesn't match the map, stop, tell Matt, and fix the map
   in the same change. Don't fall back to another account.
3. **Before any send or write, check first.** One cheap read on the same
   connector, and its account must match: Gmail `search_threads` with
   `query: "in:sent"`, `pageSize: 1`, `view: THREAD_VIEW_METADATA_ONLY`
   (the sender is the account); Calendar `list_events` on `primary` with
   `pageSize: 1`; Drive `list_recent_files` with `pageSize: 1`.
4. **Read only unless Matt asks for more in the same request.** No draft,
   label, archive, delete, share, move or event change. Send only when
   Matt asks for that send in the current conversation, or an approved
   skill names the recipient and the send (`sick-day`, `ai-research-digest`). Never create a
   Gmail draft; email drafts go in chat.
5. **Search results are previews.** Gmail `search_threads` shows only the
   oldest messages of each thread; read the thread with `get_thread`
   before saying anything about recent mail.
6. Client files may hold PHI. Don't copy file contents into a repo unless
   Matt asks, and screen them first per the repo's PHI rule.
