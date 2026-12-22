// Small multinomial Naive Bayes baseline trained on synthetic QA incident examples.
const training={
 locator:['element not found selector timeout locator button','strict mode multiple elements matched locator','stale element detached dom selector'],
 network:['connection reset socket timeout network','http gateway bad gateway service unavailable','dns lookup failed connection refused'],
 assertion:['expected actual assertion mismatch value','assertion failed expected status received','incorrect total expected equals actual'],
 authorization:['unauthorized forbidden access token expired','permission denied role authentication','invalid bearer credentials unauthorized']
};
const words=s=>s.toLowerCase().match(/[a-z]+/g)||[];
const vocab=new Set(Object.values(training).flatMap(a=>a.flatMap(words)));
const models=Object.entries(training).map(([label,rows])=>{const tokens=rows.flatMap(words),counts={};for(const w of tokens)counts[w]=(counts[w]||0)+1;return {label,counts,total:tokens.length};});
function classify(message){
 const tokens=words(message).filter(w=>vocab.has(w));
 if(!tokens.length)return {category:'unknown',confidence:0,recommendation:'Review trace and reproduce manually.'};
 const scores=models.map(m=>({label:m.label,score:tokens.reduce((s,w)=>s+Math.log(((m.counts[w]||0)+1)/(m.total+vocab.size)),0)})).sort((a,b)=>b.score-a.score);
 const confidence=1/scores.reduce((sum,x)=>sum+Math.exp(x.score-scores[0].score),0);
 const category=confidence>=0.55?scores[0].label:'unknown';
 const advice={locator:'Inspect DOM, accessible names and locator uniqueness.',network:'Inspect HTTP trace and service health.',assertion:'Compare expected and actual output against acceptance criteria.',authorization:'Check role, token expiry and authentication.',unknown:'Review trace and reproduce manually.'};
 return {category,confidence:Number(confidence.toFixed(3)),recommendation:advice[category]};
}
function design(field,min,max){return [...new Set([min-1,min,min+1,max-1,max,max+1])].map(length=>({scenario:field+' length '+length,length,expected:length>=min&&length<=max?'accepted':'rejected'}));}
module.exports={classify,design};
