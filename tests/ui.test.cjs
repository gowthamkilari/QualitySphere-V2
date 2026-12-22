const {test}=require('node:test'),assert=require('node:assert/strict');
const pw=require('playwright'),{Workspace}=require('./pages/Workspace.cjs');
const base=process.env.BASE_URL||'http://127.0.0.1:4100';
for(const name of (process.env.BROWSERS||'chromium').split(',')){
 test(name+' browser: login, report, transition, XSS-safe rendering, AI triage and logout',async()=>{
 const browser=await pw[name].launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
 try{const page=await browser.newPage({baseURL:base});const workspace=new Workspace(page);await workspace.signIn('tester',process.env.TESTER_PASSWORD);
 const title='<img src=x onerror=alert(1)> '+Date.now();await workspace.report(title);const row=workspace.row(title);await row.waitFor();assert.equal(await row.locator('img').count(),0);await row.getByRole('button',{name:'in progress'}).click();await row.getByText('high / in_progress').waitFor();await page.getByLabel('Failure message').fill('permission denied invalid bearer credentials unauthorized');await page.getByRole('button',{name:'Classify failure'}).click();await page.getByText(/authorization —/).waitFor();await page.getByRole('button',{name:'Generate cases'}).click();await page.getByText('Title length 4: rejected').waitFor();await page.getByRole('button',{name:'Sign out'}).click();await workspace.login.waitFor();
 }finally{await browser.close();}
 });
}
