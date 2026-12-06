import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
const payload=({generatedAt:'2026-12-01T00:00:00Z',timezone:'UTC',environment:{id:'mac',label:'Mac de prueba'},coverage:{year:2026,sources:[{name:'Claude Code',status:'included',files:1,note:'fixture'}],warnings:[],excludedRecords:0,method:'fixture'},eventIndex:[{id:'a'.repeat(32),session:'b'.repeat(32),source:'Claude Code',day:'2026-12-01',hour:13,kind:'user',words:1,child:false,phrase:'sigue'}],runIndex:[],pro:{dateRange:{firstDate:'2026-12-01',lastDate:'2026-12-01',totalActiveDays:1,maxStreak:1},totals:{rootConversations:1,humanPrompts:1,totalSteps:1,toolCalls:0,userWords:1,totalAiWords:0},platforms:{'Claude Code':{rootConvs:1,subagents:0,prompts:1,steps:1,toolCalls:0}},hourlyPrompts:Array.from({length:24},(_,h)=>h===13?1:0),dowPrompts:[0,0,1,0,0,0,0]}});
const file=(p:unknown,name='wrapped.json')=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(p))});
test('private multi-environment import, deduplication and fixed-size PNG exports',async({page})=>{
 const posts:string[]=[];page.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/api/'))posts.push(r.url());});
 await page.goto('/upload');
 await page.locator('input[type=file]').setInputFiles([file(payload),file({...payload,environment:{id:'vps',label:'VPS de prueba'}},'vps.json')]);
 await expect(page.getByText('Tu año tiene personalidad.')).toBeVisible();
 await expect(page.locator('.metric-grid').first().locator('strong').first()).toHaveText('1');
 await expect(page.getByText('VPS de prueba',{exact:true})).toBeVisible();
 for(const format of ['x','story']){
  if(format==='story')await page.getByRole('button',{name:'Stories',exact:true}).click();
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Descargar tarjeta',exact:true}).click();
  const download=await downloadPromise;const location=await download.path();const image=await fs.readFile(location!);
  expect(image.readUInt32BE(16)).toBe(format==='x'?1200:1080);expect(image.readUInt32BE(20)).toBe(format==='x'?630:1920);
  await download.saveAs(`../../output/verified-${format}.png`);
 }
 await page.getByRole('button',{name:'✳ Modo Caos',exact:true}).click();
 await expect(page.locator('.share-title h2')).toContainText('sigue');
 expect(posts).toEqual([]);
 await page.setViewportSize({width:390,height:844});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:'../../output/mobile-studio.png',fullPage:true});
});
test('landing stays usable on mobile; malformed files fail without publishing',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await expect(page.getByRole('link',{name:'Generar mi Wrapped',exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:'../../output/mobile-home.png',fullPage:true});
 await page.getByRole('link',{name:'Generar mi Wrapped',exact:true}).click();
 await page.locator('input[type=file]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{bad')});
 await expect(page.getByRole('alert').filter({hasText:'JSON válido'})).toBeVisible();
 await page.locator('input[type=file]').setInputFiles([file(payload),file({...payload,timezone:'America/Caracas'},'other.json')]);
 await expect(page.getByRole('alert').filter({hasText:'mismo año y zona horaria'})).toBeVisible();
});
test('GitHub card is separate and unknown profiles return 404',async({page})=>{
 const github={login:'test-dev',year:2026,fetchedAt:'2026-12-01T00:00:00Z',totalContributions:123,commits:100,pullRequests:12,issues:1,reviews:10,activeDays:30,restrictedContributions:0};
 await page.goto('/upload');await page.locator('input[type=file]').setInputFiles(file({...payload,github}));
 await page.getByRole('button',{name:'GitHub',exact:true}).click();
 await expect(page.locator('.share-card')).toContainText('También hubo commits.');
 await expect(page.locator('.share-card')).toContainText('no atribuidas a IA');
 const response=await page.goto('/u/this-profile-does-not-exist');expect(response?.status()).toBe(404);
});
test('one-click demo, browser jsonl parsing and public github connect work without CLI',async({page,request})=>{
 const badGh=await request.get('/api/github?username=bad%20user&year=2026');
 expect(badGh.status()).toBe(400);
 await page.goto('/');
 await page.getByRole('link',{name:'Probar en 1 clic',exact:true}).click();
 await expect(page.getByText('MacBook Pro · Ejemplo',{exact:true})).toBeVisible();
 await expect(page.getByText('VPS Ubuntu · Ejemplo',{exact:true})).toBeVisible();
 await expect(page.locator('.share-card')).toContainText('Un prompt más. Y cierro.');
 await page.setViewportSize({width:390,height:844});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.route('/api/github*',route=>{
  const username=new URL(route.request().url()).searchParams.get('username')||'octocat';
  if(username==='fospuca-dev'){
   return route.fulfill({json:{login:'fospuca-dev',year:2026,fetchedAt:'2026-12-02T00:00:00Z',mode:'public',totalContributions:18,commits:0,pullRequests:0,issues:0,reviews:0,activeDays:2,activeDates:['2026-01-02','2026-01-03'],restrictedContributions:0}});
  }
  return route.fulfill({json:{login:'octocat',year:2026,fetchedAt:'2026-12-01T00:00:00Z',mode:'public',totalContributions:42,commits:0,pullRequests:0,issues:0,reviews:0,activeDays:2,activeDates:['2026-01-01','2026-01-02'],restrictedContributions:0}});
 });
 await page.getByPlaceholder('@personal o @fospuca').fill('octocat');
 await page.getByRole('button',{name:'Conectar GitHub',exact:true}).click();
 await page.getByPlaceholder('@personal o @fospuca').fill('fospuca-dev');
 await page.getByRole('button',{name:'Conectar GitHub',exact:true}).click();
 await page.getByRole('button',{name:'GitHub',exact:true}).click();
 await expect(page.locator('.share-card')).toContainText('60');
 await expect(page.locator('.share-card')).toContainText('3 días');
 await expect(page.locator('.github-section')).toContainText('@octocat');
 await expect(page.locator('.github-section')).toContainText('@fospuca-dev');
 await page.goto('/upload');
 await expect(page.getByText('¿Dónde están mis logs? (Mac, Linux y Windows)')).toBeVisible();
 await page.route('/api/github*',route=>route.fulfill({json:{login:'octocat',year:2026,fetchedAt:'2026-12-01T00:00:00Z',mode:'public',totalContributions:25,commits:0,pullRequests:0,issues:0,reviews:0,activeDays:5,activeDates:['2026-01-01'],restrictedContributions:0}}));
 await page.getByPlaceholder('@personal o @fospuca').fill('octocat');
 await page.getByRole('button',{name:'Conectar GitHub',exact:true}).click();
 await page.getByRole('button',{name:'Ver tarjeta de GitHub ahora ↗',exact:true}).click();
 await expect(page.locator('.share-card')).toContainText('25');
 await page.getByRole('button',{name:'Empezar de nuevo',exact:true}).click();
 const posts:string[]=[];page.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/api/'))posts.push(r.url());});
 const claudeJsonl=[
  JSON.stringify({type:'user',uuid:'u1',sessionId:'s1',timestamp:'2026-11-05T14:00:00Z',message:{content:'hola mundo secreto'}}),
  JSON.stringify({type:'assistant',uuid:'a1',sessionId:'s1',timestamp:'2026-11-05T14:00:10Z',message:{content:[{type:'text',text:'ok'},{type:'tool_use',id:'t1',name:'Bash'}]}}),
 ].join('\n');
 await page.locator('input[type=file]').setInputFiles([
  {name:'claude.jsonl',mimeType:'application/x-ndjson',buffer:Buffer.from(claudeJsonl)},
  {name:'session-1.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({messages:[{type:'user',id:'g1',content:'dale',timestamp:'2026-11-05T15:00:00Z'}]}))},
 ]);
 await expect(page.getByText('Tu año tiene personalidad.')).toBeVisible();
 await expect(page.locator('.metric-grid').first().locator('strong').first()).toHaveText('2');
 expect(await page.evaluate(()=>document.body.innerText.includes('hola mundo secreto'))).toBe(false);
 expect(posts).toEqual([]);
 await page.getByRole('button',{name:'Empezar de nuevo',exact:true}).click();
 await expect(page.getByRole('button',{name:'Copiar prompt para tu IA',exact:true})).toBeVisible();
 await page.locator('#paste-json').fill('```json\n'+JSON.stringify(payload)+'\n```');
 await page.getByRole('button',{name:'Cargar JSON pegado',exact:true}).click();
 await expect(page.getByText('Tu año tiene personalidad.')).toBeVisible();
});
