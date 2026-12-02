import { test, expect } from '@playwright/test';

test('shows three training days and preserves existing local sets', async ({page}) => {
  await page.setViewportSize({width:440,height:956});
  await page.goto('/myfit-life/');
  await page.getByRole('button',{name:/Jueves.*Glúteos y femoral/}).click();
  const date=await page.getByLabel('Fecha').inputValue();
  const hip=page.locator('article').filter({has:page.getByRole('heading',{name:'Hip thrust',exact:true})});
  await hip.getByLabel('Kilogramos').first().fill('35');
  await hip.getByLabel('Repeticiones').first().fill('10');
  await hip.getByRole('button',{name:'Guardar serie 1 de Hip thrust'}).click();
  await expect(page.getByRole('status')).toHaveText('Guardado en este dispositivo.');
  await page.evaluate(async (date)=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('myfit-life');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    await new Promise<void>((resolve,reject)=>{
      const t=db.transaction('entries','readwrite');
      t.objectStore('entries').put({id:date+'-Hip thrust-4',date,kind:'set',exercise:'Hip thrust',set:4,kg:40,reps:9});
      t.oncomplete=()=>resolve();
      t.onerror=()=>reject(t.error);
    });
    db.close();
  },date);
  await page.reload();
  await page.getByRole('button',{name:/Jueves.*Glúteos y femoral/}).click();
  await expect(hip.getByLabel('Kilogramos').first()).toHaveValue('35');
  await page.getByText('Otras series guardadas para esta fecha').click();
  await expect(page.getByText('Hip thrust · S4 · 40 kg × 9 reps')).toBeVisible();
  await expect(page.getByRole('heading',{name:'Curl femoral sentado o acostado'})).toBeVisible();
  await page.getByRole('button',{name:'← Mi semana'}).click();
  await page.getByRole('button',{name:/Lunes.*Tren superior y abdomen/}).click();
  await expect(page.getByRole('heading',{name:'Press inclinado con mancuernas'})).toBeVisible();
  const plank=page.locator('article').filter({has:page.getByRole('heading',{name:'Plancha lateral',exact:true})});
  await plank.getByLabel('Segundos por lado').first().fill('30');
  await plank.getByRole('button',{name:'Guardar serie 1 de Plancha lateral'}).click();
  await expect(page.getByRole('status')).toHaveText('Guardado en este dispositivo.');
  await page.reload();
  await page.getByRole('button',{name:/Lunes.*Tren superior y abdomen/}).click();
  await expect(plank.getByLabel('Segundos por lado').first()).toHaveValue('30');
  await page.getByRole('button',{name:'← Mi semana'}).click();
  await page.getByRole('button',{name:/Sábado.*Cuádriceps y glúteos/}).click();
  await expect(page.locator('article h3').first()).toHaveText('Sentadilla péndulo');
  await expect(page.getByRole('heading',{name:/hack/i})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
