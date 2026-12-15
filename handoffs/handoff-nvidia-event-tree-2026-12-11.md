# Handoff: Nvidia event tree (written Fri Dec 11, 2026; updated Tue Dec 15, 4:57 PM ET)

## Goal

Matt is deciding whether and when to put $10,000 into Nvidia (NVDA). The event
tree page models what happens next, with odds and priced outcomes:
https://claude.ai/artifact/8M7xcS8DJikAz4xtmM4Aht (single file; read it with
read_artifact to edit). Handoff format and rules: ~/.claude/pages/lead-playbook.md.

## State as of Dec 11

- Huang was reinstated as CEO Nov 23 (8-K read by a research agent; stock +31% that day).
- Dec 10 close $125.57; low $124.50 (Nov 20). Premarket Dec 11 $125.98.
- 10-Q filed Dec 9, late: material weakness in controls; export fines over Taiwan
  deliveries to one customer "reasonably possible and could be material".
- Hearings: Dec 1 House interview (138 "do not recall"), Dec 3 Senate Banking,
  Dec 10 House Intelligence. Fed hiked 25 bp Dec 9. Nscale paused a WV build Dec 10.
- FY2028 consensus EPS $16.65 (stockanalysis, Dec 11); FY2029 not available, page uses
  its own ~$20 assumption.

Model (one year): Clean break 22% $174-$213; Slow grind 32% $125-$154; Company
implicated 16% $95-$122; AI spending turns 30% $76-$127. Weighted ~$135, 54% odds
higher. Two years: 22/28/14/36, weighted ~$150, 56%.

## Dec 15 update (supersedes the model below where they differ)

- Close $119.22, new 52-week low. Evercore cut to $151 (neocloud 2028 revenue $64B vs $177B),
  BofA to $180. Reuters: China shipments of four products suspended. Rental model abroad
  reported by Bloomberg/Reuters. NDAA rule failed 197-224 Dec 10; retry before Jan 3.
  Lutnick public hearing Dec 17; Micron reports Dec 17 after the close.
- One year: Clean 19% $171-$209; Grind 32% $119-$147; Implicated 16% $95-$122; AI turns 33%
  $76-$127. Weighted ~$130, 57%. Two years: 19/28/14/39, ~$145, 62%.

## Done

- Three research agents (filing and price, hearings and CEO status, market backdrop).
- Rebuilt the page: added a scorecard of the Nov 20 calls, a new dated sequence,
  four outcomes instead of five (Huang returns happened), all price ranges re-derived.

## Left

1. Matt has not said whether he bought a tranche after Nov 17 (asked Dec 11, no answer).
2. After Dec 17 (Lutnick at Senate Banking, reported; Micron earnings; defense bill
   chip rules): re-check the year-end fork and the "implicated" odds.
3. Late February: Q4 results vs the $130B guide.

## Decisions

- Four outcomes, with the CEO question as a fork; shown to Matt as a draft for review.
- Research agents on Sonnet; the model and the page on the main model.

## What failed

- curl to sec.gov returns 403 (undeclared automated tool); WebFetch read parts of the 10-Q.
- stockanalysis.com shows FY2029 estimates only to paying users.

## Files touched

- The artifact above (index.html only). This handoff file.

## How to check it works

- Open the page URL; at 360px wide the readout shows about $130 and 57% on the
  one-year view, and about $145 and 62% on the two-year view, at a price of $119.22.

## Unverified

- Evercore and BofA cut details, Lutnick hearing format (search summaries).

## Kickstart prompt

```
First, check that ~/.claude/CLAUDE.md contains 'Session names'. If it doesn't, Matt's rules aren't installed in this environment: tell Matt in one line before any other work.

Set this session's title to "Nvidia Event Tree: Post-Hearing Update" with set_session_title. Then read handoffs/handoff-nvidia-event-tree-2026-12-11.md in mjshuster1/personal. I'm deciding when to buy Nvidia. First action: check the news since Dec 11 (Lutnick's Senate hearing, the defense bill chip rules, the share price) against the model, then update the odds and republish the page at https://claude.ai/artifact/8M7xcS8DJikAz4xtmM4Aht.
```
