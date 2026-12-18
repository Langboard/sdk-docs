---
title: "Panel session API"
description: "Handle state, cancellation and host requests with the 0.2.7 panel client."
---

The [Hello World panel](../start/) uses `connectPanel` to accept a private channel from its expected parent window. Context identifies the session. The host checks permission separately.

## Session members

| Member | Use |
| --- | --- |
| `context` | Read `project_uid`, `app_key`, `app_version` and `language`. |
| `state` and `saveState` | Restore and save a small JSON draft. The host decides retention. |
| `design` and `widgets` | Use optional theme and UI resources. Keep an HTML fallback. |
| `signal` | Cancel fetches and listeners on disposal. |
| `close()` and `dispose()` | Request a close or release the session. Clear timers in `onDispose`. |

## Read a page

```js
const page = await session.request('resources.list', { cursor: null });
if (!session.signal.aborted) render(page.items);
```

Pass `next_cursor` on the next explicit load. Stop when it is absent. On denial discard old results. Distinguish a refused request from a successful empty list.

| Request | What success means |
| --- | --- |
| `resources.list` | One page of authorized resources |
| `signals.list` | Signals for the selected provider |
| `interactions.list` | Readable interactions on a card |
| `interactions.open` | A human response form opened |
| `runtimes.open` | The host opened its runtime controls |

Read the interaction again after submission. Opening the form alone records no answer.

## Debug a timeout

Check the parent bridge, exact origin and listener startup order. Register once. Keep the frame isolated with `allow-scripts allow-forms` and `no-referrer`. Keep credentials out of initialization.
