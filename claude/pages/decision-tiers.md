# Decision tiers: logging, shadow and ratchet checks, questions

Part of Matt's user-level rules, moved out of `~/.claude/CLAUDE.md`
("Decision tiers") so it loads only when needed (Matt, 2026-12-15).
Installed to `~/.claude/pages/decision-tiers.md` by `install.js`; edit the
copy in `mjshuster1/personal` (`claude/pages/`). Read it before logging a
call, writing a decision entry, calling `matt-proxy`, or sending Matt
questions. The tiers themselves, the citation gate and the question format
stay in `~/.claude/CLAUDE.md`.

## Tier classes

The tier-1 classes were backtested in tutoring-apps (2026-11-16). Call the
`matt-proxy` agent only for a conflict with an earlier decision, or a call
the tiers don't plainly cover. Tier 2: keep working on what doesn't depend
on the answer; don't ship what does. Each repo's section names its own
tier-2 and tier-3 examples, hard lines, gates and where calls are logged.

- **When the lead and matt-proxy differ**, the call goes to Matt as tier
  2, whatever its class: they miss the same calls when they agree, so a
  split is the sign that a call needs him (decision backtest, 2026-12-13).

## Checking a question before it goes to Matt

The options are fair to each other, the choice he'd likely want isn't
missing, and it reads in plain words. When he answers with a reason, log
the reason beside his letter. Quote any earlier Matt call with its date,
check its `Holds while:` and the casebook for anything later, and never
state a fact about his setup from memory (Matt 4A, 2026-12-13). A question
about a screen, sound or flow comes with a mock-up or a sample link, one
plain sentence per option, no internal names (Matt 5A, 2026-12-13).

## Log

Each tier-1 or matt-proxy call is one line under `### Calls` in the plan
file (in the end-of-session reply when there is none):
`- 10:42 AM ET, T1 tests and tooling: <the call>. Cites: "<quote>" (<file>, <section>).`
The end-of-session report lists them in one block, then the tier-2
questions.

## Shadow check (Matt, 2026-11-16)

Each tier-2 answer is one more line under `### Calls`:
`Shadow: <class>, recommended <X>, Matt <Y>, match` (or `miss`), and
`blanket` when one "Proceed" or "all A" answered several questions. The
plan file keeps a running count per class. After 10 matches in a row
answered one by one, with no miss, the lead proposes moving that class to
tier 1; Matt confirms, and the class is added to the repo's section. A miss
resets the class; blanket answers are logged but don't count. A successor
lead carries the counts over.

## Ratchet check

A rule's wording may be amended once (to say what it already meant, or to
cover a case it didn't foresee). A second amend since Matt last confirmed
it goes to him as tier 2.

## New decision entries

Use the repo's log format if it has one (for example a `Revisit if`
line); otherwise add `Why:` (in Matt's words when he gave one) and
`Holds while:`. No backfill; never guess an older entry's reason.
