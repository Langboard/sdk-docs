---
title: "Calls between apps"
description: "Choose a provider by capability or pin an integration explicitly."
---

:::note[Platform design]
This describes intended behavior. Example interfaces may change. For runnable code, start with the [panel example](../../guide/start/).
:::

A receipt app can request an image from an installed capture provider. In a closed network the organization can supply its own implementation.

```ts
// Let the host select a compatible provider.
const image = await ctx.invoke("image.capture");

// Require a specific installed provider.
await ctx.invoke("image.capture", null, { provider: "tweezer" });
```

## Resolve a call

1. The provider declares a public command and its input and output contracts in `app.ts`.
2. The host checks availability, contract version, organization defaults and user choice. If a pinned provider is missing, report it.
3. Check both parties' grants. Transfer only authorized input. Keep credentials and private namespaces with their owners.
4. Validate the result before using it. Bound call depth and reject cycles. Cancel when the requesting context ends.

Local calls can stay inside the host. Use the existing socket for authorized cross-session notifications and the worker for durable tasks. If a call times out after a possible write, query the result before retrying.

Disable the provider in the [lab](../../guide/lab/) to see the failure path.
