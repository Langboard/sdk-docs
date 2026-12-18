---
title: "Lazy migration and rollback"
description: "Evolve stored app data while preserving concurrent edits."
---

:::note[Platform design]
This describes intended behavior. Example interfaces may change. For runnable code, start with the [panel example](../../guide/start/).
:::

Use one versioned schema for validation, inferred types and migration checks. Apply the same rules to private app data, shared namespaces and collections. Only the owning app can migrate its data.

## From a number to an amount

Optional fields and compatible defaults can be automatic. Renames require a mapping. Changing the meaning of a value requires a pure transform. This example assumes the old contract specified KRW for every record.

```ts
function toV2(old: { price: number }) {
  return { price: { amount: old.price, currency: "KRW" } };
}
```

1. Read the record, schema version and revision together. Project v1 into v2 in memory. Do not persist a read.
2. On edit, validate the transformed value and commit the new version against the original revision. Preserve fields outside the transformation.
3. On a conflict, reload and reapply the user's edit. Skip records already at the target version. A worker may apply the same logic to a batch with checkpoints.

## Rehearse recovery

Before activation, test a mixed set of old and new records. Retain recoverable history within a defined window. Keep the previous runtime, schema and restore instructions together.

If every changed record can be read by the previous version or safely transformed back, pause writers, reconcile newer edits and verify a sample before resuming. If v2 introduced a USD price, a v1 number would lose the currency. Block that downgrade. Preserve new writes and repair forward or restore into an isolated copy for reconciliation. Never silently replace newer work with a backup.
