---
title: "Connect to a board"
description: "Move from the local example to an installed panel."
---

## Before installation

1. Check the [host compatibility guide](https://github.com/Langboard/langboard/blob/dc8cc1d5e70cc451cc93d481ba2491fed0b59762/docs/app-release-compatibility.md) for the target installation and supported operations.
2. Serve the bundled files from an approved HTTPS origin reachable by users. In a closed network, package assets locally and use an internal origin.
3. Have the instance administrator register the versioned definition and panel URL. Ask a board administrator to grant `panels.render` on one test board. The greeting needs no card writes.
4. For resource reads, declare and grant `resources.read` and configure the connection and resource selection. The demo checkbox never grants real access.

## Acceptance checks

| Action | Expected observation |
| --- | --- |
| Save and reopen within a session | The host can restore the same user's draft. |
| Switch accounts or boards | Previous drafts are absent. |
| Remove the read grant | New reads fail and old results disappear. |
| Revoke rendering | The host removes the frame and closes its channel. |

Follow the [registration and consent contract](https://github.com/Langboard/langboard/blob/dc8cc1d5e70cc451cc93d481ba2491fed0b59762/docs/external-app-sdk.md#registration-updates-and-board-consent). Reload the binding after a revision conflict. Changing a trusted origin can require new consent.

## Publish a read-only greeting on a card

:::caution[Development preview]
This example requires Python SDK `0.2.45rc18` and a host with `panel-card` support. The basic panel works without it. Try the [local subscription lab](../lab/) if you are unsure what your host supports.
:::

When your organization app runs on a server, build a new object containing only fields for authorized card readers. This panel cannot read private `card` data or the `shared-card` namespace for other apps. Use your existing organization app transport on the server. Keep app credentials out of both clients.

```python
from langboard_sdk import AppNamespace

async def publish(transport, board_uid, resource_uid, card_uid):
    panel = AppNamespace(transport, board_uid, resource_uid, "panel-card", card_uid=card_uid)
    return await panel.replace(expected_revision=0, data={"greeting": "Hello!"})
```

1. Grant the app `panels.render`, `resources.read`, `cards.read`, `data.read` and `data.write` on the board. Select a resource. Only the publishing app needs write permission.
2. Run the function once. Revision zero creates a publication. For an existing publication, use `await panel.read()`, reconcile any conflict and pass the current revision. A write replaces the entire JSON object, up to 64 KiB.
3. On the web, append `?panelApp=hello` to the card URL and choose **Open app data**. On desktop, enter the app key in the card panel. Replace `hello` with your installed key.
4. Change the greeting and publish again. The panel checks current access when it receives the notification and reads the new value. If board consent is revoked and restored, the app must publish the value again explicitly.

Panel readers must sign in through the web or desktop client. A user API key cannot read the panel. If card visibility changes, review the fields for the new audience before publishing again. The host currently uses the card update timestamp as its visibility revision, so other card edits may also require republication.
