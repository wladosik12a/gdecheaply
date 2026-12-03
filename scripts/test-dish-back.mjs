// TEST_BASE_URL can point to a local Vite server or a production preview.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({headless:true, executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
try {
 await page.addInitScript(() => localStorage.setItem('gd_onb', 'true'));
 await page.goto(process.env.TEST_BASE_URL || 'http://127.0.0.1:5173/');
 await page.locator('#home [data-go="menu"]').click();
 await page.getByRole('button', {name:'Остановить ленту'}).click();
 const plate = page.getByRole('button', {name:'Омлет с сыром, посмотреть продукты'});
 const dialog = page.locator('dialog.dish-dialog');
 await plate.click();
 await dialog.waitFor({state:'visible'});
 await page.goBack();
 await dialog.waitFor({state:'hidden'});
 await plate.click();
 await dialog.waitFor({state:'visible'});
 // The app header and Telegram BackButton call the same back() handler.
 await page.evaluate(() => document.querySelector('#menu [data-back]').click());
 await dialog.waitFor({state:'hidden'});
 await plate.click();
 await dialog.waitFor({state:'visible'});
 await dialog.getByRole('button', {name:'Закрыть состав блюда'}).click();
 await dialog.waitFor({state:'hidden'});
 await plate.click();
 await dialog.getByRole('button', {name:'Добавить в рацион'}).click();
 await dialog.getByRole('button', {name:'Закрыть состав блюда'}).click();
 await dialog.waitFor({state:'hidden'});
 await page.locator('#menu [data-back]').click();
 assert.equal(await page.locator('#home.on').count(),1);
 await page.locator('#home [data-go="search"]').click();
 assert.equal(await page.locator('#search.on').count(),1);
 assert.deepEqual(errors, []);
 console.log('Назад, крестик, добавление блюда и дальнейшая навигация: OK');
} finally { await browser.close(); }
