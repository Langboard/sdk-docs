---
title: "Calls between apps"
description: "Select a provider, authorize both parties and test what happens when a call fails."
---

Use [shared data](../data/) to read a published language code. To generate a greeting, call a public operation. The provider can change its implementation while keeping its input and output contract stable.

:::note[Runtime boundary]
The [architecture](../architecture/) describes installed apps. The examples use trusted, in-process providers in `@langboard/app` 0.1.0-alpha.2. The alpha has no remote app discovery or sandbox. The shipped [panel SDK 0.2.7](../../guide/session/) has a fixed request list and cannot dispatch arbitrary `ctx.invoke` calls.
:::

## Reference or call?

For an order on board B, use a [live reference](../data/) to the current price on board A and pin the issued form and policy to their published revisions. Require an authorized review of changes before adopting newer revisions. Call a provider for an operation such as formatting the order. Pinning the provider selects who runs the code. It does not freeze the data or bypass source-board permissions.

## Select a provider

A provider can advertise `provides: { 'text.greet': 1 }` in its definition. The host must separately register a handler in `providers` with `id`, `operation`, `version` and `handle`. Specify the input and output shapes in the public contract. For this example the input has a string `name` and the result is a string.

The [lab](../../guide/lab/) registers `greeter`. In the calling app, declare `requires: { 'text.greet': 1 }` or use build-time inference for this literal call. Try this example in `run(ctx)`.

```ts
const greeting = await ctx.invoke('text.greet', { name: 'River' }, {
  provider: 'greeter', version: 1,
});
if (typeof greeting !== 'string') throw new Error('Invalid greeting');
return greeting;
```

Expect `Hello, River!`. Omit `provider` to let the host choose. The alpha filters for enabled routes matching the operation and minimum version, then uses the configured default or the first compatible registration. A pin restricts the search to one provider ID. A missing, disabled or too-old pinned provider fails with `No compatible provider`, even if another provider could answer. An unavailable capability can fail earlier, during activation.

## Verify each hop

1. Bind the root app and user in the host. In the authorization callback, `caller: null` identifies this root call. If `greeter` invokes a formatter, the formatter's call has `caller: 'greeter'`. Ignore identity claims in the input.
2. Require explicit approval for both `caller` and `provider` before dispatch and again before returning the result. Check the operation, version, target and data the user may disclose. Send only the permitted fields. Keep credentials and private records with their owner.
3. Validate the input in the handler and the output in the caller. The router copies plain JSON and rejects unsupported values. It cannot determine whether a string is safe to disclose.
4. Pass cancellation through nested calls and observe the handler's `signal`. For a side effect with an uncertain outcome, read the provider's receipt before deciding whether to retry. Cancellation cannot undo a completed write.

## Check failure behavior

| Experiment | Expected result in the local alpha |
| --- | --- |
| Turn off the provider in the lab and run again | The greeting call fails before the card write. The previous revision stays intact. |
| Withdraw either grant while the handler is waiting | The router rejects the result with `Invocation denied`. |
| Have the formatter invoke the same active greeting route | `Provider cycle` stops the loop. A ninth nested route fails with `Provider call depth exceeded` even without a cycle. |

Use the host's [card subscription](../collaboration/) for updates across sessions. A local provider call does not deliver events to other clients.
