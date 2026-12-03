// Run against a locally served production build: TEST_BASE_URL=http://127.0.0.1:4173/ node scripts/test-real-cart.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.TEST_BASE_URL || 'http://127.0.0.1:4173/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const browser = await chromium.launch({ headless:true, executablePath });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  await page.addInitScript(() => localStorage.setItem('gd_onb', 'true'));
  const names = [];
  for (const id of ['yar', 'mag', 'pya', 'mar']) {
    await page.goto(url);
    await page.locator(`#homeStores [data-arg="${id}"]`).click();
    const card = page.locator('#storeReal .pc').first();
    await card.waitFor();
    names.push(await card.locator('.nm').innerText());
    await card.locator('button[aria-label^="Добавить в корзину"]').click();
  }
  // The detail button must add a second copy, not open a different product.
  await page.goto(url);
  await page.locator('#homeStores [data-arg="yar"]').click();
  await page.locator('#storeReal .pc').first().click();
  await page.locator('#storeProductBody button').filter({hasText:'Добавить в корзину'}).click();
  await page.goto(url);
  await page.locator('#home [data-go="search"]').click();
  await page.locator('#q').fill('TORABIKA');
  const searchCard = page.locator('#res .result-product').first();
  await searchCard.waitFor();
  const searchName = await searchCard.locator('.result-product-name').innerText();
  await searchCard.locator('button[aria-label^="Добавить в корзину"]').click();
  names.push(searchName);
  await page.reload();
  await page.locator('#home [data-go="cart"]').click();
  for (const name of names) assert.ok((await page.locator('#cartBody').innerText()).includes(name), `Нет в корзине: ${name}`);
  assert.ok(Number(await page.locator('#cartBody .qty span').first().innerText()) >= 2);
  await page.locator('#cart [data-act="order"]').click();
  assert.equal(await page.locator('#cart.on').count(), 1, 'Нельзя сохранить покупку с неотмеченными товарами');
  for (const checkbox of await page.locator('#cart input[type="checkbox"]').all()) await checkbox.check();
  await page.reload();
  await page.locator('#home [data-go="cart"]').click();
  for (const checkbox of await page.locator('#cart input[type="checkbox"]').all()) assert.equal(await checkbox.isChecked(), true);
  await page.locator('#cart [data-act="order"]').click();
  await page.locator('#historyBody .oc').first().click();
  for (const name of names) assert.ok((await page.locator('#orderBody').innerText()).includes(name), `Нет в истории: ${name}`);
  assert.deepEqual(errors, []);
  console.log('Реальные товары четырёх сетей: карточки, корзина после перезагрузки и история — OK');
} finally { await browser.close(); }
