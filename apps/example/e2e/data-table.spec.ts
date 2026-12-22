import { expect, type Locator, test } from '@playwright/test';

async function expectHeaderStuckToTop(scroller: Locator): Promise<void> {
  const head = scroller.locator('table thead[data-id="head-main"]');
  await scroller.evaluate((el) => {
    el.scrollTop = 150;
  });

  await expect(head).toHaveClass(/fixed/);
  await expect.poll(async () => {
    const [headBox, scrollerBox] = await Promise.all([head.boundingBox(), scroller.boundingBox()]);
    return Math.abs((headBox?.y ?? Number.NaN) - (scrollerBox?.y ?? Number.NaN));
  }).toBeLessThanOrEqual(1);
}

test.describe('data tables - basic', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/basic');
  });

  test('warns about an overflow: hidden ancestor of the sticky pagination bar in development only', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'warning' && message.text().includes('cannot stick to the page'))
        warnings.push(message.text());
    });
    await page.reload();
    await expect(page.getByTestId('table-in-hidden-overflow').locator('[data-id=table]')).toBeVisible();
    // the check waits a second for panels to settle
    await page.waitForTimeout(1500);

    if (process.env.DEV) {
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain('<div.overflow-hidden>');
    }
    else {
      expect(warnings).toHaveLength(0);
    }
  });

  test('should render table with column definitions', async ({ page }) => {
    const table = page.locator('[data-id=table-columns-defined] [data-id=table]');
    await expect(table).toBeVisible();

    await expect(
      table.locator('thead th span[data-id="column-text"]').filter({ hasText: 'Street' }).first(),
    ).toBeVisible();

    await expect(
      table.locator('thead th span[data-id="column-text"]').getByText('address.street', { exact: true }),
    ).toHaveCount(0);
  });

  test('should render table without column definitions (auto-generated)', async ({ page }) => {
    const table = page.locator('[data-id=table-auto-columns] [data-id=table]');
    await expect(table).toBeVisible();

    await expect(
      table.locator('thead th span[data-id="column-text"]').filter({ hasText: 'address.street' }).first(),
    ).toBeVisible();
  });

  test('should render outlined table', async ({ page }) => {
    const wrapper = page.locator('[data-id=table-outlined] [data-id=table]');
    await expect(wrapper).toBeVisible();
    await expect(wrapper).toHaveClass(/border/);
  });

  test('should render dense table', async ({ page }) => {
    const td = page.locator('[data-id=table-dense] [data-id=table] tbody td').first(); // dense tightens the cell padding
    await expect(td).toBeVisible();
    await expect(td).toHaveClass(/py-/);
  });

  test('a tfoot total row takes the body cell padding and row height at both densities', async ({ page }) => {
    for (const [section, height] of [['table-outlined', '44px'], ['table-dense', '36px']] as const) {
      const table = page.locator(`[data-id=${section}] [data-id=table]`);
      const bodyCell = table.locator('tbody td').first();
      const footCells = table.getByTestId('table-total').locator('td');

      await expect(footCells.first()).toHaveCSS('height', height);
      await expect(footCells.first()).toHaveCSS('padding-left', await bodyCell.evaluate(el => getComputedStyle(el).paddingLeft));
      await expect(footCells.first()).toHaveCSS('font-size', await bodyCell.evaluate(el => getComputedStyle(el).fontSize));
      // the consumer's own `text-right` still wins over the footer defaults
      await expect(footCells.nth(1)).toHaveCSS('text-align', 'right');
    }
  });

  test('should render striped table', async ({ page }) => {
    const tbody = page.locator('[data-id=table-striped] [data-id=table] tbody');
    await expect(tbody).toBeVisible();
    await expect(tbody).toHaveClass(/data-stripe/);
  });

  test('should keep its full height in a scrolling flex column', async ({ page }) => {
    const section = page.locator('[data-id=table-in-flex-scroller]');
    const scroller = section.locator('[data-id=scroller]');
    const table = section.locator('[data-id=table]');
    await expect(table.locator('tbody tr')).toHaveCount(10);

    // a shrunken table clips its own rows and leaves its parent nothing to scroll
    const { clientHeight, scrollHeight } = await table.evaluate(el => ({
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
    }));
    expect(clientHeight).toBe(scrollHeight);
    expect(await scroller.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);

    const lastRow = table.locator('tbody tr').last();
    await lastRow.scrollIntoViewIfNeeded();
    await expect(lastRow).toBeInViewport({ ratio: 1 });
  });
});

