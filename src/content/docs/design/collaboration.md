---
title: "Concurrent edits and live updates"
description: "Prevent lost writes, publish a safe card view and recover from a missed notification or revoked grant."
---

Two reviewers edit a translation while a reader watches its status. The reviewers need conflict detection. The reader needs a fresh, authorized view of published fields. Keep these responsibilities separate in the [app architecture](../architecture/).

## Choose a write strategy

| Change | Strategy | Boundary |
| --- | --- | --- |
| Count review actions | `await card.pluginData.increment('reviews')` | Local alpha only. Atomic addition on one safe-integer key, starting at zero. Requires read and write access. |
| Replace a draft | Read the record and supply its `revision` as `expectedRevision` | Local alpha checks one key. Zero means create only. Omitting the check can lose edits. |
| Publish a JSON object | `AppNamespace.replace` with `expected_revision` | Server preview replaces the entire object, up to 64 KiB. No automatic field merge. |
| Co-edit rich text | Use the host's existing Yjs collaboration engine for supported editors | A design choice for app integration. Neither SDK exposes a general collaborative document session. |

### Reproduce a race

Run this in `run(ctx)` with a fresh trusted `@langboard/app` 0.1.0-alpha.2 store, a current card and permission to read and write its [private namespace](../data/).

```ts
const { pluginData } = await ctx.cards.current();
const base = await pluginData.set('draft', 'Hello', { expectedRevision: 0 });
const results = await Promise.allSettled(
  ['Hello!', 'Hello there'].map(text =>
    pluginData.set('draft', text, { expectedRevision: base.revision })
  )
);
return [results.map(result => result.status), await pluginData.read('draft')];
```

Expect one success and one rejection with `Revision conflict`. The stored draft is at revision 2. While access remains valid, keep the losing draft, show the latest value alongside it and let the reviewer reconcile before saving again. Never silently retry with a newer revision. The alpha store does not sync these writes to a server.

## Publish only the reader's view

In the **server preview**, an organization app keeps the translation and reviewer notes in `card`. It constructs a new `panel-card` object such as `{"status":"Reviewed"}`. The host reads only this publication for signed-in web or desktop users. A missing publication must fail closed. Never fall back to `card` or the app-to-app `shared-card` scope.

Follow the [publication example](../../guide/connect/) with Python SDK `0.2.45rc18` and a compatible host. Keep app credentials on the server. The shipped [panel SDK 0.2.7](../../guide/session/) has no request to read or write these records.

- **Publisher** needs a valid organization connection, selected resource, board role and current grants for `panels.render`, `resources.read`, `cards.read`, `data.read` and `data.write`.
- **Reader** needs a current human session, card visibility and an eligible panel. The server checks app and binding revisions and revalidates the publisher's authority against the publication. A user API key cannot substitute for the session.
- **After a grant or audience change**, review the fields and republish explicitly. Restoring consent alone cannot reactivate an old publication. The preview uses the card update time as its visibility revision, so unrelated card edits can also require republication.

## Refresh over Phoenix

The preview uses the host's authenticated Phoenix subscription. After commit the server queues an invalidation. Phoenix checks card access and delivers a frame like this to eligible subscribers.

```json
{"topic":"board_card","topic_id":"c1234567890","event":"board:card:plugin-data:changed","data":{}}
```

There is no value or revision in the event. In the host, bind `watchCardData` from `@langboard/app/host` to the board and card. Supply `subscribe`, `authorize`, `read`, `update`, `clear` and `failed`. The adapter opens no socket itself.

1. On initial subscription and matching changes, check access, read `{ card_uid, revision, data }` through the authenticated host and check access again before display. Overlapping notifications trigger a follow-up read. Only a newer revision updates the active view.
2. On disconnect, stop the watch and clear the display. Restore only subscriptions the server acknowledges. Bind a fresh watch after a lost grant. For an active binding call its reconnect callback after successful resubscription. Reload the snapshot even if no event arrived. Never replay a write.
3. On `subscription:revoked`, denied access, a read error or disposal, unsubscribe and clear. Discard stale responses and any persistent cache. After a new grant create a new binding.

## Test revocation during a read

Delay the second read, revoke the card subscription and then release the response. The display must stay clear and the old listener must receive no further updates. In the [local subscription lab](../../guide/lab/), grant access, change the greeting, disconnect and reconnect. With access expired the read count stays unchanged. Grant again to reload the same revision. The lab simulates transport and permissions. Verify actual Phoenix delivery and panel authorization separately on a compatible installation.
