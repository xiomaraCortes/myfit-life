import { test, expect } from '@playwright/test';
for (const [width,height] of [[375,667],[440,956],[768,1024],[1366,768]]) {
  test('shared layout '+width+'x'+height, async ({page}) => {
    await page.setViewportSize({width,height});
    await page.goto('/myfit-life/');
    const avatar=page.locator('.welcome-banner');
    await expect(avatar).toBeVisible();
    await expect.poll(()=>avatar.evaluate((img:HTMLImageElement)=>img.complete && img.naturalWidth===508 && img.naturalHeight===337)).toBe(true);
    await expect(page.locator('.hero .brand')).toHaveCount(0);
    await expect(page.locator('.grid button')).toHaveCount(9);
    expect(await page.locator('.grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await page.getByRole('button',{name:'Progreso',exact:true}).last().click();
    await expect(page.getByRole('heading',{name:'Mi progreso'})).toBeVisible();
    await page.getByRole('button',{name:'Inicio',exact:true}).click();
    await expect(avatar).toBeVisible();
  });
}