test.describe('data tables - sorting', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/sorting');
  });

  test('should sort by clicking column header', async ({ page }) => {
    const table = page.locator('[data-id=table-single-sort] [data-id=table]');
    await expect(table).toBeVisible();

    const sortButton = table.locator('thead th[data-id="column-sortable"] button').first();
    await expect(sortButton).toBeVisible();

    // Get initial first row name
    const firstCell = table.locator('tbody tr:first-child td:nth-child(2)');
    const initialText = await firstCell.textContent();

    // Click to toggle sort direction (asc -> desc)
    await sortButton.click();

    // Verify the rows are now in different order
    const newText = await firstCell.textContent();
    expect(newText).not.toEqual(initialText);
  });

  test('should toggle sort direction on repeated clicks', async ({ page }) => {
    const table = page.locator('[data-id=table-single-sort] [data-id=table]');
    await expect(table).toBeVisible();

    const sortButton = table.locator('thead th[data-id="column-sortable"] button').first();
    const firstCell = table.locator('tbody tr:first-child td:nth-child(2)');

    // Get initial state (asc)
    const ascText = await firstCell.textContent();

    // Click once -> desc
    await sortButton.click();
    const descText = await firstCell.textContent();
    expect(descText).not.toEqual(ascText);

    // Click again -> none (original order)
    await sortButton.click();

    // Click again -> asc
    await sortButton.click();
    const backToAscText = await firstCell.textContent();
    expect(backToAscText).toEqual(ascText);
  });

  test('should support multi-column sort', async ({ page }) => {
    const table = page.locator('[data-id=table-multi-sort] [data-id=table]');
    await expect(table).toBeVisible();

    const sortButtons = table.locator('thead th[data-id="column-sortable"] button');
    const secondSortButton = sortButtons.nth(1);

    // Click second sortable column to add to sort
    await secondSortButton.click();

    // Get first row data to verify sorting is applied
    const firstCell = table.locator('tbody tr:first-child td:nth-child(2)');
    await expect(firstCell).toBeVisible();
  });
});

