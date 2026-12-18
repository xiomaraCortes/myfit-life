import {test,expect,type Page} from '@playwright/test';

async function chooseDate(page:Page,date:string){
 await page.getByLabel('Fecha',{exact:true}).fill(date);
 await expect(page.getByLabel('Fecha',{exact:true})).toHaveValue(date);
}
async function saveDay(page:Page){
 await page.getByRole('button',{name:'Guardar entrenamiento del día'}).click();
 await expect(page.getByRole('status')).toContainText('Entrenamiento guardado:');
}

test('exercise history compares the latest two sessions, preserves records and shows prior sets',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/myfit-life/');
 await page.getByRole('button',{name:/Lunes.*Tren superior/}).click();
 const card=page.locator('.exercise-card').filter({has:page.getByRole('heading',{name:'Remo sentado',exact:true})});
 await chooseDate(page,'2026-10-05');
 await card.getByLabel('Libras').first().fill('30');
 await card.getByLabel('Repeticiones').first().fill('12');
 await saveDay(page);
 await chooseDate(page,'2026-10-12');
 await expect(card.getByLabel('Libras').first()).toHaveValue('');
 await expect(card.locator('.prior-session summary')).toContainText('30 lb');
 await card.getByLabel('Libras').nth(0).fill('50');
 await card.getByLabel('Repeticiones').nth(0).fill('10');
 await card.getByLabel('Libras').nth(1).fill('35');
 await card.getByLabel('Repeticiones').nth(1).fill('12');
 await saveDay(page);
 await chooseDate(page,'2026-10-19');
 const prior=card.locator('.prior-session');
 await expect(prior.locator('summary')).toContainText('12/10/2026');
 await expect(prior.locator('summary')).toContainText('50 lb');
 await prior.locator('summary').click();
 await expect(prior).toContainText('50 lb × 10 reps');
 await expect(prior).toContainText('35 lb × 12 reps');
 await expect(card.getByLabel('Libras').first()).toHaveValue('');
 await card.getByLabel('Libras').first().fill('40');
 await card.getByLabel('Repeticiones').first().fill('12');
 await saveDay(page);
 await page.getByRole('navigation').getByRole('button',{name:'Progreso'}).click();
 const panel=page.getByLabel('Progreso de entrenamiento');
 await expect(panel.getByLabel('Ejercicio de progreso')).toHaveValue('Remo');
 await expect(panel.getByTestId('latest-session-best')).toHaveText('40 lb');
 await expect(panel.getByTestId('previous-session-best')).toHaveText('50 lb');
 await expect(panel.getByTestId('session-record')).toHaveText('50 lb');
 await expect(panel.getByTestId('session-change')).toHaveText('-10 lb');
 await expect(panel.locator('.history-chart li')).toHaveCount(3);
 await expect(panel.locator('.history-session')).toHaveCount(3);
 await panel.locator('.history-session').filter({hasText:'12/10/2026'}).locator('summary').click();
 await expect(panel.getByText('35 lb × 12 reps')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.reload();
 await page.getByRole('navigation').getByRole('button',{name:'Progreso'}).click();
 await expect(page.getByTestId('session-change')).toHaveText('-10 lb');
});

test('history separates timed planks and bodyweight repetitions',async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.goto('/myfit-life/');
 await page.getByRole('button',{name:/Sábado.*Abdomen y core/}).click();
 const plank=page.locator('.exercise-card').filter({has:page.getByRole('heading',{name:'Plancha lateral',exact:true})});
 const knees=page.locator('.exercise-card').filter({has:page.getByRole('heading',{name:'Elevación de rodillas',exact:true})});
 for(const [date,seconds,reps] of [['2026-10-03','30','12'],['2026-10-10','40','15']]){
  await chooseDate(page,date);
  await plank.getByLabel('Segundos por lado').first().fill(seconds);
  await knees.getByLabel('Repeticiones').first().fill(reps);
  await saveDay(page);
 }
 await page.getByRole('navigation').getByRole('button',{name:'Progreso'}).click();
 const selector=page.getByLabel('Ejercicio de progreso');
 await selector.selectOption('Plancha lateral');
 await expect(page.getByTestId('latest-session-best')).toHaveText('40 s');
 await expect(page.getByTestId('session-change')).toHaveText('+10 s');
 await selector.selectOption('Elevación de rodillas');
 await expect(page.getByTestId('latest-session-best')).toHaveText('15 reps');
 await expect(page.getByTestId('session-change')).toHaveText('+3 reps');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('history explains empty and single-session states without inventing changes',async({page})=>{
 await page.goto('/myfit-life/');
 await page.getByRole('navigation').getByRole('button',{name:'Progreso'}).click();
 await expect(page.getByText(/Aún no hay series guardadas/)).toBeVisible();
 await page.getByRole('button',{name:'← Mi semana'}).click();
 await page.getByRole('button',{name:/Lunes.*Tren superior/}).click();
 const card=page.locator('.exercise-card').first();
 await card.getByLabel('Libras').first().fill('0');
 await card.getByLabel('Repeticiones').first().fill('12');
 await saveDay(page);
 await page.getByRole('navigation').getByRole('button',{name:'Progreso'}).click();
 await expect(page.getByTestId('latest-session-best')).toHaveText('0 lb');
 await expect(page.getByTestId('session-change')).toHaveText('—');
 await expect(page.getByText('Registra otra fecha para comparar')).toBeVisible();
});
