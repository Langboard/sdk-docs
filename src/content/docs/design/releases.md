---
title: "Compatibility and offline delivery"
description: "Check an app against a host, prepare an offline developer kit and rehearse a signed runtime switch."
---

An order panel should be able to read a card in the cloud and on a disconnected installation even if only one desktop host supports screen capture. Decide which actions to offer from the contracts the host advertises. A deployment label alone tells you little about them. See the [architecture overview](../architecture/).

| Scope | What you can rely on |
| --- | --- |
| Shipped [panel SDK 0.2.7](../../guide/start/) | Existing panels keep their panel API and packaging. A runtime switch does not convert them to unified apps. |
| [Local lab](../../guide/lab/) · `@langboard/app` 0.1.0-alpha.2 | The packaged alpha checks manifests and runs trusted code in process with a local host. It is not published to npm. |
| Shared runtime design | A host that loads a separately installed runtime could update it independently of the server and app bundles. The host must isolate app sessions and untrusted code. |
| Operator preview | The commands below require separate release tooling and explicit host integration. They leave existing installers, running processes and app data alone. |

## Evaluate an existing app

The app declares the lowest usable level in `sdk.min` and the behavior it targets in `sdk.target`. The target must be at least the minimum. The alpha checks the minimum against the host's `level`. It does not emulate a target release. Each `requires` or `optional` entry specifies a minimum capability version. The runtime's **host bridge protocol** must match the host exactly, independently of all these numbers.

Save this example as `compat.mjs` in a project with the alpha installed and run `node compat.mjs`. The levels and capture operation are illustrative.

```js
import { checkCompatibility, compileManifest, defineApp } from '@langboard/app';

const app = defineApp({
  id: 'orders',
  sdk: { min: 10, target: 12 },
  requires: { 'cards.read': 2 },
  optional: { 'screen.capture': 1 },
  async run(ctx) {
    const card = await ctx.cards.current();
    return { title: card.title, showCapture: ctx.supports('screen.capture') };
  },
});
const manifest = compileManifest(app);
console.log(checkCompatibility(manifest, {
  level: 10, capabilities: { 'cards.read': 2 },
}));
// { ok: true, missing: [], unavailable: ['screen.capture'] }
```

| Change the host input | Expected result |
| --- | --- |
| Level 9, read v2 | `missing` includes `sdk`. Keep the working installation. |
| Level 10, read v1 | `missing` includes `cards.read`. Activation fails. |
| Level 10, read v2, no capture | Activation can proceed. Hide capture and offer a file picker if available. |

Run this check against every installed app before promotion. Verify actual providers, server operations, permissions and native support independently. A declared capability can still be denied at invocation. A runtime alone cannot add a server endpoint, grant native access or replace code bundled inside an app.

## Prepare a disconnected developer kit

1. On a connected staging machine, pin the package archives, lockfiles, examples, host harness, test fixtures, documentation and compatibility matrix together. Include the runtime bundle, previous known-good release, restore instructions, operator tools, platform-specific toolchains and all transitive dependencies in a local cache or mirror. Include TypeScript for build-time inference.
2. For this documentation site use Node.js 24 and npm. Run `npm ci` and `npm run verify`. Serve **all** of `dist/` at `/sdk-docs/` on an internal static server, including assets and the search index. Include sources and a populated npm cache if developers need to rebuild.
3. Record versions, digests and approval for the kit. Transfer through the approved channel and verify against independently trusted metadata. On a clean machine with internet access blocked, test `npm ci --offline` with the prepared cache, then `npm run verify`. Test search in both languages, the panel greeting and the lab's two cards. Deny writes and confirm the old value and revision remain. Disable the provider and confirm the call fails.

## Sign a runtime candidate

Use the preview tools on POSIX with Python 3.11+, the supplied release dependencies, Node.js 22.13+ and npm. Run commands from the tools directory. Keep `$ROOT` private to the operator on a single local filesystem outside npm workspaces. **The import check executes signed JavaScript.** Review and trust the build before signing or installing it.

Use the flat `npm pack` archive of `@langboard/app` with no runtime dependencies as `$PACKED_TGZ`. Set `$SIGNING_KEY` to an Ed25519 PEM private key file kept outside the checkout and `$BUNDLE` to a new output directory. The example assumes bridge 2. In `readable.json`, list validated readable versions by fully qualified schema ID, for example `{"example.orders":[1,2]}`.

```sh
python sdk_runtime.py sign --artifact "$PACKED_TGZ" --key "$SIGNING_KEY" \
  --bridge 2 --readable readable.json --bundle "$BUNDLE"
```

The signature covers the SHA-256 digest of `manifest.json`, binding the package name, version, archive digest, bridge and readable schemas. Transfer only `manifest.json`, `manifest.sig` and `runtime.tgz` as the runtime bundle. Provision `$TRUSTED_HEX` independently as the trusted raw public key in hex. Never accept a trust key from the bundle.

## Activate and verify offline

Before **every** activation or rollback, pause writers and export a fresh `records.json` from the authoritative store. Use the same map format, listing every version actually present, including mixed versions. Use `{}` only for a verified empty store. The operator must check completeness and validate individual values. The tool cannot detect omissions. Set `$HOST_BRIDGE` to the actual host protocol level.

```sh
python sdk_runtime.py activate --bundle "$BUNDLE" --root "$ROOT" \
  --public-key "$TRUSTED_HEX" --bridge "$HOST_BRIDGE" --records records.json
```

Each switch verifies the signature, archive digest, package identity, exact bridge and schema coverage. It installs in a fresh directory with npm offline, a fresh cache and lifecycle scripts disabled. After checking the app and host exports, it atomically replaces `$ROOT/state.json`. Failed checks leave the active pointer unchanged.

For each new session, the host must read `active` once and load `$ROOT/<active>/node_modules/@langboard/app`. Existing sessions keep their files. Retain older directories until unused. With internet access blocked, check required server operations, a denied action and panel reopening on the actual host. Record the active version and results before allowing writes. Keep writers paused if acceptance fails.

## Roll back one step

After a second activation, run the [schema recovery check](../migrations/), refresh the inventory with writes paused and use the same trust anchor and current bridge.

```sh
python sdk_runtime.py rollback --root "$ROOT" --public-key "$TRUSTED_HEX" \
  --bridge "$HOST_BRIDGE" --records records.json
```

Rollback verifies and reinstalls the retained signed archive. Success consumes the previous pointer. Repeat the host checks before resuming writes. If newer data is incompatible, preserve it and repair forward or reconcile an isolated copy.

## Rehearse with disposable fixtures

Set `$APP_SOURCE` to the local SDK package source directory and run this from the preview tools directory.

```sh
SDK_APP_SOURCE="$APP_SOURCE" python -B -m unittest -v test_sdk_runtime
```

Check that `test_real_sdk` ran. It packs the source and tests denial and reactivation in memory. Without `SDK_APP_SOURCE` the suite uses fixtures and skips that case. A passing rehearsal still requires separate verification on the deployment host.