test.describe('data tables - pagination', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/pagination');
  });

  test('should navigate pages with buttons', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Get first row ID before navigation
    const firstCellBefore = table.locator('tbody tr:first-child td:first-child');
    const textBefore = await firstCellBefore.textContent();

    // Click next page button using data-id attribute
    await container.locator('[data-id=table-pagination-next]').first().click();

    // First row should be different after page change
    const firstCellAfter = table.locator('tbody tr:first-child td:first-child');
    const textAfter = await firstCellAfter.textContent();

    expect(textBefore).not.toEqual(textAfter);
  });

  test('should not introduce an expand-button column on page change when expanded is not bound', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // No expand button on initial render
    await expect(table.locator('tbody [data-id="expand-button"]')).toHaveCount(0);

    // Trigger pagination
    await container.locator('[data-id=table-pagination-next]').first().click();

    // Paginating used to reset `expanded` to [], which turned on an expand column with no slot behind it
    await expect(table.locator('tbody [data-id="expand-button"]')).toHaveCount(0);
  });

  test('should navigate back with previous button', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    const firstCell = table.locator('tbody tr:first-child td:first-child');
    const initialText = await firstCell.textContent();

    // Go to next page
    await container.locator('[data-id=table-pagination-next]').first().click();

    const page2Text = await firstCell.textContent();
    expect(page2Text).not.toEqual(initialText);

    // Go back to previous page
    await container.locator('[data-id=table-pagination-prev]').first().click();

    const backText = await firstCell.textContent();
    expect(backText).toEqual(initialText);
  });

  test('should change items per page', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Count initial rows
    const initialRows = await table.locator('tbody tr:not([data-id="row-empty"])').count();

    // Open per-page dropdown and select different value
    const perPageSelect = container.locator('[data-id=table-pagination-limit] [data-id=activator]').first();
    await perPageSelect.click();

    // Scoped to the open menu, or the activator buttons of the sibling pagination sections collide
    const option = page.getByTestId('content').getByRole('option', { name: '10', exact: true });
    await option.click();

    // Row count should change
    const newRows = await table.locator('tbody tr:not([data-id="row-empty"])').count();
    expect(newRows).not.toEqual(initialRows);
  });

  test('should disable navigation buttons appropriately', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Use first() to target top pagination area
    const firstBtn = container.locator('[data-id=table-pagination-first]').first();
    const prevBtn = container.locator('[data-id=table-pagination-prev]').first();
    const nextBtn = container.locator('[data-id=table-pagination-next]').first();
    const lastBtn = container.locator('[data-id=table-pagination-last]').first();

    // On first page: first and prev buttons should be disabled
    await expect(firstBtn).toBeDisabled();
    await expect(prevBtn).toBeDisabled();
    // Next and last should be enabled
    await expect(nextBtn).toBeEnabled();
    await expect(lastBtn).toBeEnabled();

    // Navigate to last page
    await lastBtn.click();

    // On last page: next and last buttons should be disabled
    await expect(nextBtn).toBeDisabled();
    await expect(lastBtn).toBeDisabled();
    // First and prev should be enabled
    await expect(firstBtn).toBeEnabled();
    await expect(prevBtn).toBeEnabled();
  });

  test('should update range display when navigating', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Check initial range shows "1–5"
    const rangeDisplay = container.locator('[data-id=table-pagination-ranges] [data-id=activator]').first();
    await expect(rangeDisplay).toContainText('1–5');

    // Navigate to next page
    await container.locator('[data-id=table-pagination-next]').first().click();

    // Range should update to "6–10"
    await expect(rangeDisplay).toContainText('6–10');
  });

  test('should label the page-size select with a custom per-page label', async ({ page }) => {
    const defaultLimit = page.locator('[data-id=table-pagination-basic] [data-id=table-pagination-limit-section]');
    await expect(defaultLimit.locator('label')).toHaveText('Rows per page:');

    const customLimit = page.locator('[data-id=table-pagination-standalone] [data-id=table-pagination-limit-section]');
    await expect(customLimit.locator('label')).toHaveText('Items per page:');
    await expect(customLimit.getByLabel('Items per page:')).toBeVisible();
  });

  test('should render a single pagination bar per table', async ({ page }) => {
    const table = page.locator('[data-id=table-pagination-basic] [data-id=table]');
    await expect(table).toBeVisible();
    await expect(table.locator('[data-id=table-pagination]')).toHaveCount(1);
  });

  test('should hide the pagination bar when hidePagination is set', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-hidden]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    await expect(container.locator('[data-id=table-pagination]')).toHaveCount(0);
    // still one page at a time
    await expect(table.locator('tbody tr')).toHaveCount(5);
  });

  test('should have sticky header when stickyHeader is set', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-sticky]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // The table thead should have sticky class (library uses absolute/fixed positioning for sticky behavior)
    const thead = table.locator('table thead[data-id="head-main"]');
    await expect(thead).toHaveClass(/absolute/);
  });

  test('should stick the header to the top of its scrolling container', async ({ page }) => {
    const scroller = page.locator('[data-id=table-pagination-sticky] [data-id=sticky-scroller]');
    await scroller.scrollIntoViewIfNeeded();
    await expectHeaderStuckToTop(scroller);
  });

  test('should stick the header to the top of its scrolling container in a dialog', async ({ page }) => {
    await page.locator('[data-id=sticky-dialog-activator]').click();
    const scroller = page.locator('[data-id=sticky-dialog-scroller]');
    await expect(scroller).toBeVisible();
    await expectHeaderStuckToTop(scroller);
  });

  test('should skip a wrapper with nothing to scroll when finding the scrolling container', async ({ page }) => {
    const scroller = page.locator('[data-id=table-pagination-sticky-nested] [data-id=sticky-scroller]');
    await scroller.scrollIntoViewIfNeeded();
    await expectHeaderStuckToTop(scroller);
  });

  test('should stick the header to the page when its wrapper has nothing to scroll', async ({ page }) => {
    const table = page.locator('[data-id=table-pagination-sticky-page] [data-id=table]');
    const head = table.locator('table thead[data-id="head-main"]');
    // room below the content, so the page can scroll the table past the app bar however tall the rows are
    await page.addStyleTag({ content: '[data-id=page-content] { padding-bottom: 100vh; }' });
    await table.scrollIntoViewIfNeeded();
    // the example app scrolls inside its body, not the window, so scroll whatever actually scrolls
    await table.evaluate((el) => {
      let scroller = el.parentElement;
      while (scroller && scroller.scrollHeight <= scroller.clientHeight)
        scroller = scroller.parentElement;
      (scroller ?? document.scrollingElement)?.scrollBy(0, el.getBoundingClientRect().top);
    });

    await expect(head).toHaveClass(/fixed/);
    // the example app's sticky offset, which clears its app bar
    await expect.poll(async () => Math.round((await head.boundingBox())?.y ?? Number.NaN)).toBe(72);
  });

  test('should swap dropdown for jump-to-page input when pages exceed rangesThreshold', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-large-total]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Dropdown must not render above the threshold
    await expect(container.locator('[data-id=table-pagination-ranges]')).toHaveCount(0);

    const inputs = container.locator('[data-id=table-pagination-ranges-input] input');
    await expect(inputs).toHaveCount(1);

    const input = inputs.first();
    await expect(input).toHaveValue('1');

    // Typing a page and pressing Enter should commit
    await input.fill('4242');
    await input.press('Enter');
    await expect(input).toHaveValue('4242');
  });

  test('should clamp out-of-range page input to the last page', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-large-total]');
    const input = container.locator('[data-id=table-pagination-ranges-input] input').first();

    // 100_000 / 10 = 10_000 pages
    await input.fill('999999999');
    await input.press('Enter');
    await expect(input).toHaveValue('10000');

    // Negative / zero should clamp to 1
    await input.fill('0');
    await input.press('Enter');
    await expect(input).toHaveValue('1');
  });

  test('should keep the ranges dropdown when rangesThreshold is 0 even for large totals', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-large-total-dropdown]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Input must not render when escape hatch is active
    await expect(container.locator('[data-id=table-pagination-ranges-input]')).toHaveCount(0);

    // Dropdown activator must still be present
    const activator = container.locator('[data-id=table-pagination-ranges] [data-id=activator]').first();
    await expect(activator).toBeVisible();
  });

  test('should produce consistent header widths after resize cycle', async ({ page }) => {
    const container = page.locator('[data-id=table-pagination-sticky]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    const mainCells = table.locator('table thead[data-id="head-main"] > tr > th');

    async function getColumnWidths(): Promise<number[]> {
      return mainCells.evaluateAll(cells =>
        cells.map(cell => cell.getBoundingClientRect().width),
      );
    }

    // Capture widths at initial size
    const originalViewport = page.viewportSize();
    expect(originalViewport).toBeTruthy();
    const initialWidths = await getColumnWidths();

    // Resize to a different width
    await page.setViewportSize({ width: 800, height: originalViewport!.height });
    await page.waitForTimeout(200);

    // Resize back to original
    await page.setViewportSize({ width: originalViewport!.width, height: originalViewport!.height });
    await page.waitForTimeout(200);

    const restoredWidths = await getColumnWidths();

    // Widths should match within 1px tolerance (sub-pixel rounding)
    for (const [i, initialWidth] of initialWidths.entries()) {
      expect(Math.abs(initialWidth - restoredWidths[i]!)).toBeLessThanOrEqual(1);
    }
  });
});

