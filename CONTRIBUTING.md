# Contributing

The code is licensed under MIT. If contributions are enabled in the repository, keep changes focused on the pure scheduler contract. Describe which invariant or decision changes and add a synthetic regression test. Run `npm test` and `npm run demo` before proposing a change. Use fictional task identifiers and explicit UTC timestamps only; never attach personal calendars, user records or account credentials.

The core must remain dependency-free, deterministic and without external side effects. Discuss provider integrations, persistence, or major contract changes before implementing them.
