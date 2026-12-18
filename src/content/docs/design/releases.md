---
title: "Compatibility and offline delivery"
description: "Keep a shared runtime updatable without rebuilding every app."
---

:::note[Platform design]
This describes intended behavior. Example interfaces may change. For runnable code, start with the [panel example](../../guide/start/).
:::

## Evaluate two contracts

A minimum SDK level establishes the baseline. The target level selects expected behavior. Compare each required capability and version with the host and installed providers. Report missing requirements before activation. Hide or replace unsupported optional actions. Check actual permission at invocation even when the capability exists.

| Installation | Example outcome |
| --- | --- |
| Level 9, required level 10 | Explain the minimum level and keep the previous installation. |
| Level 10, required read v2 missing | Block activation and name the missing capability. |
| Read v2 available, optional capture missing | Allow reads and offer file selection. |

These numbers illustrate the rule. They do not identify a released host.

## Promote an offline runtime

1. On a connected staging system, assemble the signed runtime, compatibility catalog, dependencies, examples and version-matched docs. Include the prior working release and recovery instructions.
2. Transfer the bundle through the organization's approved channel. Verify the signature and digests against locally trusted keys. Validate the minimal host bridge and the actual server operations with the network disconnected.
3. Stage alongside the active runtime. Run a sample app, test a denial and reopen a panel. Activate the candidate only after all required checks pass.
4. If checks fail, keep the last working runtime. If the new runtime has written data, run the [schema recovery check](../migrations/) before switching back.

A shared runtime keeps each app's session isolated. A new native permission or server operation still needs host support.

## Take this guide offline today

Build the site on a connected machine with `npm ci` and `npm run verify`. Copy the complete `dist/` directory to a static server under `/sdk-docs/`. Keep the search index and assets together. Test search and the greeting without internet access.
