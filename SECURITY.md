# Security

The scheduler is a local calculation library, not an authenticated calendar service. It does not fetch data or perform scheduling writes.

If private vulnerability reporting is enabled in the hosting repository, use that route. Otherwise contact the repository maintainer through an established private channel; do not post sensitive data, credentials or confidential examples in public issues. No response-time commitment is established.

Keep task metadata minimal and synthetic in examples and tests. A production integration must independently authenticate callers, isolate users and verify data freshness. It must validate an exact reviewed proposal before committing, enforce concurrency/idempotency and preserve user authorization. This repository does not implement those controls.
