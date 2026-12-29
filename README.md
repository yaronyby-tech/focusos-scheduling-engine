# FocusOS Scheduler Core

**A deterministic planning engine that converts priorities and time constraints into reviewable schedule proposals.**

A task scheduler should not merely generate plausible calendar blocks. It should distinguish urgency from importance, respect actual availability and deadlines, explain what did not fit, and return a plan that a person can review before anything changes.

This independently created, AI-assisted JavaScript reference implementation (not the source of a production application) demonstrates that trusted scheduling logic can remain independent of an AI model, calendar provider, database or application framework.

## Quick start

Requires Node.js 22+ with npm. No runtime or development dependencies, no credentials, and no network calls by the scheduler.

```bash
npm ci --offline --ignore-scripts --no-audit --no-fund
npm test
npm run demo
```

Or run the example and tests directly with `node demo.mjs` and `node --test`.

### Example output

The included fictional scenario proposes three task blocks, while identifying an expired deadline. It does not create calendar entries.

| Task | Proposed slot (UTC) | Quadrant |
|---|---|---|
| urgent-review | 09:00–09:45 | Urgent and important |
| deep-work | 13:00–14:30 | Important, not urgent |
| quick-reply | 10:40–11:00 | Urgent, not important |
| missed-deadline | Unplaced: DEADLINE_PASSED | — |

The result includes `requiresReview: true`; this is an explicit proposal, not an authorized commit. See [the runnable fixture](demo.mjs).

## Architecture

```mermaid
flowchart LR
    A[Task constraints] --> N[Normalize and validate]
    B[Availability and busy intervals] --> N
    N --> P[Deterministic priority-first planner]
    P --> R[Proposals and unplaced reasons]
    R --> H[Human review]
    H -. future integration .-> V[Revalidate snapshot and authorization]
    V -. future integration .-> C[Idempotent provider commit]
```

Only validation, planning and the returned proposal are implemented. Human review and the dashed commit steps describe the intended integration boundary; there is no deployed service or calendar adapter here.

## Design decisions

- **Separate judgment from constraints.** Priority policy determines which task is attempted first. Explicit duration, deadlines, windows, and busy intervals determine whether it fits.
- **Review before action.** The pure function returns a plan, never mutates the caller's objects or applies writes.
- **Bounded and explainable.** Up to 100 tasks, 100 available intervals, 500 busy intervals and 14 days. Invalid inputs fail rather than being silently rewritten.
- **No hidden context.** Times are explicit UTC ISO timestamps at minute precision. Providers normalize local workdays and time zones before calling the planner.
- **Avoid double allocation.** Intervals are half-open, and every proposed task reserves its slot and specified buffer against later proposals.

## Contract

`proposeSchedule(input)` accepts an explicit `asOf`, `horizonEnd`, `bufferMinutes`, `tasks`, `availability`, and `busy`. Tasks have a unique ID, independent urgency and importance categories, duration in whole minutes (15–480), and optional deadline. The engine rejects unexpected fields. Availability and busy intervals are explicit ordered start/end pairs. See [planner.mjs](planner.mjs) and [the tests](test/planner.test.mjs).

Returns `{kind, asOf, horizonEnd, proposals, unplaced, requiresReview}`. Each proposal has a task ID, start, end and priority quadrant. Unplaced tasks carry a structured reason.

The policy greedily attempts urgent+important, important-not-urgent, urgent-not-important, then neither; within each quadrant it orders urgency, importance, deadline and stable ID. It is reproducible and transparent, not a mathematical optimality guarantee.

## Verification

17 tests cover deterministic behavior, duration and input validation, priority ordering, deadlines, window boundaries, existing conflicts, new conflicts, buffer spacing, isolated requests and bounded input. A fixed-seed generated scenario test covers 100 fictional cases with 20 tasks each. Local validation is not hosted CI evidence; the included read-only CI workflow is prepared for Node 22 and 24.

## Deliberate limits

This is an educational domain core, not a finished task-management application. It does not support recurrence, calendar adapters, local timezone/DST conversion, multi-user storage, authorization, global optimization, concurrent commits or reminder dispatch. The caller must provide complete accurate availability. A later integration would revalidate a versioned plan and explicitly authorized action before writing to a provider.

## License and status

Source is offered under the [MIT License](LICENSE). The npm package is marked private and is not intended for registry publication. This is an independent illustrative core, not a release of the original application or a claim of exclusive human authorship.
