import {test, expect} from '@playwright/test';

for (const ko of [false, true]) {
  const lang = ko ? 'ko/' : '';
  test(lang + 'Hello World, denied and allowed reads, restore, reset', async ({ page }) => {
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    if (ko) await page.setViewportSize({width: 375, height: 820});
    await page.goto('./' + lang);
    await expect(page.locator('h1')).toHaveCount(1);
    const panel = page.frameLocator('iframe');
    await expect(panel.locator('output')).toHaveText('Hello, World!');
    await panel.locator('input').fill('Ada');
    await panel.locator('button').first().click();
    await expect(page.locator('.lab [role=status]')).toHaveText(ko?'이 탭에 저장됨':'Saved in this tab');
    await panel.locator('[data-close]').click();
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.locator('.reopen').click();
    await expect(page.locator('.lab [role=status]')).toHaveText(ko?'복원됨':'Restored');
    await expect(panel.locator('output')).toHaveText('Hello, Ada!');
    await panel.locator('button').nth(1).click();
    await expect(panel.locator('small')).toHaveText(ko?'읽기 불가':'Read unavailable');
    await page.locator('.lab input').check();
    await panel.locator('button').nth(1).click();
    await expect(panel.locator('small')).toContainText('2');
    if (!ko) {
      const theme = page.locator('starlight-theme-select select').first();
      await theme.selectOption('dark');
      await expect(panel.locator('html')).toHaveClass(/dark/);
      await theme.selectOption('light');
      await expect(panel.locator('html')).not.toHaveClass(/dark/);
      await expect(panel.locator('output')).toHaveText('Hello, Ada!');
    }
    await page.locator('.clear').click();
    await expect(panel.locator('output')).toHaveText('Hello, World!');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('.pitch a').click();
    await expect(panel.locator('output')).toHaveText('Hello, World!');
    await expect(page.locator('pre').first()).toContainText('npm ci');
    expect(errors).toEqual([]);
  });
  test(lang + 'SDK isolation, denial and missing provider', async ({page}) => {
    await page.goto('./'+lang+'guide/lab/');
    const el = page.locator('.sdk-lab');
    await expect(page.locator('main')).toContainText('0.1.0-alpha.2');
    await expect(page.locator('pre').last()).toContainText('watchCardData');
    const run = () => el.locator('button').click();
    await run();
    await expect(el.locator('code')).toContainText('Hello, World!');
    await expect(el.locator('code')).toContainText('"revision":1');
    await run();
    await expect(el.locator('code')).toContainText('"revision":2');
    await el.locator('summary').click();
    await expect(el.locator('pre')).toContainText('cards.read');
    await expect(el.locator('pre')).toContainText('text.greet');
    await el.locator('select').selectOption('B');
    await expect(el.locator('code')).toContainText('{}');
    await run();
    await expect(el.locator('code')).toContainText('Hello, Ada!');
    await el.locator('select').selectOption('A');
    await el.locator('input[type=text]').fill('Lin');
    await el.locator('input').last().uncheck();
    await run();
    await expect(el.locator('output')).toHaveText(ko?'쓰기 거부':'Write denied');
    await expect(el.locator('code')).toContainText('Hello, World!');
    await el.locator('input').nth(1).uncheck();
    await run();
    await expect(el.locator('output')).toHaveText(ko?'제공 앱 없음':'Provider unavailable');
  });

  test(lang + 'watchCardData clears on disconnect, checks access and rebinds', async ({page}) => {
    if (ko) await page.setViewportSize({width: 375, height: 820});
    await page.goto('./' + lang + 'guide/lab/');
    const lab = page.locator('.watch-lab');
    const click = name => lab.getByRole('button', {name, exact: true}).click();
    const view = async (greeting, reads, revision) => {
      await expect(lab.locator('output')).toHaveText(greeting);
      await expect(lab.locator('[data-reads]')).toHaveText(String(reads));
      await expect(lab.locator('[data-revision]')).toHaveText(String(revision));
    };
    const requests = [];
    page.on('request', request => {
      if (['fetch', 'xhr'].includes(request.resourceType())) requests.push(request.url());
    });
    page.on('websocket', socket => requests.push(socket.url()));
    await view('', 0, '—');
    await click(ko ? '읽기 허용' : 'Grant access');
    await view(ko ? '안녕하세요, 지우님!' : 'Hello, Ada!', 1, 1);
    await click(ko ? '인사말 변경' : 'Change greeting');
    const latest = ko ? '안녕하세요, 하늘님!' : 'Hello, Lin!';
    await view(latest, 2, 2);
    await click(ko ? '연결 끊기' : 'Disconnect');
    await view('', 2, '—');
    await click(ko ? '다시 연결' : 'Reconnect');
    await expect(lab.locator('[role=status]')).toContainText(ko ? '읽기가 거부' : 'Read denied');
    await view('', 2, '—');
    await click(ko ? '읽기 다시 허용' : 'Grant again');
    await view(latest, 3, 2);
    await click(ko ? '패널 닫기' : 'Close panel');
    await view('', 3, '—');
    await expect(lab.locator('[data-close]')).toBeDisabled();
    await expect(lab.locator('[data-disconnect]')).toBeDisabled();
    expect(await lab.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(requests).toEqual([]);
  });
}