test.describe('data tables - search', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/search');
  });

  test('should filter rows by search input', async ({ page }) => {
    const container = page.locator('[data-id=table-search-basic]');
    const table = container.locator('[data-id=table]');
    const searchInput = container.locator('[data-id=search-input] input');

    await expect(table).toBeVisible();
    await expect(searchInput).toBeVisible();

    // Count initial rows
    const initialRows = await table.locator('tbody tr:not([data-id="row-empty"])').count();

    // Type search query
    await searchInput.fill('Alice');

    // Wait for filtering
    await page.waitForTimeout(100);

    // Row count should be reduced
    const filteredRows = await table.locator('tbody tr:not([data-id="row-empty"])').count();
    expect(filteredRows).toBeLessThan(initialRows);
  });

  test('should clear search and restore rows', async ({ page }) => {
    const container = page.locator('[data-id=table-search-basic]');
    const table = container.locator('[data-id=table]');
    const searchInput = container.locator('[data-id=search-input] input');

    await expect(table).toBeVisible();

    // Count initial rows
    const initialRows = await table.locator('tbody tr:not([data-id="row-empty"])').count();

    // Search to filter
    await searchInput.fill('Alice');
    await page.waitForTimeout(100);

    const filteredRows = await table.locator('tbody tr:not([data-id="row-empty"])').count();
    expect(filteredRows).toBeLessThan(initialRows);

    // Clear search
    await searchInput.fill('');
    await page.waitForTimeout(100);

    // Rows should be restored
    const restoredRows = await table.locator('tbody tr:not([data-id="row-empty"])').count();
    expect(restoredRows).toEqual(initialRows);
  });

  test('should be case insensitive', async ({ page }) => {
    const container = page.locator('[data-id=table-search-basic]');
    const table = container.locator('[data-id=table]');
    const searchInput = container.locator('[data-id=search-input] input');

    await expect(table).toBeVisible();

    // Search with lowercase
    await searchInput.fill('alice');
    await page.waitForTimeout(100);

    const lowerCaseResults = await table.locator('tbody tr:not([data-id="row-empty"])').count();

    // Clear and search with uppercase
    await searchInput.fill('ALICE');
    await page.waitForTimeout(100);

    const upperCaseResults = await table.locator('tbody tr:not([data-id="row-empty"])').count();

    // Should find same results regardless of case
    expect(lowerCaseResults).toEqual(upperCaseResults);
    expect(lowerCaseResults).toBeGreaterThan(0);
  });

  test('should show empty state when no matches', async ({ page }) => {
    const container = page.locator('[data-id=table-search-basic]');
    const table = container.locator('[data-id=table]');
    const searchInput = container.locator('[data-id=search-input] input');

    await expect(table).toBeVisible();

    // Search for non-existent text
    await searchInput.fill('xyznonexistent123');

    // Wait for filtering
    await page.waitForTimeout(100);

    // Should show empty row
    await expect(table.locator('tbody tr[data-id="row-empty"]')).toBeVisible();
  });

  test('should reset pagination when searching', async ({ page }) => {
    const container = page.locator('[data-id=table-search-pagination]');
    const table = container.locator('[data-id=table]');
    const searchInput = container.locator('[data-id=search-input] input');

    await expect(table).toBeVisible();

    // Navigate to page 2
    await container.locator('[data-id=table-pagination-next]').first().click();

    // Verify we're on page 2 by checking the range display
    const rangeDisplay = container.locator('[data-id=table-pagination-ranges] [data-id=activator]').first();
    await expect(rangeDisplay).toContainText('6–10');

    // Now search
    await searchInput.fill('Alice');
    await page.waitForTimeout(100);

    // Page should reset to 1 (range should start from 1)
    await expect(rangeDisplay).toContainText('1–');
  });
});

