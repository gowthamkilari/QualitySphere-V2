const {serve,send,body,auth,fail}=require('./common.cjs');
const {classify,design}=require('./triage-model.cjs');
serve(Number(process.env.TRIAGE_PORT||4102),async(req,res,url)=>{
 if(url.pathname==='/health')return send(res,200,{status:'ok'});
 auth(req,true);
 if(req.method==='POST'&&url.pathname==='/classify'){const p=await body(req);if(typeof p.message!=='string'||!p.message.trim()||p.message.length>2000)throw fail(422,'Message required (1–2000 characters)');return send(res,200,classify(p.message));}
 if(req.method==='POST'&&url.pathname==='/design'){const p=await body(req);if(typeof p.field!=='string'||!/^[a-zA-Z ]{1,40}$/.test(p.field)||!Number.isInteger(p.min)||!Number.isInteger(p.max)||p.min<1||p.max<p.min||p.max>1000)throw fail(422,'Invalid field or boundaries');return send(res,200,{cases:design(p.field,p.min,p.max)});}
 throw fail(404,'Not found');
});
