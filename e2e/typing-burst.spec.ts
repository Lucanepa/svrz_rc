import { test, expect } from '@playwright/test';
import { stubSignedInApp, openFeedbackForm } from './support/app';

// A coach typing fast on an iPad (01.12.2026): Safari hands over keystrokes
// before React's normal-priority work gets a turn, so anything a keystroke
// leaves queued piles up, and 50 in a row is React's "Maximum update depth
// exceeded" (#185). Here the keystrokes commit one after another (microtasks)
// with no task in between — the same starvation, deterministically.
test('a burst of keystrokes leaves no update queued behind it', async ({ page }) => {
  await stubSignedInApp(page);
  await page.goto('/');
  await openFeedbackForm(page);
  const surface = page.locator('.rich-surface').first();
  await surface.click();
  await page.keyboard.type('x');
  await page.waitForTimeout(500);
  const errors = await surface.evaluate(async () => {
    const out: string[] = [];
    const onError = (e: ErrorEvent) => out.push(e.message);
    window.addEventListener('error', onError);
    for (let i = 0; i < 80; i++) {
      document.execCommand('insertText', false, 'a');
      for (let k = 0; k < 20; k++) await Promise.resolve();
    }
    window.removeEventListener('error', onError);
    return out;
  });
  expect(errors).toEqual([]);
  await expect(surface).toContainText('x' + 'a'.repeat(80));
});