test.describe('data tables - selection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/selection');
  });

  test('should select individual rows', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Click first row checkbox
    const firstRowCheckbox = table.locator('tbody tr:first-child [data-id=table-toggle-check] input');
    await firstRowCheckbox.check();

    // First row should be selected (using aria-selected)
    const firstRow = table.locator('tbody tr:first-child');
    await expect(firstRow).toHaveAttribute('aria-selected', 'true');
  });

  test('should deselect rows by clicking again', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    const firstRowCheckbox = table.locator('tbody tr:first-child [data-id=table-toggle-check] input');
    const firstRow = table.locator('tbody tr:first-child');

    // Select
    await firstRowCheckbox.check();
    await expect(firstRow).toHaveAttribute('aria-selected', 'true');

    // Deselect
    await firstRowCheckbox.uncheck();
    await expect(firstRow).toHaveAttribute('aria-selected', 'false');
  });

  test('should select all rows with header checkbox', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Click select all checkbox
    const selectAllCheckbox = table.locator('thead [data-id=table-toggle-check-all] input');
    await selectAllCheckbox.check();

    // All rows should be selected (using aria-selected)
    const selectedRows = table.locator('tbody tr[aria-selected="true"]');
    const totalRows = table.locator('tbody tr[aria-selected]');

    const selectedCount = await selectedRows.count();
    const totalCount = await totalRows.count();

    expect(selectedCount).toEqual(totalCount);
  });

  test('should deselect all rows with header checkbox', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    const selectAllCheckbox = table.locator('thead [data-id=table-toggle-check-all] input');

    // Select all
    await selectAllCheckbox.check();
    const selectedAfterCheck = await table.locator('tbody tr[aria-selected="true"]').count();
    expect(selectedAfterCheck).toBeGreaterThan(0);

    // Deselect all
    await selectAllCheckbox.uncheck();
    const selectedAfterUncheck = await table.locator('tbody tr[aria-selected="true"]').count();
    expect(selectedAfterUncheck).toEqual(0);
  });

  test('should persist selection across pages with multi-page select', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-multi-page]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Select first row on page 1
    const firstRowCheckbox = table.locator('tbody tr:first-child [data-id=table-toggle-check] input');
    await firstRowCheckbox.check();

    // Verify first row is selected (using aria-selected)
    const firstRow = table.locator('tbody tr:first-child');
    await expect(firstRow).toHaveAttribute('aria-selected', 'true');

    // Navigate to next page
    await container.locator('[data-id=table-pagination-next]').first().click();

    // Select first row on page 2
    await firstRowCheckbox.check();
    await expect(firstRow).toHaveAttribute('aria-selected', 'true');

    // Navigate back to page 1
    await container.locator('[data-id=table-pagination-prev]').first().click();

    // Selection from page 1 should still be there
    await expect(firstRow).toHaveAttribute('aria-selected', 'true');
  });

  test('should not allow selection of disabled rows', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-disabled]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // First row checkbox should be disabled
    const firstRowCheckbox = table.locator('tbody tr:first-child [data-id=table-toggle-check] input');
    await expect(firstRowCheckbox).toBeDisabled();
  });

  test('should skip disabled rows when selecting all', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-disabled]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Click the select all checkbox (use click instead of check to handle indeterminate state)
    const selectAllCheckbox = table.locator('thead [data-id=table-toggle-check-all]');
    await selectAllCheckbox.click();

    // Count disabled checkboxes
    const disabledCheckboxes = await table.locator('tbody tr [data-id=table-toggle-check] input:disabled').count();
    expect(disabledCheckboxes).toEqual(3); // First 3 rows are disabled

    // Count selected rows (using aria-selected)
    const selectedRows = await table.locator('tbody tr[aria-selected="true"]').count();

    // Total rows with aria-selected attribute
    const totalRows = await table.locator('tbody tr[aria-selected]').count();

    // Selected should be total minus disabled
    expect(selectedRows).toEqual(totalRows - disabledCheckboxes);
  });

  test('should toggle selection with keyboard (Space)', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Focus the first row checkbox
    const firstRowCheckbox = table.locator('tbody tr:first-child [data-id=table-toggle-check] input');
    await firstRowCheckbox.focus();

    // Verify not selected initially
    const firstRow = table.locator('tbody tr:first-child');
    await expect(firstRow).toHaveAttribute('aria-selected', 'false');

    // Press Space to toggle selection
    await page.keyboard.press('Space');
    await expect(firstRow).toHaveAttribute('aria-selected', 'true');

    // Press Space again to deselect
    await page.keyboard.press('Space');
    await expect(firstRow).toHaveAttribute('aria-selected', 'false');
  });

  test('should allow keyboard focus on checkboxes', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Focus the first row checkbox directly and verify it's focusable
    const firstRowCheckbox = table.locator('tbody tr:first-child [data-id=table-toggle-check] input');
    await firstRowCheckbox.focus();
    await expect(firstRowCheckbox).toBeFocused();

    // Verify it can receive keyboard input (Space to toggle)
    await page.keyboard.press('Space');
    const firstRow = table.locator('tbody tr:first-child');
    await expect(firstRow).toHaveAttribute('aria-selected', 'true');
  });

  test('should render custom slot content in action column', async ({ page }) => {
    const container = page.locator('[data-id=table-selection-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Verify the action column has the custom button with icon
    const actionButton = table.locator('tbody tr:first-child td:last-child button');
    await expect(actionButton).toBeVisible();

    // Verify the icon is rendered
    const icon = actionButton.locator('svg, [class*=icon]');
    await expect(icon).toBeVisible();
  });
});

