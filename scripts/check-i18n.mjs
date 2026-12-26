import {dictionaries,glossary} from '../src/i18n.js';
const keys=new Set([...Object.keys(dictionaries.zh),...Object.keys(dictionaries.en)]);
let errors=0;
for(const key of keys){
  const zh=dictionaries.zh[key],en=dictionaries.en[key];
  if(typeof zh!=='string'||!zh.trim()||typeof en!=='string'||!en.trim()){console.error('Missing or empty:',key);errors++;continue;}
  const params=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',');
  if(params(zh)!==params(en)){console.error('Placeholder mismatch:',key);errors++;}
}
for(const [key,pair] of Object.entries(glossary))if(!pair?.[0]?.trim()||!pair?.[1]?.trim()){console.error('Glossary:',key);errors++;}
if(errors)process.exitCode=1;else console.log('i18n OK:',keys.size,'symmetric bilingual keys');
