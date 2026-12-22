const {test}=require('node:test'),assert=require('node:assert/strict'),{classify,design}=require('../services/triage-model.cjs');
for(const [label,message] of Object.entries({locator:'selector matched multiple elements',network:'socket connection refused',assertion:'actual value mismatch expected',authorization:'forbidden credentials token expired'}))test(label,()=>assert.equal(classify(message).category,label));
test('unknown text is not classified confidently',()=>assert.equal(classify('banana pear plum').category,'unknown'));
test('boundary cases unique',()=>assert.equal(design('Text',5,5).length,3));