test.describe('data tables - expandable', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/expandable');
  });

  test('should keep a wide nested table from widening its parent', async ({ page }) => {
    const container = page.getByTestId('table-expandable-nested');
    const outerScroller = container.getByTestId('table-scroller').first();
    const nestedScroller = container.getByTestId('nested-table').getByTestId('table-scroller');
    await expect(nestedScroller).toBeVisible();

    const overflow = async (scroller: typeof outerScroller): Promise<number> =>
      scroller.evaluate(element => element.scrollWidth - element.clientWidth);

    // the outer table fits its container while the nested one scrolls inside it
    expect(await overflow(outerScroller)).toBe(0);
    expect(await overflow(nestedScroller)).toBeGreaterThan(0);
  });

  test('should expand multiple rows', async ({ page }) => {
    const container = page.locator('[data-id=table-expandable-multiple]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    const expandButtons = table.locator('tbody tr button[aria-expanded]');
    const button1 = expandButtons.first();
    const button2 = expandButtons.nth(1);

    // Initially no expanded content
    await expect(table.locator('[data-id=expanded-content]')).toHaveCount(0);
    await expect(button1).toHaveAttribute('aria-expanded', 'false');

    // Expand first row
    await button1.click();
    await expect(button1).toHaveAttribute('aria-expanded', 'true');
    await expect(table.locator('[data-id=expanded-content]')).toHaveCount(1);

    // Expand second row - both should be expanded
    await button2.click();
    await expect(button2).toHaveAttribute('aria-expanded', 'true');
    await expect(table.locator('[data-id=expanded-content]')).toHaveCount(2);
  });

  test('should expand only single row with singleExpand', async ({ page }) => {
    const container = page.locator('[data-id=table-expandable-single]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    const expandButtons = table.locator('tbody tr button[aria-expanded]');
    const button1 = expandButtons.first();
    const button2 = expandButtons.nth(1);

    // Expand first row
    await button1.click();
    await expect(button1).toHaveAttribute('aria-expanded', 'true');

    // Expand second row - first should collapse
    await button2.click();
    await expect(button1).toHaveAttribute('aria-expanded', 'false');
    await expect(button2).toHaveAttribute('aria-expanded', 'true');
    await expect(table.locator('[data-id=expanded-content]')).toHaveCount(1);
  });

  test.describe('follow-up row with an expanded panel', () => {
    test('should keep the follow-up row between its row and the open panel', async ({ page }) => {
      const table = page.getByTestId('table-expandable-append').getByTestId('table');
      const rowIds = async (): Promise<(string | null)[]> =>
        table.locator('tbody > tr').evaluateAll(rows => rows.slice(0, 4).map(row => row.getAttribute('data-id')));

      await expect(table.getByTestId('row-note').first()).toBeVisible();
      expect(await rowIds()).toEqual(['row', 'row-append', 'row', 'row-append']);

      const expand = table.locator('tbody tr[data-id=row] button[aria-expanded]').first();
      await expand.click();
      await expect(table.getByTestId('expanded-content')).toBeVisible();
      expect(await rowIds()).toEqual(['row', 'row-append', 'row-expanded', 'row']);

      // closing the panel keeps the follow-up row
      await expand.click();
      await expect(table.getByTestId('expanded-content')).toHaveCount(0);
      expect(await rowIds()).toEqual(['row', 'row-append', 'row', 'row-append']);
    });

    test('should scroll a follow-up row sideways with its row', async ({ page }) => {
      await page.setViewportSize({ width: 700, height: 800 });
      const container = page.getByTestId('table-expandable-append');
      const scroller = container.getByTestId('table-scroller').first();
      const firstCell = container.locator('tbody tr[data-id=row] td').nth(1);
      const note = container.getByTestId('row-note').first();
      await expect(note).toBeVisible();
      expect(await scroller.evaluate(element => element.scrollWidth - element.clientWidth)).toBeGreaterThan(40);

      const left = async (locator: typeof note): Promise<number> => locator.evaluate(element => element.getBoundingClientRect().left);
      const cellBefore = await left(firstCell);
      const noteBefore = await left(note);

      await scroller.evaluate((element) => {
        element.scrollLeft = 40;
      });

      await expect.poll(async () => cellBefore - await left(firstCell)).toBe(40);
      expect(noteBefore - await left(note)).toBe(40);
      await page.setViewportSize({ width: 1280, height: 720 });
    });

    test('should draw no divider between a row and its follow-up row', async ({ page }) => {
      const table = page.getByTestId('table-expandable-append').getByTestId('table');
      const append = table.locator('tbody tr[data-id=row-append]').first();
      const nextRow = table.locator('tbody tr[data-id=row]').nth(1);

      await expect(append).toBeVisible();
      expect(await append.evaluate(row => getComputedStyle(row).borderTopWidth)).toBe('0px');
      // the divider between items stays
      expect(await nextRow.evaluate(row => getComputedStyle(row).borderTopWidth)).toBe('1px');
    });

    test('should highlight a row and its follow-up row together', async ({ page }) => {
      const table = page.getByTestId('table-expandable-append').getByTestId('table');
      const row = table.locator('tbody tr[data-id=row]').first();
      const append = table.locator('tbody tr[data-id=row-append]').first();
      const background = async (locator: typeof row): Promise<string> =>
        locator.evaluate(element => getComputedStyle(element).backgroundColor);

      const resting = await background(row);

      await append.hover();
      await expect.poll(async () => background(row)).not.toBe(resting);
      expect(await background(row)).toBe(await background(append));

      await row.hover();
      await expect.poll(async () => background(append)).not.toBe(resting);
      expect(await background(append)).toBe(await background(row));
    });

    test('should stripe by item, so an open panel shifts no stripe', async ({ page }) => {
      const table = page.getByTestId('table-expandable-append').getByTestId('table');
      const rows = table.locator('tbody tr[data-id=row]');
      const appends = table.locator('tbody tr[data-id=row-append]');
      const background = async (locator: typeof rows): Promise<string> =>
        locator.evaluate(element => getComputedStyle(element).backgroundColor);

      // away from the rows, so no hover shade gets in the way
      await page.mouse.move(0, 0);
      const second = await background(rows.nth(1));
      const third = await background(rows.nth(2));
      expect(second).not.toBe(third);
      expect(await background(appends.nth(1))).toBe(second);

      // the open panel adds a row above them; counting rows would swap their stripes
      await rows.first().locator('button[aria-expanded]').click();
      await expect(table.getByTestId('expanded-content')).toBeVisible();
      await page.mouse.move(0, 0);

      expect(await background(rows.nth(1))).toBe(second);
      expect(await background(rows.nth(2))).toBe(third);
    });
  });
});

