---
title: "Where data belongs"
description: "Choose a data owner, a reader and a lifetime for each field. Compare live and pinned references."
---

A translation app adds a draft to a support card. The title stays on the card, the draft stays with the translation app, and a search app gets only the published language code. Decide who can change each value before choosing storage.

## Start with the object

The [architecture](../architecture/) aims to give major objects the same namespace rules. Consider boards, columns, cards, comments, checklists and items, labels, attachments, wiki pages, users and groups. Keep native relationships, workflow state and access controls on the original objects.

| What do you need? | Where it belongs | Who can use it? |
| --- | --- | --- |
| Card title or a visible classification | Native field or existing `metadata` | Readers allowed by the native object and field policy |
| Translation draft on one card | `object.pluginData` | Authorized collaborators using the same app |
| Published language code | `object.sharedPluginData` | The owner writes. Approved apps read selected data. |
| Preferred language | `ctx.user.pluginData` | The same user in this app across devices |
| Panel width | `ctx.local` | This user, app and device |
| Glossary with no native equivalent | `ctx.collections('glossary')` | Authorized users of this app, by entry key |

An app-owned card retains the creating app and selected resource for its lifecycle. A connection and resource selection identify what the app can work with. They grant no blanket access to the board. Another authorized app can attach its own draft to the same card without taking over the card or reading the creator's private data. Changing the resource owner must never transfer another app's namespace.

## Check the runtime

- **Shipped panel SDK 0.2.7** supports [session state](../../guide/session/) through `state` and `saveState`. The host decides whether to restore a draft. The panel has no general object storage requests.
- **Trusted local `@langboard/app` 0.1.0-alpha.2** exposes `ctx.cards.current()` for the host's current card. Calling `ctx.object(type, id)` creates namespace handles for arbitrary identifiers. It neither fetches a native object nor verifies its existence. The host must check the actual board, object, user, app and key on each operation.
- **Server preview** supports private `board` and `card`, app-to-app `shared-board` and `shared-card`, keyed `collection` entries, personal `user` preferences and a separate [panel publication](../collaboration/). Check host support before using these scopes. There is no general server namespace for every object type.

The alpha partitions all keys by organization and owning app. Object keys also include the namespace, type and ID. Use unambiguous IDs across boards. Collections in the alpha have no board dimension, while preview collections belong to a board. Preview `user` records require a personal connection and can follow the user across private boards.

In the alpha, all values live only as long as the memory store. Two devices simulated in one store share user preferences but have different local settings. Reloading the [lab](../../guide/lab/) discards both. For installed apps, clear inaccessible caches on revocation and follow the host's [retention policy](../runtime/) on uninstall. Leave unrelated board content intact.

## Share only the language code

In a trusted alpha host, give two apps separate identities and the same store. Allow the translator to write to card A and the indexer to read only its shared `locale` key. Run each block in the corresponding app's `run(ctx)` on a fresh store.

```ts
// translator
const card = ctx.object('card', 'A');
await card.pluginData.set('draft', '안녕하세요', { expectedRevision: 0 });
await card.sharedPluginData.set('locale', 'ko', { expectedRevision: 0 });
```

```ts
// indexer
const card = ctx.object('card', 'A');
const source = card.sharedPluginData.forApp('translator');
return source.get('locale'); // 'ko'
```

`forApp` selects the owner. It grants no access. Check both `appId` and `ownerAppId` in host policy. The indexer's own `pluginData` cannot see the translator's draft. A foreign write or a read after revocation must fail. In the server preview, the publisher lists reader apps with `reader_app_keys`. The server rechecks the reader's access and the publisher's authority on a shared read.

## Follow a price or freeze a form?

**Cross-board design.** An order on board B can follow a current price on board A. Resolve it with current access to the source board, object and namespace. If access is lost, hide the stale price and mark the reference unavailable. Copy only the agreed price into the issued order under its own disclosure rules.

Pin the form and approval policy used at issuance. When a new revision is published, show the changes and let an authorized user adopt it explicitly for future work. Preserve issued values and the original revision. If the pin expires, report it instead of silently applying today's policy.

**Local alpha exercise.** Use a fresh store and an authorized app context.

```ts
const forms = ctx.collections('forms');
const first = await forms.set('order', { fields: ['price'] }, { expectedRevision: 0 });
const live = forms.reference('order');
const pin = forms.reference('order', first.revision);
await forms.set('order', { fields: ['price', 'tax'] }, { expectedRevision: first.revision });
return [await ctx.resolve(live), await ctx.resolve(pin)];
```

Only the first result includes `tax`. Resolution checks access again. Handles work only in their original store, which keeps the last 32 revisions per key. At revision 33, resolving revision 1 fails with `Pinned revision unavailable`. This exercise provides no durable archive or cross-board transport.
