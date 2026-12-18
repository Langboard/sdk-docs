---
title: "Delegation and scheduled work"
description: "Choose an execution identity, follow a scheduled card request through delivery and recover from an uncertain result."
---

Suppose a release manager previews a checklist now and wants a report generated at 09:00 UTC tomorrow. The preview can use the manager's access. The scheduled report needs its own authority and must work with every browser and desktop client closed.

:::caution[What you can run]
The [platform design](../architecture/) puts schedules and workers on the server. The host integration preview covers **one-time, card-scoped admission** with an organization connection. It requires host configuration. Recurring app jobs, board-wide jobs and a public scheduling API are outside this preview. Neither `@langboard/app-panel` 0.2.7 nor the local `@langboard/app` 0.1.0-alpha.2 adapter runs a scheduler.
:::

## Choose the identity before scheduling

In the design, an organization installs an approved app version. Each board enables the operations it needs and selects resources. Reuse existing board roles, groups and card visibility rules. For example, a Release group can preview reports on the Releases board without inheriting access to the Finance board.

| Action | Whose authority applies? | What to check |
| --- | --- | --- |
| Preview now | The current user delegates a specific action. | Intersect current group membership, board role and card access with the app declaration, board consent and resource grants. Recheck on each request. |
| Run after everyone signs out | A dedicated organization app identity with an explicit grant. | Check the organization-owned connection, current board and card authority, execution grant and selected resources independently of the person who scheduled it. |

Installing an app, joining a group or allowing card submissions alone grants no unattended execution. A denied user action must fail under that identity. Never fall back to a privileged app, personal token or another bot. Keep credentials in [host-managed connections](../connections/), outside the panel, schedule and event.

## Follow one occurrence through the preview

1. **Bind the job.** The host configures a dedicated schedule route and matching worker binding for the app, organization connection, board, card, occurrence, `generation` and `authority_version`. The worker obtains credentials separately. A missing or mismatched binding prevents admission.
2. **Claim the due time.** The scheduler records a durable occurrence. Its `occurrence_key` is a SHA-256 digest of a compact JSON array containing schedule ID, association table and ID, bot ID, UTC start time and interval string. Keep this key across attempts. The attempt number and temporary dispatch lease change independently.
3. **Check authority again.** A worker holding the current lease checks the due one-time schedule, card ownership, `execution.run`, resources and the expected authority version. The card must still be in the mapped Ready stage, with dependencies clear, no pending approvals and the expected execution generation.
4. **Accept atomically.** The host marks the occurrence `accepted` and saves one request and one pending outbox event together. The request records `schedule_occurrence_key`. A matching replay under current authority returns the same `request_uid` with `changed: false`. A different occurrence or direct request cannot take over the same card generation.
5. **Track delivery separately.** An enabled delivery worker checks consent and the pinned destination before sending `io.langboard.app.execution.requested.v1`. External delivery needs `events.receive` and an approved destination. Verify the signature and deduplicate by `event_uid` at the receiver. Acknowledgment, a live runtime permit, a start report and the business result each need separate evidence.

The scheduler's lease protects admission. A delivery lease protects one outbox attempt. A runtime permit authorizes work for a limited time. None guarantees exactly-once side effects at an external service.

## Rehearse recovery with a test report

Use a preview host and a test receiver that records event IDs and report receipts. Schedule one app-owned release card in Ready for 09:00 UTC. Close the client before it is due. Record the card's generation and check the following observations from the host and receiver.

| Test | Expected observation and recovery |
| --- | --- |
| Lose the admission response | Look up the occurrence first. An accepted run has one `request_uid`, `state: "requested"`, `started: false` on the request receipt and one outbox `event_uid`. Reuse the receipt. The one-time schedule may already be stopped. |
| Interrupt admission or let the dispatch lease expire | An `uncertain` run requires reconciliation. Check the saved request, event and receiver history before any retry. Do not create a replacement occurrence while the outcome is unknown. |
| Drop the receiver's response after it saves the report | Delivery may retry within a bounded budget with the same event ID. Recheck current permission and destination. Recover the existing report by its business key, such as card plus generation. If the provider cannot confirm the outcome, pause for manual review. |
| Verify completion | Match the request and event to a start report and the stored report receipt. Confirm a single report exists. On reopen, [Phoenix updates](../collaboration/) prompt a fresh authorized read. Reconnecting must never submit the job again. |

## Cancel or revoke

Cancel before admission by stopping the schedule and verifying no request was accepted. If acceptance won the race, inspect the existing request and use authorized runtime controls. Stopping a schedule cannot recall an accepted event. Removing a grant can block future delivery and permit renewal, but cannot undo an external action already sent.

In the [panel session](../../guide/session/), `session.request('runtimes.open', { card_uid })` opens human controls only. A human stop fences the current generation. Verify the runtime actually stopped and reconcile any external result. Resuming requires a newer Ready generation. Closing the [panel](../runtime/) alone never cancels a server job.
