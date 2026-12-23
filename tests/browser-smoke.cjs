// Optional browser integration test; requires Playwright and an already running npm run dev.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.TEST_URL||'http://127.0.0.1:5173';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({viewport:{width:1200,height:800},acceptDownloads:true});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const today=new Date(Date.now()-3600000).toISOString(),old='2023-01-01T00:00:00.000Z';
 const article={id:'doi:10.1000/digest-smoke',title:'A medical robotics research project',abstract:'Test of medical robotics.',date:today,source:'Test Journal',sources:['Europe PMC'],authors:'Test Author',doi:'10.1000/digest-smoke',license:'CC BY 4.0',language:'en',isOA:true,originalUrl:'https://doi.org/10.1000/digest-smoke',oaUrl:'https://example.org/open',categories:['medicalRobotics','medicine'],translations:{ru:{title:'Исследование медицинской робототехники',abstract:'Описание исследования.'},he:{title:'מחקר רובוטיקה רפואית',abstract:'בדיקה.'}}};
 const malicious={...article,id:'doi:10.1000/digest-xss',doi:'10.1000/digest-xss',title:'<img src=x onerror="window.xssExecuted=true">',translations:{},categories:['medicine']};
 const stale={...article,id:'doi:10.1000/old',doi:'10.1000/old',date:old,title:'Old research'};
 const extras=[['exact','physics','Quantum optics'],['humanities','history','Historical research'],['agriculture','agronomy','Agronomy field trial'],['oceanology','marineBiology','Marine biology study']].map(([section,cat,title],i)=>({...article,id:'doi:10.1000/extra'+i,doi:'10.1000/extra'+i,originalUrl:'https://doi.org/10.1000/extra'+i,title,categories:[cat],translations:{}}));
 const sample={schema:3,generatedAt:today,windowHours:168,articles:[article,malicious,stale,...extras],statuses:{'PubMed':{state:'partial',count:2}},partial:true,success:true};
 await page.route('**/data.json',r=>r.fulfill({json:sample}));
 await page.goto(base+'/');await page.locator('.article-card').first().waitFor();assert.equal(await page.locator('.article-card').count(),2);
 assert.equal(await page.locator('.article-title img').count(),0);assert.equal(await page.evaluate(()=>window.xssExecuted),undefined);
 await page.selectOption('#languageSelect','ru');await page.getByText('Исследование медицинской робототехники',{exact:true}).waitFor();
 assert.equal(await page.locator('.article-card').first().locator('a').first().getAttribute('href'),article.originalUrl);
 await page.locator('.bookmark-btn').first().click();await page.locator('.bookmark-btn[aria-pressed=true]').waitFor();
 await page.reload();await page.locator('.bookmark-btn[aria-pressed=true]').waitFor();assert.equal(await page.locator('#languageSelect').inputValue(),'ru');
 await page.locator('#navBookmarks').click();await page.locator('.article-card').waitFor();assert.equal(await page.locator('.article-card').count(),1);
 await page.selectOption('#languageSelect','he');await page.getByText('מחקר רובוטיקה רפואית',{exact:true}).waitFor();assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
 const d=page.waitForEvent('download');await page.locator('#exportBookmarks').click();const download=await d;assert.equal(download.suggestedFilename(),'daily-science-bookmarks.json');
 await page.locator('#bookmarkInput').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schema:1,bookmarks:[{...stale,savedAt:today}]}))});
 await page.waitForFunction(()=>document.querySelectorAll('.article-card').length===2);assert.ok(await page.getByText('2023-01-01',{exact:true}).count());
 await page.locator('.bookmark-btn').last().click();await page.waitForFunction(()=>document.querySelectorAll('.article-card').length===1);
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);const width=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,screen:innerWidth}));assert.ok(width.doc<=width.screen+1,JSON.stringify(width));
 await page.locator('.bookmark-btn').first().click();await page.waitForFunction(()=>document.querySelectorAll('.article-card').length===0);
 await page.locator('#navDigest').click();await page.locator('.article-card').first().waitFor();assert.equal(await page.locator('.bookmark-btn[aria-pressed=true]').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: filtering, safe rendering, Russian and Hebrew pretranslations, RTL, original link, persistent bookmark, JSON export/import, old bookmark, deletion, mobile layout.');
 await context.close();
 const live=await browser.newPage();live.on('pageerror',e=>errors.push(e.message));await live.goto(base);await live.locator('.article-card').first().waitFor({timeout:30000});console.log('PASS: actual snapshot renders',await live.locator('.article-card').count(),'cards initially; status:',await live.locator('#searchStatus').innerText());assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
