// Crée data/culture.js, data/carte.js et flags/.
// Avant : npm i --no-save sharp world-countries world-atlas topojson-client topojson-simplify topojson-server d3-geo flag-icons
import fs from 'fs';import sharp from 'sharp';import {createRequire} from 'module';const q=createRequire(import.meta.url);
const R=new URL('../../',import.meta.url).pathname;const {CAP,NOMS,FACILE}=await import(R+'tools/culture/pays.mjs');const {SERIES}=await import(R+'tools/culture/mesures.mjs');
const W=q('world-countries'),A=q('world-atlas/countries-50m.json'),t=q('topojson-client'),ts=q('topojson-simplify'),tv=q('topojson-server');const d3=await import('d3-geo');
const cap=Object.fromEntries(CAP.split(',').map(s=>s.split(':')));
const REG=c=>c.region==='Americas'?'am':c.region==='Europe'?'eu':c.region==='Africa'?'af':c.region==='Asia'?'as':'oc';
const un=W.filter(c=>c.unMember&&c.independent);
const pays=un.map(c=>({c:c.cca2,n:NOMS[c.cca2]||c.translations.fra.common,r:REG(c),k:cap[c.cca2]||0,a:Math.round(c.area),f:FACILE.includes(c.cca2)?1:0}));
// recoupement des capitales avec la source anglaise
const norm=s=>s.normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase();console.log('à relire :',un.filter(c=>cap[c.cca2]&&norm(cap[c.cca2]).slice(0,3)!==norm(c.capital[0]).slice(0,3)).map(c=>c.cca2+' '+cap[c.cca2]+'='+c.capital[0]).join(', '));console.log('sans capitale posée :',un.filter(c=>!cap[c.cca2]).map(c=>c.cca2).join(' '),Object.keys(cap).filter(k=>!un.some(c=>c.cca2===k)));
// ---- carte
const id2=Object.fromEntries(W.map(c=>[c.ccn3,c.cca2]));let F=t.feature(A,A.objects.countries).features.filter(f=>f.properties.name!=='Antarctica');
const by=n=>F.find(f=>f.properties.name===n),polys=f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates,setp=(f,p)=>{f.geometry={type:'MultiPolygon',coordinates:p}};
const has=(p,pt)=>d3.geoContains({type:'Polygon',coordinates:p},pt);
{const ru=by('Russia'),ua=by('Ukraine'),P=polys(ru),cr=P.filter(p=>has(p,[34.1,44.95]));console.log('Crimée polygones',cr.length,cr[0]?.[0].length);if(cr[0][0].length<500){setp(ru,P.filter(p=>!cr.includes(p)));setp(ua,[...polys(ua),...cr])}}
for(const [a,b] of [['Somaliland','Somalia'],['N. Cyprus','Cyprus'],]){const x=by(a),y=by(b);setp(y,[...polys(y),...polys(x)]);F=F.filter(f=>f!==x)}
{const m=by('Morocco'),w=by('W. Sahara');const L=27.667,clip=(ring,up)=>{const o=[];for(let i=0;i<ring.length-1;i++){const a=ring[i],b=ring[i+1],ia=up?a[1]>=L:a[1]<=L,ib=up?b[1]>=L:b[1]<=L;if(ia)o.push(a);if(ia!==ib){const k=(L-a[1])/(b[1]-a[1]);o.push([a[0]+k*(b[0]-a[0]),L])}}if(o.length)o.push(o[0]);return o};const P=polys(m);const N=P.map(p=>[clip(p[0],true)]).filter(p=>p[0].length>3),S=P.map(p=>[clip(p[0],false)]).filter(p=>p[0].length>3);setp(m,N);if(w)setp(w,[...polys(w),...S]);console.log('Sahara',!!w)}
F.forEach(f=>{f.properties={c:id2[f.id]||'',n:f.properties.name}});
let T=tv.topology({w:{type:'FeatureCollection',features:F}},2e5);T=ts.presimplify(T,ts.sphericalTriangleArea);T=ts.simplify(T,2.2e-6);T=ts.filter(T,ts.filterAttached(T,x=>true)&&ts.filterWeight(T,1.2e-6,ts.sphericalRingArea));
const G=t.feature(T,T.objects.w).features,proj=d3.geoNaturalEarth1().fitExtent([[0,0],[2000,1000]],{type:'Sphere'}),path=d3.geoPath(proj);path.digits?.(1);
const map=[];for(const f of G){if(!f.geometry)continue;const d=path(f);if(!d)continue;const big=polys(f).map(p=>({type:'Polygon',coordinates:p})).sort((a,b)=>path.area(b)-path.area(a))[0];const b=path.bounds(big),ce=path.centroid(big);const p=pays.find(x=>x.c===f.properties.c);const loc=W.find(c=>c.cca2===f.properties.c);map.push({c:p?p.c:'',n:p?p.n:(loc?.translations.fra?.common||f.properties.n),p:d,x:Math.round(ce[0]),y:Math.round(ce[1]),z:Math.round(Math.max(b[1][0]-b[0][0],b[1][1]-b[0][1])*10)/10})}
console.log('carte',map.length,'pays ONU absents:',pays.filter(p=>!map.some(m=>m.c===p.c)).map(p=>p.c).join(' '));
const lines=f=>fs.readFileSync(R+'tools/culture/'+f,'utf8').trim().split('\n').map(l=>l.split('|'));
const Q=lines('questions.txt').map(([t,d,...r])=>[t,+d,...r]),V=lines('vraifaux.txt').map(([v,...r])=>[v==='V'?1:0,...r]),D=lines('dates.txt').map(([y,n])=>[+y,n]);
for(const x of Q){if(x.length!==8||new Set(x.slice(3,7)).size!==4)throw Error(x.join('|'))}if(new Set(Q.map(x=>x[2])).size!==Q.length)throw Error('question en double');
fs.writeFileSync(R+'data/culture.js','// Fichier généré par tools/culture/build.mjs — ne pas modifier à la main.\nexport const QUESTIONS = [\n'+Q.map(x=>JSON.stringify(x)).join(',\n')+'\n];\nexport const VF = [\n'+V.map(x=>JSON.stringify(x)).join(',\n')+'\n];\nexport const DATES = [\n'+D.map(x=>JSON.stringify(x)).join(',\n')+'\n];\nexport const PAYS = [\n'+pays.map(x=>JSON.stringify(x)).join(',\n')+'\n];\nexport const SERIES = '+JSON.stringify(SERIES)+';\n');
fs.writeFileSync(R+'data/carte.js','// Carte : Natural Earth (domaine public), projection Natural Earth. Généré.\nexport const CARTE = [\n'+map.map(x=>JSON.stringify(x)).join(',\n')+'\n];\n');
for(const p of pays){const s=fs.readFileSync(R+'node_modules/flag-icons/flags/4x3/'+p.c.toLowerCase()+'.svg');await sharp(s,{density:110}).resize(480,360,{fit:'fill'}).webp({quality:82}).toFile(R+'flags/'+p.c.toLowerCase()+'.webp')}
