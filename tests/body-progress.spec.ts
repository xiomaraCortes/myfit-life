import {test,expect,type Page} from '@playwright/test';

const openProgress=(page:Page)=>page.getByRole('navigation').getByRole('button',{name:'Progreso'}).click();
const chooseDate=(page:Page,date:string)=>page.getByLabel('Fecha',{exact:true}).fill(date);
const panel=(page:Page)=>page.getByLabel('Progreso corporal');
async function saveMeasures(page:Page){
 await panel(page).getByRole('button',{name:'Guardar medidas'}).click();
 await expect(panel(page).getByRole('status')).toHaveText('Medidas guardadas en este dispositivo.');
}

test('body progress preserves legacy weight and workout rows and displays independent trends',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/myfit-life/');
 await openProgress(page);
 await expect(panel(page)).toBeVisible();
 await page.evaluate(async()=>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
   const request=indexedDB.open('myfit-life');
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction('entries','readwrite'),store=tx.objectStore('entries');
   store.put({id:'weight-2026-12-01',kind:'weight',date:'2026-12-01',kg:67.1});
   store.put({id:'2026-12-01-Remo-1',kind:'set',date:'2026-12-01',exercise:'Remo',set:1,kg:20,reps:12});
   tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
  });
  db.close();
 });
 await page.reload();
 await openProgress(page);
 await expect(panel(page).getByTestId('body-latest-weight')).toHaveText('67.1 kg');
 await chooseDate(page,'2026-12-08');
 await panel(page).getByLabel('Peso corporal (kg)').fill('68.8');
 await panel(page).getByLabel('Cintura (cm)').fill('80');
 await panel(page).getByLabel('Cadera (cm)').fill('100');
 await saveMeasures(page);
 await chooseDate(page,'2026-12-15');
 await panel(page).getByLabel('Peso corporal (kg)').fill('68');
 await panel(page).getByLabel('Cintura (cm)').fill('79.5');
 await saveMeasures(page);
 await expect(panel(page).getByTestId('body-latest-weight')).toHaveText('68 kg');
 await expect(panel(page).getByTestId('body-change-weight')).toHaveText('-0.8 kg vs. anterior');
 await expect(panel(page).getByTestId('body-latest-waist')).toHaveText('79.5 cm');
 await expect(panel(page).getByTestId('body-change-waist')).toHaveText('-0.5 cm vs. anterior');
 await expect(panel(page).getByTestId('body-latest-hip')).toHaveText('100 cm');
 await expect(panel(page).getByTestId('body-change-hip')).toHaveText('Sin comparación');
 await panel(page).getByRole('button',{name:'Ver evolución de cintura'}).click();
 await expect(panel(page).getByRole('img',{name:'Evolución de cintura en cm'})).toBeVisible();
 await expect(panel(page).locator('.body-chart circle')).toHaveCount(2);
 await panel(page).getByRole('button',{name:'Ver evolución de cadera'}).click();
 await expect(panel(page).locator('.body-chart circle')).toHaveCount(1);
 await expect(panel(page).getByRole('table').locator('tbody tr')).toHaveCount(3);
 await expect(page.getByLabel('Progreso de entrenamiento').getByTestId('latest-session-best')).toHaveText('44.09 lb');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.reload();
 await openProgress(page);
 await expect(panel(page).getByTestId('body-latest-waist')).toHaveText('79.5 cm');
 await expect(panel(page).getByTestId('body-latest-weight')).toHaveText('68 kg');
});

test('partial edits preserve existing measures on the same date and never duplicate a row',async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.goto('/myfit-life/');
 await openProgress(page);
 await chooseDate(page,'2026-12-10');
 await panel(page).getByLabel('Peso corporal (kg)').fill('68');
 await panel(page).getByLabel('Cintura (cm)').fill('80');
 await saveMeasures(page);
 await expect(panel(page).getByLabel('Cintura (cm)')).toHaveValue('80');
 await panel(page).getByLabel('Cintura (cm)').fill('');
 await panel(page).getByLabel('Peso corporal (kg)').fill('');
 await panel(page).getByLabel('Cadera (cm)').fill('101');
 await saveMeasures(page);
 await expect(panel(page).getByTestId('body-latest-weight')).toHaveText('68 kg');
 await expect(panel(page).getByTestId('body-latest-waist')).toHaveText('80 cm');
 await expect(panel(page).getByTestId('body-latest-hip')).toHaveText('101 cm');
 await expect(panel(page).getByRole('table').locator('tbody tr')).toHaveCount(1);
 await panel(page).getByLabel('Cintura (cm)').fill('79');
 await saveMeasures(page);
 await expect(panel(page).getByTestId('body-latest-waist')).toHaveText('79 cm');
 await expect(panel(page).getByRole('table').locator('tbody tr')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.getByRole('navigation').getByRole('button',{name:'Inicio'}).click();
 await expect(page.getByRole('button',{name:/Peso actual/})).toContainText('68.00 kg');
});

test('body progress supports empty and measure-only records',async({page})=>{
 await page.goto('/myfit-life/');
 await openProgress(page);
 await expect(panel(page).getByText('Tus medidas aparecerán aquí al guardarlas.')).toBeVisible();
 await panel(page).getByRole('button',{name:'Guardar medidas'}).click();
 await expect(panel(page).getByRole('status')).toHaveText('Registra al menos una medida.');
 await panel(page).getByLabel('Cadera (cm)').fill('99.5');
 await saveMeasures(page);
 await expect(panel(page).getByTestId('body-latest-hip')).toHaveText('99.5 cm');
 await expect(panel(page).getByTestId('body-latest-weight')).toHaveText('—');
 await expect(panel(page).getByTestId('body-latest-waist')).toHaveText('—');
 await expect(panel(page).getByRole('table').locator('tbody tr')).toHaveCount(1);
});