test.describe('data tables - grouping', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/grouping');
  });

  test('should render grouped rows', async ({ page }) => {
    const container = page.locator('[data-id=table-grouping-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Should have group header rows
    const groupHeaders = table.locator('tbody tr[data-id="row-group"]');
    await expect(groupHeaders.first()).toBeVisible();
  });

  test('should collapse and expand groups', async ({ page }) => {
    const container = page.locator('[data-id=table-grouping-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    const groupExpandButton = table.locator('tr[data-id="row-group"] button[aria-expanded]').first();
    await expect(groupExpandButton).toBeVisible();

    // Initially expanded
    await expect(groupExpandButton).toHaveAttribute('aria-expanded', 'true');

    // Count initial data rows
    const initialDataRows = await table.locator('tbody tr:not([data-id="row-group"]):not([data-id="row-empty"])').count();

    // Collapse first group
    await groupExpandButton.click();
    await expect(groupExpandButton).toHaveAttribute('aria-expanded', 'false');

    // Should have fewer visible data rows
    const collapsedDataRows = await table.locator('tbody tr:not([data-id="row-group"]):not([data-id="row-empty"]):not([hidden])').count();
    expect(collapsedDataRows).toBeLessThan(initialDataRows);
  });

  test('should emit copy event when clicking copy button in group header', async ({ page }) => {
    const container = page.locator('[data-id=table-grouping-basic]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Initially no copied group message
    await expect(container.locator('[data-id=last-copied-group]')).toHaveCount(0);

    // Click the copy button in the first group header
    const copyButton = table.locator('[data-id=group-copy-button]').first();
    await copyButton.click();

    // Should show the copied group message
    const copiedMessage = container.locator('[data-id=last-copied-group]');
    await expect(copiedMessage).toBeVisible();
    await expect(copiedMessage).toContainText('username:');
  });

  test('should render expand button at end when groupExpandButtonPosition is end', async ({ page }) => {
    const container = page.locator('[data-id=table-grouping-expand-end]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Get the first group header row
    const groupRow = table.locator('tr[data-id="row-group"]').first();
    const groupCell = groupRow.locator('td').first();

    // The expand button should be the last element in the flex container
    const expandButton = groupCell.locator('button[aria-expanded]');
    await expect(expandButton).toBeVisible();

    // Verify the button works
    await expect(expandButton).toHaveAttribute('aria-expanded', 'true');
    await expandButton.click();
    await expect(expandButton).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('data tables - empty states', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/empty');
  });

  test('should render empty table with label and description', async ({ page }) => {
    const container = page.locator('[data-id=table-empty]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    await expect(table.locator('tbody tr[data-id="row-empty"] p[data-id="empty-label"]')).toBeVisible();
    await expect(table.locator('tbody tr[data-id="row-empty"] p[data-id="empty-description"]')).toBeVisible();
  });

  test('should render empty table with action slot', async ({ page }) => {
    const container = page.locator('[data-id=table-empty-action]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    await expect(table.locator('tbody tr[data-id="row-empty"] p[data-id="empty-label"]')).toBeVisible();
    await expect(table.locator('tbody tr[data-id="row-empty"] button')).toBeVisible();
  });

  test('should render loading state without data', async ({ page }) => {
    const container = page.locator('[data-id=table-loading-empty]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Table should have aria-busy attribute when loading
    await expect(table.locator('table')).toHaveAttribute('aria-busy', 'true');
    await expect(table.locator('tbody td[data-id="tbody-loader"] div[role=progressbar]:has(svg)')).toBeVisible();
    // one loader at a time: the spinner row alone, no header bar above it
    await expect(table.locator('thead tr[data-id="thead-loader"]')).toHaveCount(0);
  });

  test('should render loading state with data', async ({ page }) => {
    const container = page.locator('[data-id=table-loading-data]');
    const table = container.locator('[data-id=table]');
    await expect(table).toBeVisible();

    // Table should have aria-busy attribute when loading
    await expect(table.locator('table')).toHaveAttribute('aria-busy', 'true');

    // Should show data rows
    const rows = table.locator('tbody tr:not([data-id="row-empty"])');
    await expect(rows.first()).toBeVisible();

    // Should show progress bar in header
    await expect(table.locator('thead tr[data-id="thead-loader"]')).toHaveCount(1);
  });

  test('should render the error in place of the empty state and retry', async ({ page }) => {
    const container = page.locator('[data-id=table-error-empty]');
    const table = container.locator('[data-id=table]');
    const errorRow = table.locator('tbody tr[data-id="row-error"]');

    await expect(errorRow).toContainText('Could not load users');
    await expect(table.locator('tbody tr[data-id="row-empty"]')).toHaveCount(0);
    await expect(table.locator('[data-id=table-pagination]')).toHaveCount(1);

    await errorRow.getByRole('button', { name: 'Retry' }).click();
    await expect(container.getByTestId('retry-count')).toHaveText('Retries: 1');
  });

  test('should keep rows from an earlier read below the error', async ({ page }) => {
    const table = page.locator('[data-id=table-error-data] [data-id=table]');

    await expect(table.locator('tbody tr').first()).toHaveAttribute('data-id', 'row-error');
    await expect(table.locator('tbody tr[data-id="row"]')).toHaveCount(5);
  });
});

test.describe('data tables - custom slots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/data-tables/custom-slots');
  });

  test('should render a custom column header via header.<key> slot', async ({ page }) => {
    const table = page.locator('[data-id=table-custom-header] [data-id=table]');
    await expect(table).toBeVisible();

    const customHeader = table.locator('thead [data-id=custom-header-name]');
    await expect(customHeader).toBeVisible();
    await expect(customHeader).toContainText('Full name');
  });

  test('should render body.prepend and body.append rows', async ({ page }) => {
    const tbody = page.locator('[data-id=table-custom-header] [data-id=table] tbody');
    await expect(tbody).toBeVisible();

    // Prepend row is the first row, append row is the last.
    await expect(tbody.locator('tr').first()).toHaveAttribute('data-id', 'body-prepend-row');
    await expect(tbody.locator('tr').last()).toHaveAttribute('data-id', 'body-append-row');

    await expect(tbody.locator('[data-id=body-prepend-row]')).toContainText('Prepended body row');
    await expect(tbody.locator('[data-id=body-append-row]')).toContainText('Appended body row');
  });

  test('should put the toolbar and status rows inside the table outline, with dividers under them', async ({ page }) => {
    const table = page.locator('[data-id=table-toolbar-status] [data-id=table]');
    const toolbar = table.locator('> [data-id=table-toolbar]');
    const status = table.locator('> [data-id=table-status]');
    const scroller = table.locator('> [data-id=table-scroller]');

    await expect(toolbar.getByTestId('toolbar-search')).toBeVisible();
    await expect(table).toHaveCSS('border-top-width', '1px');
    await expect(toolbar).toHaveCSS('border-top-width', '0px');

    // the status slot renders nothing yet: its live region stays hidden, and one divider separates toolbar and table
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(status).toBeHidden();
    await expect(scroller).toHaveCSS('border-top-width', '1px');

    await toolbar.getByTestId('toggle-failure').click();
    await expect(status.getByTestId('status-alert')).toBeVisible();
    await expect(status).toHaveCSS('border-top-width', '1px');
    await expect(scroller).toHaveCSS('border-top-width', '1px');
  });

  test('should override group.header.content while keeping default group controls', async ({ page }) => {
    const table = page.locator('[data-id=table-group-header-content] [data-id=table]');
    await expect(table).toBeVisible();

    // Custom content is rendered inside the group header.
    const content = table.locator('[data-id=row-group] [data-id=custom-group-content]').first();
    await expect(content).toBeVisible();
    await expect(content).toContainText('username');

    // Default ungroup control is still present because only the content slot was overridden.
    await expect(table.locator('[data-id=row-group] [data-id=group-ungroup-button]').first()).toBeVisible();
  });

  test('should override the whole group.header row and toggle via the slot', async ({ page }) => {
    const table = page.locator('[data-id=table-group-header-full] [data-id=table]');
    await expect(table).toBeVisible();

    const toggle = table.locator('[data-id=row-group] [data-id=custom-group-toggle]').first();
    await expect(toggle).toBeVisible();

    // Default controls are gone because the entire group.header row was replaced.
    await expect(table.locator('[data-id=row-group] [data-id=group-ungroup-button]')).toHaveCount(0);

    // Group starts open, so the slot reflects isOpen === true.
    const header = table.locator('[data-id=row-group] [data-id=custom-group-header]').first();
    await expect(header).toContainText('Hide');

    await toggle.click();

    // Toggling collapse flips isOpen, proving the slot scope is reactive.
    await expect(header).toContainText('Show');
  });
});

test.describe('data tables - index', () => {
  test('should render index page with navigation links', async ({ page }) => {
    await page.goto('/data-tables');

    await expect(page.locator('[data-id=data-tables-index]')).toBeVisible();
    await expect(page.locator('h2[data-id=datatables]')).toContainText('Data Tables');

    // Check navigation links exist (routes are now path-based)
    await expect(page.locator('[data-id=link][data-route="/data-tables/basic"]')).toBeVisible();
    await expect(page.locator('[data-id=link][data-route="/data-tables/sorting"]')).toBeVisible();
    await expect(page.locator('[data-id=link][data-route="/data-tables/pagination"]')).toBeVisible();
    await expect(page.locator('[data-id=link][data-route="/data-tables/search"]')).toBeVisible();
    await expect(page.locator('[data-id=link][data-route="/data-tables/selection"]')).toBeVisible();
    await expect(page.locator('[data-id=link][data-route="/data-tables/expandable"]')).toBeVisible();
    await expect(page.locator('[data-id=link][data-route="/data-tables/grouping"]')).toBeVisible();
    await expect(page.locator('[data-id=link][data-route="/data-tables/empty"]')).toBeVisible();
    await expect(page.locator('[data-id=link][data-route="/data-tables/custom-slots"]')).toBeVisible();
  });

  test('should navigate to sub-pages', async ({ page }) => {
    await page.goto('/data-tables');

    await page.locator('[data-id=link][data-route="/data-tables/basic"]').click();
    await expect(page).toHaveURL(/\/data-tables\/basic/);
    await expect(page.locator('[data-id=data-tables-basic]')).toBeVisible();
  });
});
