const fs=require('fs');
const B=JSON.parse(fs.readFileSync(process.argv[3]||__dirname+'/bank.json','utf8'));global.PG=B.mods.map((_,m)=>B.pg.filter(x=>x.m===m).map(x=>[x.q,x.a,...x.w,x.e]));global.ESAI=B.mods.map((_,m)=>B.esai.filter(x=>x.m===m));global.W=B.iv;
const STOP=new Set('yang dan di dari ke dengan untuk adalah dalam pada atau ini itu sebagai berikut kecuali disebut termasuk oleh jika bila apa sebutkan jelaskan serta saudara anda tersebut harus akan dapat'.split(' '));
const w=t=>new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>2&&!STOP.has(x)));
const J=(a,b)=>{let i=0;a.forEach(x=>b.has(x)&&i++);return i/(a.size+b.size-i)};
const pg=PG.flatMap((m,i)=>m.map(r=>({m:i,t:r[0]+' '+r[1]})));
const thr=+process.argv[2]||0.4;
for(let i=0;i<pg.length;i++)for(let j=i+1;j<pg.length;j++){const s=J(w(pg[i].t),w(pg[j].t));if(s>thr)console.log('PG',s.toFixed(2),'|',pg[i].t.slice(0,90),'||',pg[j].t.slice(0,90))}
const es=[...ESAI.flat().map(e=>({k:'ES',t:e.q+' '+e.k.map(x=>x.split('|')[0]).join(' ')})),...W.map(e=>({k:'IV',t:e.q+' '+e.k.map(x=>x.split('|')[0]).join(' ')}))];
for(let i=0;i<es.length;i++)for(let j=i+1;j<es.length;j++){const s=J(w(es[i].t),w(es[j].t));if(s>thr-0.1)console.log(es[i].k+'/'+es[j].k,s.toFixed(2),'|',es[i].t.slice(0,80),'||',es[j].t.slice(0,80))}
console.log('PG total',pg.length,'ES',ESAI.flat().length,'IV',W.length);
