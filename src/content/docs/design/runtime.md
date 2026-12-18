---
title: "Runtime, permissions and lifecycle"
description: "Give an app and its panels separate lifetimes, isolate drafts and handle optional desktop access."
---

A reviewer opens a panel, edits a filter and closes it. The filter can survive a reopen. The hidden panel should receive no events, and signing out should erase the filter. Give the host, the app and each view explicit cleanup duties.

The [architecture overview](../architecture/) separates the shipped `@langboard/app-panel` **0.2.7** protocol from `@langboard/app` **0.1.0-alpha.2**, a trusted, in-process adapter bundled with these guides. Use the [panel example](../../guide/start/) for isolated UI. Never run untrusted code through the alpha adapter.

## Manage an installation across its lifetime

These are design requirements for the host. The local exercise below covers instances and views only.

| Event | Host responsibility |
| --- | --- |
| Install and first use | Pin the package source and version in an organization-owned installation. Check [compatibility](../releases/) and requested permissions. Activate on first use in an allowed board. |
| Upgrade | Request consent for additional permissions and test [migration and recovery](../migrations/). Let existing work finish or cancel it. Start a new session on the new version without mixing code versions in a session. |
| Disable or revoke | Block new calls and scheduled runs in the affected scope. Close views and subscriptions. Recheck authorization before an in-flight job writes. Preserve persistent data while disabled. |
| Uninstall | Revoke credentials, disconnect integrations and mark references offered to other apps as unavailable. Isolate or purge this app’s data under the organization’s retention policy. Decide separately whether to transfer or delete app-owned cards. Preserve ordinary board content and other apps’ data. |
| Reinstall | An identical app ID alone cannot restore consent or retained data. Verify the source and organization and request approval for restoration and permissions. |

## Decide who owns each resource

The design borrows a distinction from Adobe XD. A plugin can stay loaded across many panel visits. Keep work on show and update brief, save drafts incrementally and let the host tear down a view even if its last callback never runs. Langboard uses its own hooks.

| Lifetime | Acquire | Release |
| --- | --- | --- |
| App instance (alpha) | The host calls `activateApp(app, host)` and calls `instance.run()` for a command. Bind app-wide listeners with `instance.listen()`. The command receives `ctx.signal`. | `instance.dispose()` aborts the app, disposes its open panels and clears its dedicated cache. Register synchronous cleanup with `instance.onDispose()`. |
| One view (alpha) | `instance.openPanel(identity)` creates a child scope. Use `panel.listen()`, `panel.signal` for fetches and `panel.onDispose()` for timers and subscriptions. | `panel.dispose()` aborts only this scope. Ignore late results. Both scopes abort first, then run cleanup in reverse registration order. |
| Isolated frame (0.2.7) | Call `createPanelHost` once when the visible frame loads. The child uses `connectPanel({ expectedHostOrigin, onShow, onDispose })`. | `session.close()` asks the host to close. `session.dispose()` releases the client. The host independently calls the disposer returned by `createPanelHost` and aborts its own work. |

## Try a close, a board switch and a logout

In the guides checkout with dependencies installed, run this as a JavaScript module from the project root with `node --input-type=module` on standard input. `createLifetime` isolates the same lifetime logic used by `activateApp`. The host has already checked access in this example.

```js
import assert from 'node:assert/strict';
import { createLifetime } from '@langboard/app/host';
import { PanelStateCache } from '@langboard/app-panel';

const cache = new PanelStateCache();
const app = createLifetime(cache);
const identity = {
  account: 'reviewer', project_uid: 'releases', app_key: 'review', app_version: '1'
};
const events = new EventTarget();
let visits = 0;
const panel = app.openPanel(identity);
panel.listen(events, 'refresh', () => visits++);
panel.saveState({ filter: 'open' });
events.dispatchEvent(new Event('refresh'));
panel.dispose();
events.dispatchEvent(new Event('refresh'));
assert.equal(visits, 1);
assert.equal(app.signal.aborted, false);

const other = app.openPanel({ ...identity, project_uid: 'support' });
assert.equal(other.state, null);
other.dispose();
const restored = app.openPanel(identity);
assert.equal(restored.state.filter, 'open');
app.dispose();
assert.equal(restored.signal.aborted, true);
const next = createLifetime(cache);
assert.equal(next.openPanel(identity).state, null);
next.dispose();
```

The alpha key is exactly `JSON.stringify([account, project_uid, app_key, app_version])`. All four values must be nonblank strings. Supply a dedicated cache per app instance. Calling `openPanel()` without an identity disables restore and makes `saveState()` throw. The key omits the card ID. Clear card-specific fields when changing cards, even on the same board.

## Invalidate a session

- **Hide or close.** Dispose the view, unsubscribe and clear timers. For 0.2.7, save small JSON drafts as edits happen (16 KiB maximum). The last queued snapshot may be dropped. Keep credentials, business records and job queues out of drafts.
- **Reopen or switch boards.** Check current consent and card access before displaying data. Revalidate the panel URL and pinned revisions. Create a fresh session on a change. A cached draft grants no access.
- **Revoke, sign out or switch accounts.** Tear down affected instances and discard stale responses. Delete all affected app keys in a shared 0.2.7 host cache on revocation. Clear the entire session cache on account change or logout. Clear any separate host stores of sensitive display data too. Bind subscriptions again only after a fresh grant. See [Phoenix subscriptions](../collaboration/).

Try removing `resources.read` while keeping `panels.render`. The [panel session](../../guide/session/) may still open, but the host must deny `resources.list` and the view must clear old results. Removing `panels.render` should remove the frame itself.

## Offer a desktop action safely

In the alpha, declare `optional: { 'native.openExternal': 1 }` in `defineApp`. A web host can omit it and show a copyable link. A desktop host can register this as the sole provider and advertise version 1.

```js
import { externalLinkProvider } from '@langboard/app/host';

export function desktopLinks(openExternalUrl) {
  return externalLinkProvider(openExternalUrl, ['https://langboard.github.io']);
}
```

For a user click, check `ctx.supports('native.openExternal')` before calling `await ctx.invoke('native.openExternal', 'https://langboard.github.io/sdk-docs/')`. This check only reports availability. The host must verify the gesture and consent. The router checks `caller` and `provider` permissions before dispatch and before returning a result. The adapter rejects other origins, non-HTTPS URLs, credentials, query strings and fragments. The native callback must enforce its own policy. Never expose raw native commands. A denial must not trigger a second launch.

Keep credentials in [host-managed connections](../connections/). For work that must survive closing the entire client, use the [server automation design](../automation/).
