import { defineApp } from '@langboard/app';

export default defineApp({
  id: 'hello',
  sdk: { min: 1, target: 1 },
  requires: { 'data.read': 1, 'data.write': 1 },
  async run(ctx) {
    const card = await ctx.cards.current();
    const previous = await card.pluginData.read('greeting');
    const greeting = await ctx.invoke('text.greet', { name: card.title || 'World' });
    if (typeof greeting !== 'string') throw new Error('Invalid greeting');
    return card.pluginData.set('greeting', greeting, {
      expectedRevision: previous?.revision ?? 0,
    });
  },
});
