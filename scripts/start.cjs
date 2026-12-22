const {spawn}=require('node:child_process'),{randomBytes}=require('node:crypto');
const env={...process.env};
for(const key of ['SIGNING_KEY','INTERNAL_KEY','TESTER_PASSWORD','REVIEWER_PASSWORD'])if(!env[key])env[key]=randomBytes(24).toString('hex');
if(!process.env.TESTER_PASSWORD||!process.env.REVIEWER_PASSWORD)console.log('Local session credentials: tester / '+env.TESTER_PASSWORD+' ; reviewer / '+env.REVIEWER_PASSWORD);
const children=['defects','triage','gateway'].map(name=>spawn(process.execPath,['services/'+name+'.cjs'],{env,stdio:'inherit'}));
let closing=false;
function stop(code){if(closing)return;closing=true;children.forEach(x=>x.kill());process.exitCode=code;}
for(const child of children)child.on('exit',code=>stop(code||0));
process.on('SIGTERM',()=>stop(0));process.on('SIGINT',()=>stop(0));
