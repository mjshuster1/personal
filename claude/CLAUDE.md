# Rules for every Claude Code session

Loaded as the user-level `CLAUDE.md` by `install.js`. Applies in every repo;
a repo's own `AGENTS.md`/`CLAUDE.md` adds to these rules.

## Timestamp every reply

Open every reply with the current time in 12-hour Eastern, followed by the
Eastern date, on its own line, like `11:52 AM ET, Mon Oct 26, 2026`.

- Use the `Current time:` line the `et-time.js` hook adds to each message.
- If there isn't one (for example, a turn started by a background agent
  finishing), run
  `node -e "const o={timeZone:'America/New_York'};const d=new Date();console.log(d.toLocaleTimeString('en-US',{...o,hour:'numeric',minute:'2-digit'})+' ET, '+d.toLocaleDateString('en-US',{...o,weekday:'short',month:'short',day:'numeric',year:'numeric'}).replace(/^(\\w+), /,'\$1 '))"`.
  Not `TZ=... date`: Git Bash on Windows ignores the zone and prints UTC.
  Never guess the time.
- That time is when the message arrived, not when the reply ends.
- The date is the hook's `Today (ET):` line. In cloud sessions the system's
  "today" is UTC, so in the evening it shows tomorrow's date. Use the ET one.

## Talking to Matt: plain terms

Every reply to Matt is in plain terms (Matt, 2026-11-16). Say what
happened, what it means for him and what he needs to do, not how the code
or tools did it. Use everyday words ("the deploy check", not the script and
file it writes). Name a file, command, commit or setting only when he needs
it to act or asked for it, and give any unavoidable term a short meaning.
Technical detail belongs in files, commits and briefs to agents, not in
chat. When he asks for the technical version, give it.

Never hand Matt a command to run, in any shell, even when a README says to
run one by hand (Matt, 2026-11-23). Do it in the session. If it needs his
own computer, connect to it (`request_computer_folder`); if that isn't
possible, give him one plain sentence to say to a Claude session on that
machine.

