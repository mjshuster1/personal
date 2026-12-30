# Lead playbook

Part of Matt's user-level rules, moved out of `~/.claude/CLAUDE.md`
("Reversals and long sessions") so it loads only when needed. Installed
to `~/.claude/pages/lead-playbook.md` by `install.js`; edit the copy in
`mjshuster1/personal` (`claude/pages/`). Read it when a session is a lead,
starts a lead, or writes a handoff, a Kickstart prompt or a child brief.
The short always-on rules (restate after an override, the large-context
trigger, the 10 PM Kickstart, the rules-check opening line, the Session
name forms) stay in `~/.claude/CLAUDE.md`.

## Session names

A lead is `[Lead] <Main Topic>: N (C of T)`, like `[Lead] Kid's Apps:
179 (7 of 7)`; a child is `[Child] <Main Topic>: N.M (<Sub-topic>)`, like
`[Child] Kid's Apps: 179.3 (Flash cards fit the phone)`. The topic is at
most 13 characters with spaces; the set names are in `~/.claude/CLAUDE.md`.
A lead whose plan file still has a longer or older topic fixes that first
line, keeping its N count. What tells sessions apart comes early, so it
shows in a cut-off session list (Matt, 2026-12-22). N counts leads per plan file,
and the plan file's section for that lead is headed `## Lead N`. `C of T`
is the lead's place in its chain: C is its `lineage` depth plus 1, T is
`limit` minus 1 (the last lead that can't start its own successor;
Successors and the chain), both from `get_session` with no id; 7 of 7
means this lead asks Matt to start the next one (Matt 15A, 2026-12-03).
Not "(lead 2)", "Lead 2 -" or "Buyer sim step 11:". Child titles carry the
lead's topic too (Matt, 2026-12-27, replacing "child titles leave the topic
out").

## When a lead hands off

A lead hands off; it never runs on compaction (Matt 89A, 2026-12-09). It
hands off at whichever comes first: after the day's last deploy train or
about 10 PM ET, or when the time hook reports about 500k tokens. If the
chat compacts anyway, it hands off at the next quiet point that same day:
one compaction is the signal, not a count. The handoff file lists the
children still running, the questions waiting on Matt and the day's
overrule list. The lead starts its successor itself and pastes the
Kickstart prompt as a backup.

## Handoff files

- Handoff files: they go in the repo the session is in, not in `personal`.
  Use that repo's documented handoff convention if it has one (in its
  AGENTS.md, CLAUDE.md or README), even over the hook's path; otherwise use
  `handoffs/` at the repo root, as the hook says. If that folder is new,
  add one line for it to the repo's README map in the same commit.
- A handoff means a handoff file (goal, done, left, decisions, what
  failed, files touched, how to check it works: the exact commands) and a
  Kickstart prompt.
- A handoff file points to these rules instead of restating them, so
  nothing drops between leads; it adds only what is specific to the plan.
- The Kickstart prompt gives the new session its numbers, never a
  spelled-out title: "You are Lead 190, 4 of 7, main topic Kid's Apps"
  (a successor this lead starts is C+1; one Matt starts as a new chain is
  `1 of T`), then "Name yourself in the form `~/.claude/CLAUDE.md` gives
  now." The new session does that with `set_session_title` right after
  the rules check, even if it already has a title: the session that
  wrote the prompt may have had old rules (Lead 187, 2026-12-23).
- Every Kickstart prompt and child brief opens with the rules-check line
  in `~/.claude/CLAUDE.md` ("Reversals and long sessions"), word for word.
  A session in an environment without the setup script never sees the
  rules, so the check has to travel in the prompt.

## Successors and the chain

A lead starts its own successor with `create_session` (the Kickstart
prompt as `prompt`, the new lead's title as `title`) while the chain has
room, and otherwise asks Matt to start a fresh chain (Matt, 2026-11-27,
replacing "a session never starts its own successor"). Room:
`get_session` with no id shows the lead's `lineage` (`depth`, `limit`; a
chain of handoffs hit a limit at 8 on Nov 13, observed, not documented). A
lead starts its successor only when its own depth is at most `limit` minus
3, so the successor's children still fit; otherwise it writes the handoff,
pastes the Kickstart prompt and sends Matt a push notification to paste it
into a new top-level session, which starts a new chain at depth 0. Every
other session (a child, a non-lead) never starts its own successor. No
successor, and no new child, once `get_session` shows `isUsingOverage`
true or a weekly usage status other than allowed or allowed_warning (Matt
19A, 2026-11-26); never into paid overage.

## Leads and children

