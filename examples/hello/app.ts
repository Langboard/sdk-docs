import { connectPanel } from '@langboard/app-panel';

export function start(expectedHostOrigin: string, form: HTMLFormElement) {
  const field = form.querySelector('input')!;
  const greeting = form.querySelector('output')!;
  const load = form.querySelector<HTMLButtonElement>('button[type=button]')!;
  const result = form.querySelector('small')!;

  return connectPanel({
    expectedHostOrigin,
    onShow(session) {
      const { state, signal, context } = session;
      const ko = context.language === 'ko';
      const name = state?.name;
      field.value = typeof name === 'string' ? name : 'World';
      const greet = () => { greeting.textContent = `Hello, ${field.value.trim() || 'World'}!`; };
      greet();
      form.querySelector('[data-close]')?.addEventListener('click', () => session.close(), { signal });
      form.addEventListener('submit', event => {
        event.preventDefault();
        greet();
        session.saveState({ name: field.value });
      }, { signal });

      load.addEventListener('click', async () => {
        load.disabled = true;
        result.textContent = '';
        try {
          const page = await session.request('resources.list', { cursor: null });
          if (!signal.aborted && page && typeof page === 'object' &&
              'items' in page && Array.isArray(page.items)) {
            result.textContent = ko ? `리소스 ${page.items.length}개` : `${page.items.length} resources`;
          }
        } catch {
          if (!signal.aborted) result.textContent = ko ? '읽기 불가' : 'Read unavailable';
        } finally {
          if (!signal.aborted) load.disabled = false;
        }
      }, { signal });
    },
  });
}
