import { test, expect } from '@playwright/test';

test('shows the approved four-day routine', async ({page}) => {
  await page.goto('/myfit-life/');
  await expect(page.getByRole('button',{name:/Lunes.*Tren superior/})).toBeVisible();
  await expect(page.getByRole('button',{name:/Jueves.*Pierna completa/})).toBeVisible();
  await expect(page.getByRole('button',{name:/Sábado.*Abdomen y core/})).toBeVisible();
  await expect(page.getByRole('button',{name:/Domingo.*Glúteos/})).toBeVisible();
  await page.getByRole('button',{name:/Lunes.*Tren superior/}).click();
  await expect(page.getByRole('heading',{name:'Remo sentado'})).toBeVisible();
  await expect(page.getByText('Clase Aerologic · 7 p. m.')).toBeVisible();
  await page.getByRole('button',{name:'← Mi semana'}).click();
  await page.getByRole('button',{name:/Jueves.*Pierna completa/}).click();
  await expect(page.getByRole('heading',{name:'Prensa inclinada'})).toBeVisible();
  await expect(page.getByRole('heading',{name:/hack/i})).toHaveCount(0);
});

test('records pounds and restores pounds after reload', async ({page}) => {
  await page.goto('/myfit-life/');
  await page.getByRole('button',{name:/Domingo.*Glúteos/}).click();
  const hip=page.locator('article').filter({has:page.getByRole('heading',{name:'Hip thrust en máquina'})});
  await hip.getByLabel('Libras').first().fill('60');
  await hip.getByLabel('Repeticiones').first().fill('10');
  await page.getByRole('button',{name:'Guardar entrenamiento del día'}).click();
  await expect(page.getByRole('status')).toContainText('Entrenamiento guardado:');
  await page.reload();
  await page.getByRole('button',{name:/Domingo.*Glúteos/}).click();
  await expect(hip.getByLabel('Libras').first()).toHaveValue('60');
  await expect(hip.getByLabel('Repeticiones').first()).toHaveValue('10');
});

test('preserves older kilogram records while displaying training pounds', async ({page}) => {
  await page.goto('/myfit-life/');
  await page.getByRole('button',{name:/Domingo.*Glúteos/}).click();
  const date=await page.getByLabel('Fecha').inputValue();
  await page.evaluate(async date => {
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('myfit-life');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    await new Promise<void>((resolve,reject)=>{
      const transaction=db.transaction('entries','readwrite');
      transaction.objectStore('entries').put({id:date+'-Hip thrust-5',date,kind:'set',exercise:'Hip thrust',set:5,kg:40,reps:9});
      transaction.oncomplete=()=>resolve();
      transaction.onerror=()=>reject(transaction.error);
    });
    db.close();
  },date);
  await page.reload();
  await page.getByRole('button',{name:/Domingo.*Glúteos/}).click();
  await page.getByText('Otras series guardadas para esta fecha').click();
  await expect(page.getByText('Hip thrust en máquina · S5 · 88.18 lb × 9 reps')).toBeVisible();
});

test('records plank duration in seconds instead of repetitions', async ({page}) => {
  await page.goto('/myfit-life/');
  await page.getByRole('button',{name:/Sábado.*Abdomen y core/}).click();
  const plank=page.locator('article').filter({has:page.getByRole('heading',{name:'Plancha lateral',exact:true})});
  await expect(plank.getByLabel('Libras')).toHaveCount(0);
  await plank.getByLabel('Segundos por lado').first().fill('30');
  await page.getByRole('button',{name:'Guardar entrenamiento del día'}).click();
  await expect(page.getByRole('status')).toContainText('Entrenamiento guardado:');
  await page.reload();
  await page.getByRole('button',{name:/Sábado.*Abdomen y core/}).click();
  await expect(plank.getByLabel('Segundos por lado').first()).toHaveValue('30');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('Monday has three sets per exercise and one fixed save button', async ({page})=>{
 await page.goto('/myfit-life/');
 await page.getByRole('button',{name:/Lunes.*Tren superior/}).click();
 const cards=page.locator('.exercise-card');
 await expect(cards).toHaveCount(6);
 for(const card of await cards.all())await expect(card.locator('form.set')).toHaveCount(3);
 const save=page.getByRole('button',{name:'Guardar entrenamiento del día'});
 await expect(save).toHaveCount(1);
 await expect(page.getByRole('button',{name:/Guardar serie|Guardar ejercicio/})).toHaveCount(0);
 await expect(save).toHaveCSS('position','fixed');
 await cards.first().getByLabel('Libras').first().fill('45');
 await cards.first().getByLabel('Repeticiones').first().fill('12');
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 await expect(save).toBeInViewport();
 await save.click();
 await expect(page.getByRole('status')).toContainText('1 de 18 series');
 await save.click();
 await expect(page.getByRole('status')).toContainText('1 de 18 series');
 await page.reload();
 await page.getByRole('button',{name:/Lunes.*Tren superior/}).click();
 await expect(cards.first().getByLabel('Libras').first()).toHaveValue('45');
 await expect(page.getByText('1 de 18 series guardadas')).toBeVisible();
});