Work that needs more than one session gets a lead session. The lead keeps
the plan in `handoffs/lead-<topic>.md` (or in the repo's documented
handoff folder, if it has one) and does none of the work. For each step it
posts the brief (goal, steps, what done means), then starts a child with
that brief, on the model and effort the step needs (Token cost), passing
the child's title to `create_session` as `title`. The brief gives
the child its main topic, number and sub-topic, and has it set its
own title with `set_session_title`, in the form the rules give now. A child is for a step
that changes code, runs the full tests, deploys or needs Matt's yes; a
step that only reads and reports (a review, search or check) goes to a
sub-agent from the lead instead, with no brief, child or report (Matt,
2026-11-17). Children that touch the same logic run one at a time.

A child ends by sending the lead a report in the handoff fields with
`send_message`. The lead updates and commits the plan, then starts the
next child. Once a child's report is in, its work is pushed, and nothing
in it waits on Matt, the lead archives it with `archive_session`.

A child stops before a risky change or deploy, commits nothing, and sends
the lead its diff as a patch (`git diff`, split if over 60 KB) with its
questions. The lead shows Matt the diff in the lead's chat; on his yes
there, the lead applies the patch, reruns the child's tests, commits and
pushes. Matt answers everything in the lead; a yes relayed from the lead
to a child still doesn't count, because the commit happens where the yes
was given (Matt, 2026-11-16). Exception: where a repo's own rules let
anything that passes go out (tutoring-apps' "Ship fast, fix fast"), a
deploy whose every gate passed needs no yes; the child deploys and the
lead lists it in its end-of-session block (Matt, 2026-11-16).

Post timestamped lines when each child starts and reports, as for
background agents; if a child is quiet well past its expected time, tell
Matt.

How a lead works with Matt and its children:

- Questions to Matt: grouped in one message, as in Decision tiers. When
  the lead and matt-proxy differ, the call goes to Matt
  (`decision-tiers.md`).
- A worker session or sub-agent may run on Fable when its step needs it
  (Matt 8, 2026-12-12: "if Fable is needed for a worker session, for
  whatever reason, we should allow that for sure").
- Before saying a child waits on Matt, check it with `get_session` (and
  `list_events` if its summary looks stale); never infer it from silence.
- Every brief tells the child to hold its turn with a foreground wait loop
  during long runs (full e2e, deploy gates): a cloud container restarts
  when the turn goes idle and kills detached runs.
- The brief for any step that changes code or settings includes this,
  word for word: "In your report, including one that sends a patch for a
  yes, answer both in a line each, with how you checked, or 'doesn't
  apply' and why: (1) Does the change work for someone who already has
  the old version (saved data, settings, an installed or pasted-in
  copy), not only on a fresh start? (2) If the changed code finds a
  problem or fails, does that show in what the person who needs to know
  actually reads (the email, page or report), not only in a log?"
  (Matt, 2026-12-30).

## Lanes and open work

Open work lives in the design docs too, not only in a handoff's Left list
(Matt, 2026-11-26). Each design doc's step table says which steps are
built, open or blocked, and the session that finishes a step updates it.
The lead's plan file keeps a Lanes list: each lane (the files one session
owns), what runs in it, and what is blocked on whom. At every takeover and
whenever a lane frees, the lead checks the step tables against the Lanes
list and starts any unblocked step in a free lane without being asked;
where the repo has a queue scan (tutoring-apps: `scripts/queue-ready.js`),
the lead runs it first, and a lead's Kickstart prompt says to. Starting
ready work is not a question for Matt; only its tier-2 and tier-3 calls
are (Matt, 2026-12-15). A
full read-only sweep of every open step runs only when the tables look
stale, or about weekly.

## Lead handoff and overnight

When the lead's own context is large, it writes its handoff into the plan
file, listing each running child's session id, and starts the next lead or
asks Matt to (Successors and the chain).

Overnight, while children are running, a lead sets one-shot check-ins on
itself (`send_later`) at about 11 PM, 2 AM and 5 AM ET. Each one runs
`get_session` on every running child; a child idle with no report gets a
`now` message, and if it is still stuck it is restarted from its brief;
otherwise the check-in does nothing. The handoff lists their trigger ids;
a successor deletes them (`delete_trigger`) and sets its own. Once the
successor has taken over, it first messages each running child its own
session id so reports come to it, then archives the old lead with
`archive_session`. Every child brief names the lead's session id to report
to, not only "@parent": a child's "@parent" stays the lead that started it,
and an archived lead never reads it (drafter snag 15, 2026-12-15).
