---
title: "Runtime, permissions and lifecycle"
description: "Choose an execution identity and release resources when the UI closes."
---

:::note[Platform design]
This describes intended behavior. Example interfaces may change. For runnable code, start with the [panel example](../../guide/start/).
:::

## Who runs the command?

The organization owns the installation. An interactive command runs with the intersection of the user's current access, the app's declared needs and the board grant. An unattended task uses an explicit organization grant. Recheck group membership, board policy and object access before each operation. Never switch identities to rescue a denied call.

Web and desktop share the SDK. A desktop feature such as capture requires an available native bridge and a specific grant. Offer a file picker or disable the action when capture is unavailable.

## Two independent lifetimes

| Event | Host responsibility |
| --- | --- |
| Open a panel | Validate access, create an isolated view and restore state for this account, board, app and version. |
| Hide or close | Release memory, cancel requests and unsubscribe. Retain only permitted draft state. |
| Revoke access | Remove the view and cached state. Reject stale events. |
| Uninstall | Stop jobs and detach handlers. Quarantine app data under the retention policy. Preserve unrelated board objects. |

## Run after the window closes

Use the existing scheduler to enqueue an organization task. A worker claims it with a stable key such as installation, job and scheduled time. Reuse that key on retries and at external destinations. After an uncertain response, reconcile before repeating a side effect. Phoenix distributes authorized updates over the existing socket. A reconnect should refresh views without replaying writes.
