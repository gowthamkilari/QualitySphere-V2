const {DatabaseSync}=require('node:sqlite');
const {randomUUID}=require('node:crypto');
const {serve,send,body,auth,fail}=require('./common.cjs');
const fs=require('node:fs'),path=require('node:path');
const dbfile=process.env.DB_PATH||'data/defects.sqlite';
fs.mkdirSync(path.dirname(dbfile),{recursive:true});
const db=new DatabaseSync(dbfile);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS defects(id TEXT PRIMARY KEY,title TEXT NOT NULL CHECK(length(title) BETWEEN 5 AND 120), severity TEXT NOT NULL CHECK(severity IN ('low','medium','high','critical')), status TEXT NOT NULL CHECK(status IN ('open','in_progress','resolved','closed','reopened')), owner TEXT NOT NULL, created TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, defect_id TEXT NOT NULL REFERENCES defects(id), actor TEXT NOT NULL, action TEXT NOT NULL, created TEXT NOT NULL);
PRAGMA foreign_keys=ON;`);
const get=id=>db.prepare('SELECT * FROM defects WHERE id=?').get(id);
const transitions={open:['in_progress'],in_progress:['resolved'],resolved:['closed','reopened'],closed:['reopened'],reopened:['in_progress']};
function transaction(work){db.exec('BEGIN IMMEDIATE');try{const result=work();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
function event(id,actor,action){db.prepare('INSERT INTO events(defect_id,actor,action,created) VALUES(?,?,?,?)').run(id,actor,action,new Date().toISOString());}
serve(Number(process.env.DEFECT_PORT||4101),async(req,res,url)=>{
 if(url.pathname==='/health')return send(res,200,{status:'ok'});
 const user=auth(req,true);
 if(url.pathname==='/defects'&&req.method==='GET'){
  const status=url.searchParams.get('status')||''; if(status&&!Object.hasOwn(transitions,status))throw fail(400,'Invalid status');
  const limit=Number(url.searchParams.get('limit')||50); if(!Number.isInteger(limit)||limit<1||limit>100)throw fail(400,'Invalid limit');
  return send(res,200,{items:db.prepare('SELECT * FROM defects WHERE (?=\'\' OR status=?) ORDER BY created DESC LIMIT ?').all(status,status,limit)});
 }
 if(url.pathname==='/defects'&&req.method==='POST'){
  const p=await body(req),title=typeof p.title==='string'?p.title.trim():'';
  if(title.length<5||title.length>120||!['low','medium','high','critical'].includes(p.severity))throw fail(422,'Title must be 5–120 characters; valid severity required');
  const id=randomUUID(); const item=transaction(()=>{db.prepare('INSERT INTO defects(id,title,severity,status,owner,created) VALUES(?,?,?,?,?,?)').run(id,title,p.severity,'open',user.sub,new Date().toISOString());event(id,user.sub,'created');return get(id);});
  return send(res,201,item);
 }
 const match=url.pathname.match(/^\/defects\/([a-f0-9-]+)(\/events)?$/);
 if(match){
  let item=get(match[1]);if(!item)throw fail(404,'Defect not found');
  if(req.method==='GET')return send(res,200,match[2]?{items:db.prepare('SELECT * FROM events WHERE defect_id=? ORDER BY id').all(item.id)}:item);
  if(req.method==='PATCH'&&!match[2]){
   const p=await body(req);
   item=transaction(()=>{const latest=get(item.id);
    if(!Number.isInteger(p.version)||p.version!==latest.version)throw fail(409,'Stale version');
    if(!transitions[latest.status].includes(p.status))throw fail(422,'Invalid transition');
    if(p.status==='closed'&&user.role!=='reviewer')throw fail(403,'Reviewer approval required');
    db.prepare('UPDATE defects SET status=?,version=version+1 WHERE id=?').run(p.status,item.id);event(item.id,user.sub,p.status);return get(item.id);});
   return send(res,200,item);
  }
 }
 throw fail(404,'Not found');
});
