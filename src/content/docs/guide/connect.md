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
