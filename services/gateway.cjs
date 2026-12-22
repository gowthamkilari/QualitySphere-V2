const {serve,send,body,auth,token,fail,equal}=require('./common.cjs');
const {scryptSync,randomBytes}=require('node:crypto');
const path=require('node:path'),fs=require('node:fs');
const salt=randomBytes(16);
const accounts={};
for(const name of ['tester','reviewer']){const p=process.env[name.toUpperCase()+'_PASSWORD'];if(!p||p.length<12)throw Error('Set passwords (12+ characters)');accounts[name]=scryptSync(p,salt,64).toString('hex');}
const attempts=new Map();
const upstream={defects:process.env.DEFECT_URL||'http://127.0.0.1:4101',triage:process.env.TRIAGE_URL||'http://127.0.0.1:4102'};
const assets={'/':['index.html','text/html'],'/app.js':['app.js','application/javascript'],'/style.css':['style.css','text/css']};
serve(Number(process.env.PORT||4100),async(req,res,url)=>{
 if(req.method==='GET'&&assets[url.pathname]){const [file,type]=assets[url.pathname];res.writeHead(200,{'content-type':type+'; charset=utf-8','content-security-policy':"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",'x-content-type-options':'nosniff','referrer-policy':'no-referrer','cache-control':'no-store'});return res.end(fs.readFileSync(path.join(__dirname,'../web',file)));}
 if(url.pathname==='/health'){
  try{const checks=await Promise.all(Object.values(upstream).map(u=>fetch(u+'/health',{signal:AbortSignal.timeout(2000)})));const ok=checks.every(x=>x.ok);return send(res,ok?200:503,{status:ok?'ok':'degraded'});}catch{return send(res,503,{status:'degraded'});}
 }
 if(url.pathname==='/api/login'&&req.method==='POST'){
  const ip=req.socket.remoteAddress,now=Date.now();for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);
  const rate=attempts.get(ip)||{count:0,until:now+60000};if(rate.count>=20)throw fail(429,'Try again later');rate.count++;attempts.set(ip,rate);
  const p=await body(req);const user=typeof p.username==='string'?p.username:'';const pw=typeof p.password==='string'?p.password:'';
  const digest=scryptSync(pw,salt,64).toString('hex');
  if(!Object.hasOwn(accounts,user)||!equal(digest,accounts[user]))throw fail(401,'Invalid credentials');
  attempts.delete(ip);return send(res,200,{token:token(user),role:user});
 }
 auth(req);
 let target;
 if(/^\/api\/defects(?:\/[a-f0-9-]+(?:\/events)?)?$/.test(url.pathname))target=upstream.defects+url.pathname.slice(4)+url.search;
 else if(/^\/api\/(classify|design)$/.test(url.pathname))target=upstream.triage+url.pathname.slice(4);
 else throw fail(404,'Not found');
 const writes=['POST','PATCH'].includes(req.method);const payload=writes?JSON.stringify(await body(req)):undefined;
 try{const r=await fetch(target,{method:req.method,headers:{authorization:req.headers.authorization,'x-internal-key':process.env.INTERNAL_KEY,'content-type':'application/json'},body:payload,signal:AbortSignal.timeout(5000)});return send(res,r.status,await r.json());}catch{throw fail(502,'Service unavailable');}
});
