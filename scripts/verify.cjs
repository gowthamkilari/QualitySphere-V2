const {spawn,spawnSync}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'qualitysphere-'));
const env={...process.env,DB_PATH:path.join(temp,'test.sqlite'),PORT:'44100',DEFECT_PORT:'44101',TRIAGE_PORT:'44102',DEFECT_URL:'http://127.0.0.1:44101',TRIAGE_URL:'http://127.0.0.1:44102',BASE_URL:'http://127.0.0.1:44100'};
for(const key of ['SIGNING_KEY','INTERNAL_KEY','TESTER_PASSWORD','REVIEWER_PASSWORD'])env[key]=crypto.randomBytes(24).toString('hex');
const children=['defects','triage','gateway'].map(name=>spawn(process.execPath,['services/'+name+'.cjs'],{env,stdio:'inherit'}));
async function main(){let ok=false;for(let i=0;i<50;i++){try{if((await fetch(env.BASE_URL+'/health')).ok){ok=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}if(!ok)throw Error('Services failed health checks');
 const runs=[[process.execPath,['--test','tests/model.test.cjs','tests/api.test.cjs']],[process.execPath,['--test','tests/database.test.cjs']],['java',['tests/java/ApiContract.java']]];
 if(process.env.SKIP_UI!=='1')runs.push([process.execPath,['--test','tests/ui.test.cjs']]);else console.log('Browser suite explicitly skipped');
 let failed=false;for(const [cmd,args] of runs){const r=spawnSync(cmd,args,{env,stdio:'inherit'});if(r.status!==0)failed=true;}if(failed)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await Promise.all(children.map(child=>new Promise(resolve=>{if(child.exitCode!==null)return resolve();child.once('exit',resolve);child.kill();})));fs.rmSync(temp,{recursive:true,force:true});});