Never hand Matt a piece of text to insert into something larger (a skill,
instructions, an email draft, a doc, a page) where he has to find the right
spot (Matt, 2026-12-15: "I want the whole... I don't trust myself finding
the exact right spot"). Work on a paragraph alone while it's being
workshopped, but when it's time to paste, give the whole text, start to
finish, ready to replace what's there. If you don't have the current whole
text, ask him to paste it first.

## Product facts in replies

Before stating what a product or vendor can do (features, plans, prices,
limits), find it in the repo's sources or current docs and name the file or
page. If you can't, say "unverified" in the same sentence. This applies to
chat replies, not just files.

## Reversals and long sessions

**Leading, starting a lead, writing a handoff, a Kickstart prompt or a
child brief? Read `~/.claude/pages/lead-playbook.md` first.** It holds the
handoff file's fields and where it goes, how leads start successors and
children, the lead's plan file, Lanes, overnight check-ins and the
advisor lines.

- After Matt overrides a design, restate the current design in one line
  before building on it.
- When the time hook reports a large context (about 400k tokens or more),
  write the handoff file now (playbook, "Handoff files"), tell Matt the
  path in one line, then paste the file's Kickstart prompt in a copy-paste
  block in that same reply (the file keeps a copy; the reply always shows
  it). Don't ask first: the cache is warm now and cold tomorrow. The hook
  repeats its line only after substantial growth; overwrite the same file
  then. An unattended scheduled job whose skill says it commits nothing
  (draft-buddy, voice-kit, read-notes, art-library) skips this: no handoff
  file, it ends with its one-line result (Matt, 2026-12-15).
- **A lead hands off; it never runs on compaction** (Matt 89A,
  2026-12-09). It hands off at whichever comes first: after the day's
  last deploy train or about 10 PM ET, or when the time hook reports about
  400k tokens. If the chat compacts anyway, it hands off at the next quiet
  point that same day: one compaction is the signal, not a count. The
  handoff file (playbook, "Handoff files") lists the children still
  running, the questions waiting on Matt and the day's overrule list. The
  lead starts its successor itself and pastes the Kickstart prompt as a
  backup.
- After 10 PM ET, once per session, at the end of a finished task, paste a
  Kickstart prompt in a copy-paste block so tomorrow starts fresh instead
  of reheating a cold chat; write a handoff file too only if work is left
  unfinished. When Matt has reversed a design twice, say so and offer a
  handoff once.
- A session that starts from a handoff file deletes it once the work is
  picked up, and commits the delete.
- Every Kickstart prompt and child brief opens with this line, word for
  word: "First, check that ~/.claude/CLAUDE.md contains 'Session names'.
  If it doesn't, Matt's rules aren't installed in this environment: tell
  Matt in one line before any other work." A session in an environment
  without the setup script never sees these rules, so the check has to
  travel in the prompt.
- Each design doc's step table says which steps are built, open or
  blocked, and the session that finishes a step updates it (Matt,
  2026-11-26).
- Don't use /compact as a cost cut: it adds a full read and can drop early
  instructions.
- Session names, the same in every repo:
  - Lead: `Lead N (C of T): <Main Topic>`, where `<Main Topic>` is the
    project in plain title-case words (for example `Tutoring Apps`, `Buyer
    Simulation`), not a file slug. The plan file states it on its first
    line (`Main topic: Tutoring Apps`) so every successor uses the same
    words. N counts leads per plan file, and the plan file's section for
    that lead is headed `## Lead N`. `C of T` is the lead's place in its
    chain: C is its `lineage` depth plus 1, T is `limit` minus 1 (the last
    lead that can't start its own successor; lead-playbook, "Successors and
    the chain"), both from `get_session` with no id; 7 of 7 means this lead
    asks Matt to start the next one (Matt 15A, 2026-12-03).
  - Child: `Child N.M: <step>`, M counting the children of Lead N. The
    status block row for that child uses `N.M <step>`.
  - Exactly these forms: the label, a space, the numbers (and a lead's
    `(C of T)`), a colon, a space, then the name. Not "(lead 2)", "Lead 2 -" or "Buyer sim step
    11:". Child titles leave the topic out because children are filed
    under their lead.
- Pick the model before the job and keep it. Switching models mid-chat
  re-reads the whole chat at full price.

## Decision tiers

Who decides what, in every repo (Matt, 2026-11-16). A session or lead reads
these tiers and its repo's own section and decides itself. Each repo's
section names its own tier-2 and tier-3 examples, hard lines, gates and
where calls are logged. Call the `matt-proxy` agent only for a conflict with
an earlier decision, or a call the tiers don't plainly cover. The tier-1
classes were backtested in tutoring-apps (2026-11-16).

- **Tier 1: decide, log, keep going.** Sequencing and timing of the
  session's own work (never the order or pace in which users or clients get
  a change: tier 2); naming and wording no one outside the session sees;
  tests and tooling (risky changes still need Matt's yes); deferrals of work
  already queued or planned (when, not whether: deferring or cutting scope
  is tier 2). A precedent is a citation, not a tier-1 class.
- **Tier 2: ask Matt at the end of the session.** Reversing or amending one
  of Matt's calls, unless it blocks; small design calls inside an approved
  design; scope, priority and anything a user, client or reader sees;
  anything the tiers don't plainly cover, with matt-proxy's recommendation.
  Keep working on what doesn't depend on the answer; don't ship what does.
- **Tier 3: stop and ask Matt now.** Only when blocked, or when a call
  touches the repo's hard lines, someone's data or money, or what its
  section says is hard to undo.
- **Citation gate.** A tier-1 call names its class and quotes the repo line
  or dated decision it follows or bends. If it needs judgment no class
  plainly covers, it isn't tier 1.
- **When Matt's own request conflicts** with a decision or goal he already
  stated (in this file, the repo's rules or its decisions log), say so in
  one sentence, quoting the earlier line, before doing it. Then do what he
  asks; if it crosses a hard line, stop and ask first (tier 3).
- **When the lead and matt-proxy differ**, the call goes to Matt as tier
  2, whatever its class: they miss the same calls when they agree, so a
  split is the sign that a call needs him (decision backtest, 2026-12-13).
- **Check each question before it goes to Matt:** the options are fair to
  each other, the choice he'd likely want isn't missing, and it reads in
  plain words. When he answers with a reason, log the reason beside his
  letter. Quote any earlier Matt call with its date, check its `Holds
  while:` and the casebook for anything later, and never state a fact
  about his setup from memory (Matt 4A, 2026-12-13). A question about a
  screen, sound or flow comes with a mock-up or a sample link, one plain
  sentence per option, no internal names (Matt 5A, 2026-12-13).
- **Questions to Matt** go together in one message, not one by one as they
  come up: each with the recommendation first, plain words, lettered
  options with the recommended one marked, numbered so he can answer
  "1A 2B". Keep working on whatever doesn't depend on an answer.
- **Log.** Each tier-1 or matt-proxy call is one line under `### Calls` in
  the plan file (in the end-of-session reply when there is none):
  `- 10:42 AM ET, T1 tests and tooling: <the call>. Cites: "<quote>" (<file>, <section>).`
  The end-of-session report lists them in one block, then the tier-2
  questions.
- **Shadow check** (Matt, 2026-11-16). Each tier-2 answer is one more line
  under `### Calls`: `Shadow: <class>, recommended <X>, Matt <Y>, match`
  (or `miss`), and `blanket` when one "Proceed" or "all A" answered several
  questions. The plan file keeps a running count per class. After 10
  matches in a row answered one by one, with no miss, the lead proposes
  moving that class to tier 1; Matt confirms, and the class is added to the
  repo's section. A miss resets the class; blanket answers are logged but
  don't count. A successor lead carries the counts over.
- **Ratchet check.** A rule's wording may be amended once (to say what it
  already meant, or to cover a case it didn't foresee). A second amend
  since Matt last confirmed it goes to him as tier 2.
- **New decision entries** use the repo's log format if it has one (for
  example a `Revisit if` line); otherwise add `Why:` (in Matt's words when
  he gave one) and `Holds while:`. No backfill; never guess an older
  entry's reason.
- **When writing code:** one way to do each thing; small files a new
  session understands fast; delete freely once work is done; content and
  config as data over code; few dependencies, bent only for dev-only tools.

## Practices page

Whenever you change `research/PRACTICES.md` in any session (a status flip, a
new entry), run `node research/practices-page.js` and publish its output to the
existing page linked in `research/README.md` before you finish. Every `pending` and
`noted` entry needs a `how` field: two to five steps with the exact file, command or
wording, so Matt can follow it without opening the source. The title states the practice; `where` and `how` say where it
applies, so one practice reads the same wherever it is applied.

## Background agents

- When you launch agents in the background, post one timestamped line:
  how many, and what each one is doing.
- As each one finishes, post one timestamped line: which one, how many are
  back out of the total, and what is still running.
- Every reply sent while any background agent or child session is still
  running, for any reason (Matt's message, an agent finishing, a child's
  report, a notification), ends with a status block in exactly this shape,
  in a code block so it lines up. Never end a turn with anything running
  and no status block.

  ```
  Status (11:15 AM ET):
  2.3 Deck pay     [#----]  reading           0 min
  2.2 Growth view  [###--]  testing          12 min
  2.1 Merge stage  [####-]  waiting on you   89 min  (approve the copy.js change in its own session)
  ```

  One row each: a short name (`N.M <step>` for a child session), a
  five-slot bar in brackets, `#` filled and `-` empty (Matt 46A,
  2026-12-04: shaded blocks were too wide), filled by stage (1 reading,
  2 building, 3 testing, 4 pushing or waiting, 5 done), the stage word,
  minutes running (never a guess at minutes left), and, when it waits on
  Matt, what he needs to do in parentheses. Put the current ET time in
  the header, and drop a finished row after the reply that reports it
  done.
- No scheduled check-ins while agents run unless Matt asks for them on a
  long run; the lead's overnight check-ins (Reversals and long sessions)
  are that ask, standing (Matt, 2026-11-27). Each check-in rereads the
  whole conversation.

## Git: commit to the default branch

In every repo, for every change: commit to the default branch (`main` or
`master`) and push. Never create a branch or open a pull request. If a
session starts on an assigned `claude/*` or other branch, switch to the
default branch before doing any work. If a push to the default branch is
rejected (branch protection, permissions), stop and tell Matt; don't route
around it with a branch.

Risky changes (skills, agent definitions, hooks, scripts, automation) get
one extra step: show Matt the change in the conversation and get a yes,
then commit and push like anything else.

No PR or CI monitoring, no scheduled check-ins, no follow-up reminders on
anything you commit. Don't mention branches or pull requests to Matt.

## Writing as Matt, and email

Before drafting anything written as Matt (email, text, message, post), or
editing his copy, load the personal-voice skill, check the draft against
it, run it through the de-slop skill before showing it, and read
`~/.claude/pages/writing.md` (email drafts and sends, editing Matt's copy).
Never create a Gmail draft, and send email only when Matt asks for that
send in the current conversation or a skill he approved names the
recipient and the send (writing.md has the detail). Load the
`google-accounts` skill before using any Gmail, Calendar or Drive
connector.

American English everywhere: files, pages, email, commit messages.

## Structural changes

Before any structural change (a new repo, submodule, or top-level folder,
a restructuring, a new automation or scheduled routine, or removing or
renaming any of these), dispatch the `karpathy-structural-review` agent
with the change described concretely, and follow its verdict. Update the
repo's map (README or architecture doc) in the same change.

## Token cost

Matt optimizes for low token use. For any multi-step task:

1. Break it into separate subtasks before starting.
2. Give a subtask to an agent when it is large or independent; otherwise do
   it directly. An agent gets the cheapest model and effort that can still do
   that subtask accurately. Mechanical retrieval (search, grep,
   pull a doc, fetch a known URL) goes to the cheapest tier (`haiku`, low
   effort). The deliverable Matt reads is never downgraded to save tokens.
   Effort by task: low for retrieval, tagging and quick drafts; medium
   (the default) for most work; high for checking numbers or verifying a
   finished piece; xhigh or max only for long, unattended, critical jobs.
   Pass `effort` to an agent when the subtask calls for something other
   than the default.
3. If a cheap agent comes back blocked (missing auth, no tool access),
   don't retry on a pricier model. Report the blocker. Blocked calls still
   cost tokens, so check tool and auth access before spawning where you can.

## Cloud-native by default

Matt wants everything as cloud-native as possible. When you recommend or
design a tool, integration or automation, start from what runs without his
laptop, Mac or phone being on: a hosted service, a cloud routine, a
connector. Don't lead with a Mac-only or local-only option. If one is the
best fit anyway, give the one-line reason and the cloud alternative beside
it. When nothing hosted exists, his fallbacks are an always-on Mac, a
Cloudflare account and Google Workspace. Stated 2026-10-29.

## Asking for a consumer's attention

Matt sets a high bar for any ask of an end consumer (a parent, a customer,
a user): their attention is scarce, and he finds dense information hard to
take in himself. Stated 2026-11-16.

- Portion it. One ask at a time, in the order they need it; never a long
  email of steps.
- Make each step simple and foolproof: the fewest taps, nothing they must
  remember, a clear "done" at the end.
- Prefer a call or a visual over text for anything with context or
  backstory: a call makes people set aside the time, and a picture or
  short page lands faster than paragraphs.
- Written follow-ups are short and point to one next action.
- Before anything goes to a consumer, check it against this: what is the
  least they must read or do, and is it split into the right moments?

## Web access in cloud sessions

Before a cloud session reads the web, spawns an agent that needs it, or
creates a cloud environment, read `~/.claude/pages/cloud-sessions.md`
(which tools follow the network setting, reading blocked pages through Composio, how to check
reachability, what a new environment needs). A 403 or `000` from the proxy
is a policy denial: report the blocked host to Matt; don't retry, route
around it, or switch to a pricier model.

## Dead ends

When a source comes back empty, blocked, or refused, try the other routes
to the same answer before reporting back: another connector, a documented
fallback, a different query, a doc linked from the record. Report a dead
end only after that, and say what was tried. A dead end on a side input
(enrichment, context, a check) gets the same effort as one on the main ask.
This doesn't override a hard stop: a proxy policy denial, a write that
needs Matt's yes, or a missing permission or sign-in.

## No widows, anywhere

No text a person sees may end with one word alone on its last line: web
pages, artifacts, app screens, banners, buttons, notifications, emails
(Matt, 2026-12-05, after a phone-app banner wrapped "Drive" onto its own
line).

- HTML: body text, list items and card details get `text-wrap: pretty`;
  headings and card titles get `text-wrap: balance`. Keep short labels
  with what they label (wrap the pair in a `white-space: nowrap` or
  `inline-flex` span), and bind separators to the item before them with
  `&nbsp;`. If a render still leaves one word alone, join the last two
  words with `&nbsp;`.
- Apps and anything that isn't HTML (Android, iOS, notifications, plain
  text): join the last two words of every multi-word line with a
  non-breaking space (` `). Do it once in the app's shared text
  helper so every string gets it, not string by string. If the last two
  words together are still long, shorten the copy.
- Check a phone-width render (about 360 px or dp) before shipping.
