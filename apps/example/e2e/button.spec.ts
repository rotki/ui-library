import { expect, test } from '@playwright/test';

test.describe('buttons', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should render buttons and handle click events', async ({ page }) => {
    await expect(page.locator('h2[data-id=buttons]')).toContainText('Buttons');

    const content = page.locator('[data-id=content]');
    const primaryButton = content.locator('button[data-color=primary]').first();
    const disabledButton = content.locator('button[disabled]').first();

    // primary buttons should be clickable
    await primaryButton.click();
    await expect(primaryButton).toContainText('1');
    await primaryButton.dblclick();
    await expect(primaryButton).toContainText('3');
    await expect(primaryButton.locator('[data-id="btn-label"]')).toBeVisible();

    // disabled buttons not emit click
    await expect(disabledButton).toBeDisabled();
    await expect(disabledButton).toContainText('0');
  });

  test('a split button joins buttons wrapped in a tooltip and a menu activator', async ({ page }) => {
    for (const variant of ['default', 'outlined']) {
      const group = page.locator(`[data-id=split-button][data-group-variant="${variant}"]`);
      const action = group.getByTestId('split-button-action');
      const more = group.getByTestId('split-button-menu');

      // outer corners round, the joined ones stay square, wherever the button sits in the tree
      await expect(action).not.toHaveCSS('border-top-left-radius', '0px');
      await expect(action).toHaveCSS('border-top-right-radius', '0px');
      await expect(more).toHaveCSS('border-top-left-radius', '0px');
      await expect(more).not.toHaveCSS('border-top-right-radius', '0px');
      await expect(more).toHaveAttribute('data-color', 'primary');
    }

    await page.locator('[data-id=split-button][data-group-variant="default"]').getByTestId('split-button-menu').click();
    // the menu's own buttons are not part of the group
    await expect(page.getByTestId('split-button-option')).toBeVisible();
    await expect(page.getByTestId('split-button-option')).not.toHaveAttribute('data-color');
    await page.keyboard.press('Escape');
  });

  test('the pressed option of an outlined or text group has a 3:1 fill and a 4.5:1 label (WCAG 1.4.11)', async ({ page }) => {
    /**
     * The pressed option's fill against an unpressed one's (transparent, so the page shows through),
     * and its label against that fill. Info has the least margin in dark, and its group is joined:
     * the example spaces out only the first three colors.
     */
    async function contrasts(variant: string): Promise<{ fill: number; label: number }> {
      const group = page.locator(`[data-id=toggle-group][data-group-variant="${variant}"][data-group-color=info]`).first();
      if (await group.locator('button[data-active]').count() === 0)
        await group.locator('button').nth(1).click();
      await expect(group.locator('button[data-active]')).toHaveCount(1);
      await page.mouse.move(0, 0);
      return group.evaluate((element) => {
        type Rgba = [number, number, number, number];
        const parse = (value: string): Rgba => {
          const [r = 0, g = 0, b = 0, a = 1] = (value.match(/[\d.]+/g) ?? []).map(Number);
          return [r, g, b, a];
        };
        const over = ([r, g, b, a]: Rgba, below: Rgba): Rgba => [r * a + below[0] * (1 - a), g * a + below[1] * (1 - a), b * a + below[2] * (1 - a), 1];
        const luminance = (color: Rgba): number => {
          const [r, g, b] = color.map(channel => channel / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ratio = (one: Rgba, two: Rgba): number => {
          const [high, low] = [luminance(one), luminance(two)].sort((x, y) => y - x);
          return (high! + 0.05) / (low! + 0.05);
        };
        let page: Rgba = [255, 255, 255, 1];
        for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
          const background = parse(getComputedStyle(ancestor).backgroundColor);
          if (background[3] > 0) {
            page = background;
            break;
          }
        }
        const pressed = element.querySelector('button[data-active]')!;
        const other = element.querySelector('button:not([data-active])')!;
        const fill = over(parse(getComputedStyle(pressed).backgroundColor), page);
        const unpressed = over(parse(getComputedStyle(other).backgroundColor), page);
        return { fill: ratio(fill, unpressed), label: ratio(over(parse(getComputedStyle(pressed).color), fill), fill) };
      });
    }

    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
    for (const theme of ['light', 'dark'] as const) {
      if (theme === 'dark') {
        await page.locator('header button').nth(1).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      }
      for (const variant of ['outlined', 'text']) {
        const { fill, label } = await contrasts(variant);
        expect(fill, `${variant} fill in ${theme}`).toBeGreaterThanOrEqual(3);
        expect(label, `${variant} label in ${theme}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test('list-variant button label shares the icon line-box (issue #515)', async ({ page }) => {
    const button = page.locator('[data-id=list-button][data-button-size="md"][data-label="Settings"]');
    const label = button.locator('[data-id="btn-label"]');
    const icon = button.locator('svg').first();

    await expect(button).toBeVisible();

    // 16px matches the md icon box; the inherited 20px drifted the label above the icon
    await expect(label).toHaveCSS('line-height', '16px');

    const labelBox = await label.boundingBox();
    const iconBox = await icon.boundingBox();
    expect(labelBox).not.toBeNull();
    expect(iconBox).not.toBeNull();

    // Centers should line up within ~1px now that the line-boxes match.
    const labelCenter = labelBox!.y + labelBox!.height / 2;
    const iconCenter = iconBox!.y + iconBox!.height / 2;
    expect(Math.abs(labelCenter - iconCenter)).toBeLessThanOrEqual(1);
  });

  test('a link button takes the size of the text around it and keeps the line height', async ({ page }) => {
    for (const textSize of ['text-caption', 'text-sm', 'text-body-1', 'text-h6']) {
      const paragraph = page.locator(`[data-id=link-text][data-text-size="${textSize}"]`);
      const link = page.locator(`[data-id=link-button][data-text-size="${textSize}"]`);
      const fontSize = await paragraph.evaluate(el => getComputedStyle(el).fontSize);

      await expect(link).toHaveCSS('font-size', fontSize);
      await expect(link).toHaveCSS('padding', '0px');
      await expect(link).toHaveCSS('display', 'inline-flex');
      await expect(link.locator('svg')).toHaveCSS('width', fontSize);

      // the link sits in the line, so the paragraph stays one line tall
      const lineHeight = await paragraph.evaluate(el => Number.parseFloat(getComputedStyle(el).lineHeight));
      const box = await paragraph.boundingBox();
      expect(box!.height).toBeLessThanOrEqual(lineHeight + 1);
    }

    const link = page.locator('[data-id=link-button][data-text-size="text-sm"]');
    await expect(link).toHaveCSS('text-decoration-line', 'none');
    await link.hover();
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
  });

  test('collapse-below shows only the icon below the breakpoint and keeps the accessible name', async ({ page }) => {
    const refresh = page.locator('[data-id=collapsing][data-label="Refresh"]');
    const settings = page.locator('[data-id=collapsing][data-label="Settings"]');

    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(refresh.locator('[data-id=btn-label]')).toBeVisible();
    await expect(refresh).toHaveCSS('column-gap', '8px');

    await page.setViewportSize({ width: 900, height: 900 });
    await expect(page.getByTestId('collapsing-toolbar').getByRole('button', { name: 'Refresh', exact: true })).toBeVisible();
    await expect(refresh.locator('[data-id=btn-label]')).toHaveCSS('position', 'absolute');
    await expect(refresh).toHaveCSS('column-gap', '0px');

    // the md icon-only box: 8px padding around a 20px glyph, so 36px square like a text button's height
    for (const [button, side, glyph] of [[refresh, 36, '20px'], [settings, 28, '20px']] as const) {
      const box = await button.boundingBox();
      expect(Math.round(box!.width)).toBe(side);
      expect(Math.round(box!.height)).toBe(side);
      await expect(button.locator('svg')).toHaveCSS('width', glyph);
    }
  });
});
