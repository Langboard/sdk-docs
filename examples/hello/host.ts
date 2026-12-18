import { activateApp, createDataContext, createMemoryStore } from '@langboard/app/host';
import type { inferCapabilities } from '@langboard/app/infer';
import app from './unified';

export function createLab(inferred: ReturnType<typeof inferCapabilities>) {
  const store = createMemoryStore();
  const identity = { orgId: 'demo', userId: 'visitor', deviceId: 'tab', appId: app.id };
  const inspector = createDataContext(store, { ...identity, authorize: action => action === 'read' });
  return {
    read(id: string) {
      return inspector.object('card', id).pluginData.read('greeting');
    },
    async run(card: {id: string; title: string}, enabled: boolean, writable: boolean, level: number) {
      const instance = activateApp(app, {
        store, identity, inferred, level,
        capabilities: { 'cards.read': 1, 'text.greet': 1, 'data.read': 1, 'data.write': 1 },
        currentCard: () => card,
        authorize(action, detail) {
          if (action === 'write' || action === 'read') {
            return 'kind' in detail && detail.kind === 'object' && detail.type === 'card'
              && detail.id === card.id && (action === 'read' || writable);
          }
          return action === 'cards.read' || action === 'caller' || action === 'provider';
        },
        providers: [{
          id: 'greeter', operation: 'text.greet', version: 1, enabled,
          handle(input) {
            if (!input || typeof input !== 'object' || !('name' in input)
              || typeof input.name !== 'string') throw new Error('Expected name');
            return 'Hello, ' + input.name + '!';
          },
        }],
      });
      try { return await instance.run(); }
      finally { instance.dispose(); }
    },
  };
}
