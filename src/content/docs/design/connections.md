---
title: Connect an API without an app server
description: Choose between host capabilities and a separate integration, and see where credentials and responses belong.
---

Consider a panel that shows deployment status on a card. The organization already runs a deployment system. The goal is to install a panel, register a connection in the host and read approved status without running another app server or a collector on a user's computer.

:::caution[Availability]
The five requests in [panel SDK 0.2.7](../../guide/session/) do not include outbound API access. The host-managed read below is a **design target**. There is no agreed operation name, so this page gives no executable call for it. Use only operations explicitly supported by your host.
:::

## Choose the connection

| Information needed | Path |
| --- | --- |
| A value on the current card | Public SDK card reads and [app data](../data/) |
| An already published signal or selected resource | Existing panel requests `signals.list` or `resources.list` |
| An operation offered by another installed app | [App calls](../interop/) on a supporting host |
| A fresh observation from an upstream system | Requires an approved outbound read. When unavailable, show that state or display data published by a separately approved service. |
| Custom long-running processing or an inbound event receiver | Add an app service and [organization execution grant](../automation/) only as needed. |

**Check the direction.** A credential used by an app to call Langboard authenticates that app. Calling a provider from Langboard requires a separate destination and grant. Opening a picker, saving a connection and completing an upstream read are three distinct outcomes.

## Target flow for a deployment observation

1. An administrator registers the provider address and credentials in the host. The secret stays in the host vault. The panel receives no token, authorization header or secret reference.
2. The organization and board select readable resources and operations. The app submits a selected resource ID and a bounded filter. There is no open proxy for arbitrary URLs or headers.
3. The host checks the current user, installation, board consent, connection and resource revisions. Allow only approved destinations, paths, methods and request shapes. Discovery may use a read-only POST with a filter while history uses GET. A read grant cannot trigger deployment or restart.
4. Bound the response size and time. Recheck permissions and revisions after the network call. Discard a late result if the user closed the panel or changed the selection. The app interprets status and timestamps from the allowed response.
5. Remove displayed and cached results on revocation. Show a safe error and correlation ID on failure. Any future write operation must reconcile an uncertain outcome before retrying.

## Failure behavior

- **Missing capability** — Disable the action and identify the requirement. Never ask the user to paste a provider token or start a hidden collector.
- **Denied or changed selection** — Clear old results. Ask for a new selection or administrator approval.
- **Isolated installation** — An approved internal provider may implement the same contract. Never fall back to the public internet automatically.
- **Successful empty result** — Show the query scope and timestamp. Distinguish this from a denied read.

In the [architecture](../architecture/), the SDK owns typed inputs and results, feature negotiation, cancellation and disposal. The app owns provider-specific paths and business interpretation. Advertise new server capabilities only after their public contract and denial behavior are implemented.
