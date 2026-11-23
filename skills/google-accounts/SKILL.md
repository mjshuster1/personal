---
name: google-accounts
description: Which Gmail, Google Calendar and Google Drive connector is which of Matt's accounts (Cuepri, personal, advisory), and the rules for using them. Load before any Gmail, Calendar or Drive call, and whenever a task needs venture or personal mail, events or files.
---

# Google accounts

Matt has three Google accounts, each connected as its own claude.ai
connector for Gmail, Calendar and Drive. The tool names don't say which
account they reach, so use this map.

## Map

Verified 2026-11-23 by reading each connector's own mail, primary calendar
and recent files.

| Account | Address | Gmail | Calendar | Drive |
|---|---|---|---|---|
| Cuepri (day job) | matt@cuepri.com | `Gmail` | `Google_Calendar` | `Google_Drive` |
| Personal | mjshuster1@gmail.com | `Gmail_527aaf42` | `Google_Calendar_d18f7842` | `Google_Drive_bacfd4b6` |
| Advisory (venture) | matt@shusteradvisory.com | `Gmail_dbc3ba55` | `Google_Calendar_ad556c3c` | `Google_Drive_9fa03802` |

Tool names are `mcp__<connector>__<tool>`, for example
`mcp__Gmail_527aaf42__search_threads`.

Google Docs, Sheets and Slides have one connector each (`Google_Docs`,
`Google_Sheets`, `Google_Slides`). Which account they reach is not checked
yet; assume Cuepri and confirm from the first result.

The codes after the underscore are probably tied to each connector and
may change if Matt removes and reconnects one (unverified). So treat the
map as a starting point and confirm, per the rules below.

## Rules

1. **Pick the account on purpose.** Use the connector for the account the
   task is about. Venture work uses Advisory; family and personal use
   Personal. Cuepri mail is read for venture matches only per the day-job
   rule in consultant-workspace.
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
   skill names the recipient and the send (`sick-day`). Never create a
   Gmail draft; email drafts go in chat.
5. **Search results are previews.** Gmail `search_threads` shows only the
   oldest messages of each thread; read the thread with `get_thread`
   before saying anything about recent mail.
6. Client files may hold PHI. Don't copy file contents into a repo unless
   Matt asks, and screen them first per the repo's PHI rule.

## Composio (only the CRM routine, until switched)

Composio still holds Gmail for the advisory and personal accounts, used
only by consultant-workspace's daily CRM routine (`ops/crm-daily.md`),
because a scheduled task's connectors can only be changed in the claude.ai
routine settings. Once that routine uses the connectors above, delete this
section and Matt can remove the Google accounts from Composio. Composio
itself stays: cuepri-workspace uses it for HubSpot bulk updates.

Aliases: `gmail-advisory` (Advisory), `gmail-personal` (Personal). The
default Composio Gmail account is the Cuepri inbox, so name the account on
every call, and never use `gmail-get.cuepri`. `ops/crm-daily.md` has the
exact calls.
