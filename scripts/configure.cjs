const fs=require('node:fs'),{randomBytes}=require('node:crypto');
const fields=['SIGNING_KEY','INTERNAL_KEY','TESTER_PASSWORD','REVIEWER_PASSWORD'];
const values=Object.fromEntries(fields.map(x=>[x,randomBytes(24).toString('hex')]));
try{fs.writeFileSync('.env',Object.entries(values).map(([key,val])=>key+'='+val).join('\n')+'\n',{flag:'wx',mode:0o600});console.log('Created .env. Local accounts: tester / '+values.TESTER_PASSWORD+' ; reviewer / '+values.REVIEWER_PASSWORD);}
catch(e){if(e.code==='EEXIST'){console.error('.env already exists; not overwriting.');process.exitCode=1;}else throw e;}
