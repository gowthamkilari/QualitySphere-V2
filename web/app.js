'use strict';
let token='',role='';
const $=s=>document.querySelector(s);
const message=s=>$('#message').textContent=s;
async function api(path,method='GET',payload){const r=await fetch('/api/'+path,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:payload?JSON.stringify(payload):undefined});const data=await r.json();if(!r.ok)throw Error(data.error);return data;}
const formData=form=>Object.fromEntries(new FormData(form));
function on(selector,run){$(selector).addEventListener('submit',async e=>{e.preventDefault();message('');try{await run(e.currentTarget);}catch(err){message(err.message);}});}
on('#sign-in',async form=>{const data=await api('login','POST',formData(form));token=data.token;role=data.role;form.reset();$('#login').hidden=true;$('#workspace').hidden=false;$('#logout').hidden=false;await refresh();});
$('#logout').onclick=()=>{token='';role='';$('#workspace').hidden=true;$('#login').hidden=false;$('#logout').hidden=true;message('Signed out');$('#defects').replaceChildren();$('#classification').textContent='';$('#cases').replaceChildren();};
on('#report',async form=>{await api('defects','POST',formData(form));form.reset();await refresh();message('Defect created');});
const next={open:['in_progress'],in_progress:['resolved'],resolved:['closed','reopened'],closed:['reopened'],reopened:['in_progress']};
async function refresh(){const data=await api('defects?status='+encodeURIComponent($('#filter').value));const container=$('#defects');container.replaceChildren();
 for(const item of data.items){const row=document.createElement('article');row.className='defect';row.dataset.testid='defect-row';const title=document.createElement('strong');title.textContent=item.title;const state=document.createElement('span');state.textContent=item.severity+' / '+item.status;row.append(title,state);
 for(const status of next[item.status]){if(status==='closed'&&role!=='reviewer')continue;const b=document.createElement('button');b.textContent=status.replace('_',' ');b.onclick=async()=>{try{await api('defects/'+item.id,'PATCH',{status,version:item.version});await refresh();message('Status updated');}catch(e){message(e.message);}};row.append(b);}container.append(row);}
}
$('#filter').onchange=()=>refresh().catch(e=>message(e.message));
on('#triage',async form=>{const d=await api('classify','POST',formData(form));$('#classification').textContent=d.category+' — '+d.recommendation;});
on('#design',async form=>{const d=formData(form);const r=await api('design','POST',{field:d.field,min:Number(d.min),max:Number(d.max)});$('#cases').replaceChildren(...r.cases.map(c=>{const li=document.createElement('li');li.textContent=c.scenario+': '+c.expected;return li;}));});
