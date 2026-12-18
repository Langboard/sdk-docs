import { watchCardData, externalLinkProvider } from '@langboard/app/host';
import type { LifetimeScope } from '@langboard/app/host';

type CardBinding = Parameters<typeof watchCardData>[1];

export function bindGreeting(panel: LifetimeScope, source: Omit<CardBinding, 'update' | 'clear' | 'failed'>,
  output: HTMLOutputElement) {
  return watchCardData(panel, {
    ...source,
    update({ data }) {
      output.value = typeof data.greeting === 'string' ? data.greeting : '';
    },
    clear() { output.value = ''; },
    failed() { output.value = 'Reconnect to refresh'; },
  });
}

export function desktopLinks(openExternalUrl: (url: string) => Promise<void>) {
  return externalLinkProvider(openExternalUrl, ['https://langboard.github.io']);
}
