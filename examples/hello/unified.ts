// Design preview. The documentation supplies an in-memory context.
export async function run(ctx) {
  const card = await ctx.cards.current();
  const name = card.title || 'World';
  const greeting = await ctx.invoke('text.greet', { name });
  await card.pluginData.set('greeting', greeting);
  return greeting;
}
