---
title: "One app entry point"
description: "Build for web, desktop and isolated networks from one definition."
---

:::note[Platform design]
This describes intended behavior. Example interfaces may change. For runnable code, start with the [panel example](../../guide/start/).
:::

Start with one `app.ts`. Return a host-rendered result without running a server. Add a panel for editing or an external service when an integration needs a separate backend.

```ts
import { defineApp } from '@langboard/app';

export default defineApp({
  id: 'hello',
  sdk: { min: 1, target: 1 },
  async run(ctx) {
    const card = await ctx.cards.current();
    return { text: "Hello, " + (card.title || "World") + "!" };
  }
});
```

## What the build produces

One declaration feeds the manifest, types, validation, capability requirements and reference documentation. The build infers statically visible calls. Declare dynamic calls and optional features explicitly. Review the permission list before distribution.

Existing definitions and panels keep versioned adapters. Official apps and third-party apps use the same public contracts. Extend the SDK with reusable capabilities. Keep app-specific logic in the app.

## Pick a surface

| Need | Start with |
| --- | --- |
| Show the current title | A command with a host-rendered result |
| Edit a draft | A [managed panel](../runtime/) |
| Import records nightly | An organization job with a scoped grant |
| Reuse another app | A [capability call](../interop/) |

Try the [interactive SDK lab](../../guide/lab/).
