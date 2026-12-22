const http = require('node:http');
const crypto = require('node:crypto');
const secret = process.env.SIGNING_KEY;
if (!secret || secret.length < 32 || !process.env.INTERNAL_KEY || process.env.INTERNAL_KEY.length < 32) throw Error('Configure separate signing and internal keys (32+ characters)');
const fail = (status, message) => Object.assign(new Error(message), {status});
const equal = (a,b) => { const x=Buffer.from(String(a||'')), y=Buffer.from(String(b||'')); return x.length===y.length && crypto.timingSafeEqual(x,y); };
const sign = data => crypto.createHmac('sha256',secret).update(data).digest('base64url');
function token(role) { const data=Buffer.from(JSON.stringify({sub:role,role,exp:Date.now()+3600000})).toString('base64url'); return data+'.'+sign(data); }
function auth(req, internal=false) {
 if(internal&&!equal(req.headers['x-internal-key'],process.env.INTERNAL_KEY)) throw fail(403,'Internal access required');
 const [data, sig,extra]=(req.headers.authorization||'').replace(/^Bearer /,'').split('.');
 if(!data||!sig||extra||!equal(sig,sign(data))) throw fail(401,'Authentication required');
 let p; try{p=JSON.parse(Buffer.from(data,'base64url'));}catch{throw fail(401,'Invalid token');}
 if(!['tester','reviewer'].includes(p.role)||!Number.isFinite(p.exp)||p.exp<Date.now()) throw fail(401,'Expired or invalid token');
 return p;
}
async function body(req) { if(!String(req.headers['content-type']).startsWith('application/json'))throw fail(415,'JSON required'); let chunks=[],size=0; for await(const chunk of req){size+=chunk.length;if(size>16384)throw fail(413,'Request too large');chunks.push(chunk);} let p;try{p=JSON.parse(Buffer.concat(chunks));}catch{throw fail(400,'Invalid JSON');} if(!p||typeof p!=='object'||Array.isArray(p))throw fail(400,'Object required');return p; }
function send(res,status,data){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(data));}
function serve(port, handler){const server=http.createServer(async(req,res)=>{try{await handler(req,res,new URL(req.url,'http://local'));}catch(e){if(!res.headersSent)send(res,e.status||500,{error:e.status?e.message:'Internal error'});else res.end();if(!e.status)console.error(e);}});server.requestTimeout=10000;server.headersTimeout=10000;server.listen(port,process.env.BIND_HOST||'127.0.0.1',()=>console.log('Listening',port));}
module.exports={serve,send,body,auth,token,fail,equal};
