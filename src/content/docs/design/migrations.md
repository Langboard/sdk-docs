---
title: "Lazy migration and rollback"
description: "Read old records without rewriting them, save against a revision and test whether a downgrade would lose data."
---

A price used to be a number in Korean won. Now each price carries a currency. A customer can still open an untouched order, but a new USD order must never become a number interpreted as KRW. Start with the [architecture overview](../architecture/) for the roles of the app and host.

:::note[Trusted local example]
The code uses `@langboard/app` 0.1.0-alpha.2 from the [local lab](../../guide/lab/). It runs in memory. The shipped [panel SDK 0.2.7](../../guide/start/) has a separate API. Server migrations, automatic background jobs and durable recovery are outside this example.
:::

## Choose the smallest safe change

Use one versioned `DataSchema` per data contract. The owning app supplies the validator and any conversions for its private data, shared namespace or collection. A reader from another app can use `sharedPluginData.forApp(ownerAppId)` with permission, but cannot migrate the owner's records. See [data ownership](../data/).

| Change | What to implement |
| --- | --- |
| Add an optional field | Let `validate` accept an absent field. No conversion is needed. |
| Add a compatible default | Set `defaults: { enabled: true }`. Missing top-level object fields are filled before validation even on current records. Existing `false` stays false. An explicit `null` still needs to pass validation. |
| Rename a field | Map it explicitly, for example `upgrade: v => ({ name: v.old, old: undefined })`. Resolve collisions if both names exist. |
| Change units, split fields or restructure a value | Write a pure synchronous `upgrade(value, fromVersion)` for each supported input. Reject ambiguous inputs. Supply `downgrade(value, toVersion)` when a reverse conversion is needed. |

Object patches merge at the top level. Omitted fields survive and explicit `undefined` removes a key. A nested object is replaced as a whole. Copy any nested fields you need to keep. `upgrade` runs once from the stored version to the requested version. Handle intermediate steps yourself.

## Read an old order and save one edit

Save both JavaScript blocks in order as `orders.mjs` in a project with the packaged alpha installed. Run `node orders.mjs` with Node.js 22.13 or later. The example allows access only to one key in a disposable collection. Assign KRW only because the v1 contract guaranteed that currency.

```js
import { editRecord, preflightRollback, projectRecord } from '@langboard/app';
import { createDataContext, createMemoryStore } from '@langboard/app/host';

const v1 = { version: 1, validate: v => Number.isFinite(v?.price) };
const v2 = {
  version: 2,
  upgrade(v, fromVersion) {
    if (fromVersion !== 1 || !v1.validate(v)) throw Error('Unknown price');
    return { price: { amount: v.price, currency: 'KRW' } };
  },
  validate: v => Number.isFinite(v?.price?.amount)
    && ['KRW', 'USD'].includes(v.price.currency),
  downgrade(v, toVersion) {
    if (toVersion !== 1 || v.price.currency !== 'KRW') throw Error('Unsafe price');
    return { price: v.price.amount };
  },
};

const data = createDataContext(createMemoryStore(), {
  orgId: 'demo', appId: 'shop', userId: 'buyer', deviceId: 'lab',
  authorize: (action, d) => ['read', 'write'].includes(action)
    && d.kind === 'collection' && d.name === 'orders' && d.key === 'A',
});
const orders = data.collections('orders');
const first = await orders.set('A', { price: 1200, note: 'gift' },
  { schema: v1, expectedRevision: 0 });

const view = await orders.read('A', v2);
const stored = await orders.read('A');
console.log(view.version, stored.version, stored.revision); // 2 1 1
const saved = await editRecord(orders, 'A', v2, v => ({
  price: { ...v.price, amount: 1500 },
}));
console.log(saved.version, saved.revision, saved.value.note); // 2 2 gift
```

- **Read.** `version` describes the shape. `revision` identifies a particular write. A schema-aware read behaves like `projectRecord(first, v2)`. It returns a detached, validated view at the original revision. A plain read still returns the stored v1 record.
- **Edit.** `editRecord` reads again, applies the patch and calls `set` with the schema and the revision it just read. A missing record fails. Use `expectedRevision: 0` for creation. A current record skips `upgrade` but still passes through defaults and validation.
- **Resolve conflicts.** For a form opened earlier, use `orders.set('A', editedValue, { schema: v2, expectedRevision: view.revision })` with the full edited value. After the save above, revision 1 is stale. Expect `Revision conflict` and the stored revision to stay at 2. Reload, compare changes and reapply the user's intent only after resolving conflicts.

## Rehearse a mixed-version rollback

Use separate sample snapshots to represent untouched, edited and foreign-currency orders. The last one exists only in this test.

```js
const usd = projectRecord({
  ...saved, value: { ...saved.value, price: { amount: 10, currency: 'USD' } },
}, v2);
console.log(preflightRollback([first, saved], v2, v1));
// { ok: true, blocked: [] }
console.log(preflightRollback([first, saved, usd], v2, v1));
// { ok: false, blocked: [2] }
```

`preflightRollback(records, current, previous)` validates previous-version rows directly. For current rows it projects the value, applies any downgrade, validates against the previous schema and upgrades again. The result must equal the projected current value. Even a converter that silently dropped USD would fail that comparison. Unknown versions, invalid values and failed conversions appear in `blocked` as zero-based input indices.

**A pass leaves every record unchanged.** The alpha store rejects writing a lower schema version over a newer one. Before a [runtime rollback](../releases/), pause writers and check all current records for each schema. If the old runtime cannot read the stored versions, keep the current runtime and repair forward or reconcile a separately converted copy. Verify the latest edits and access controls before resuming. Never overwrite newer writes with a backup.

Keep the previous schema, runtime and tested restore procedure together. The local store retains only the last 32 revisions per key until the store is discarded. Plan durable recovery separately. For a host-managed batch, checkpoint progress, skip already migrated rows and use the same revision checks on every write.
