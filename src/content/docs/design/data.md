---
title: "Where data belongs"
description: "Choose an object, a plugin namespace or a lightweight collection."
---

:::note[Platform design]
This describes intended behavior. Example interfaces may change. For runnable code, start with the [panel example](../../guide/start/).
:::

## Start with the object

A board owns the card. A translation app owns its translation on that card. Removing the translation app should leave the card and other apps' records intact.

| Data | Location | Example |
| --- | --- | --- |
| Native content | Existing fields and `metadata` | Card title |
| Same app, same object | `object.pluginData` | Translation draft |
| Published to authorized readers | `object.sharedPluginData` | Source locale written by the owning app |
| Personal across devices | `user.pluginData` | Preferred language |
| Device only | `ctx.local` | Last panel width |
| App-specific records with no native equivalent | Lightweight collection | Glossary entries |

Use the same namespaces on cards, boards and other supported objects. Keep references to existing objects instead of duplicating their contents. Changing the object owner never transfers another app's namespace.

## Concurrent changes

Use an atomic operation for a counter. For a replacement, include the revision read earlier. If a second writer wins, fetch the latest value and resolve the conflict. For rich collaborative editing, reuse the existing collaboration engine.

The socket carries scoped change notifications. Recheck access and reload after a revision gap. Drop cached data and subscriptions on revocation. [Try the two-card simulator](../../guide/lab/).

## Live or pinned?

Reference current business data live. Pin a form or a policy to a published revision. Offer a diff and let an authorized user opt in to a newer revision. Keep issued values in the business record. A reference never grants access to another board or to private plugin data.
