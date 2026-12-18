import { createLifetime } from '@langboard/app/host';
import { bindGreeting } from './live';

type State = 'ready' | 'watching' | 'offline' | 'denied' | 'closed';

// Local host for the lab. Only the subscription and the data source are simulated.
export function createWatchLab(output: HTMLOutputElement, greetings: string[],
  render: (state: State, reads: number, revision?: number) => void) {
  const app = createLifetime();
  const card = 'sampleCard1';
  let panel: ReturnType<typeof app.openPanel> | undefined;
  let granted = false, revision = 1, reads = 0;
  let changed: (() => void) | undefined;
  let reconnect: (() => void) | undefined;

  function grant() {
    panel?.dispose();
    panel = app.openPanel();
    granted = true;
    bindGreeting(panel, {
      board: 'sampleBoard', card,
      authorize: () => granted,
      subscribe(id, receive, refresh) {
        changed = () => receive({
          topic: 'board_card', topic_id: id, event: 'board:card:plugin-data:changed',
        });
        reconnect = refresh;
        return () => {
          changed = reconnect = undefined;
          if (!granted) render('denied', reads);
        };
      },
      async read(_, id, signal) {
        signal.throwIfAborted();
        const greeting = greetings[(revision - 1) % greetings.length];
        render('watching', ++reads, revision);
        return { card_uid: id, revision, data: { greeting } };
      },
    }, output);
  }

  render('ready', reads);
  return {
    grant,
    change() {
      if (!changed || !granted) return;
      revision++;
      changed();
    },
    disconnect() {
      // The host hides stale content immediately. Access expires during this outage.
      output.value = '';
      granted = false;
      render('offline', reads);
    },
    reconnect() { reconnect?.(); },
    close() {
      panel?.dispose();
      panel = undefined;
      granted = false;
      render('closed', reads);
    },
  };
}
