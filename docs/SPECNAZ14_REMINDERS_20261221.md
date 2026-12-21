# Specnaz signature reminders — 0.6.37 candidate

Owner confirmed threshold 14 and administrator-only recipients. The canonical source is base column U. A qualifying identity must be unique by raw Telegram ID, currently in chat and have at least 14 points. Telegram getChatMember verifies current membership and the member tag/custom title; a confirmed existing "Спецназ" tag prevents an alert. Existing high scores are eligible for the first sweep, without duplicate messages.

The recurring unified snapshot trigger runs a bounded 12-candidate sweep before snapshot capture, no changes to the webhook transaction, counter, membership rules, authorization Worker or tracking. Durable script-property delivery markers are saved before messaging to avoid duplicate messages after ambiguous errors; definite HTTP 429 is retryable. A refreshed admin list and fresh per-recipient role check prevent sending to ordinary participants or bots. Telegram may refuse DMs if an admin has not started the bot; the private reminder remains available. No automatic granting of tags. No sheet schema change.

The strictly private admin snapshot includes specnazReminders in the content hash. The existing authenticated admin screen shows a prominent list and refresh action, and removes a reminder only after the verified tag is observed (or eligibility ceases). No additional client-startup request, public projection, or new Worker deployment.

Verification: mock tests cover threshold, duplicate identity, prior tags, idempotency, role demotion, rate-limit and ambiguous deliveries; full app and browser suites required. A live first sweep is permitted only after the release gate.

## 22.12.2026 — administrator exemption

Chat administrators and the owner are recipients, never targets of a signature reminder, regardless of score. Reconcile every eligible current administrator via Telegram's refreshed administrator list before the bounded scan, clearing stale pending states; fresh getChatMember also checks roles. Use raw ID, not names. Former administrators are checked promptly if still eligible. Preserve durable delivery markers. Server-only; no UI, Worker, sheet schema or access changes.
