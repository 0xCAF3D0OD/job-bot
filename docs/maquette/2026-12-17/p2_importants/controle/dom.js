// usage: node dom.js jobs.json out.json  (jobs: [file,w,h,label])
const {chromium}=require('playwright');const fs=require('fs');
const jobs=JSON.parse(fs.readFileSync(process.argv[2]));
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const all={};
for(const [f,w,h,label,state] of jobs){const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'});
try{await p.goto('http://localhost:8765/'+f,{waitUntil:'networkidle',timeout:20000});await p.waitForTimeout(250);}catch(e){all[label]=['ERREUR chargement'];await p.close();continue}
const r=await p.evaluate((dark)=>{
 const out=[];const seen=new Set();const add=k=>{if(!seen.has(k)){seen.add(k);out.push(k)}};
 const P=s=>{const m=s&&s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(',').map(x=>parseFloat(x));return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};
 const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
 const bgOf=e=>{let cur=e;let stack=[];while(cur&&cur.nodeType===1){const s=getComputedStyle(cur);if(s.backgroundImage&&s.backgroundImage!=='none'&&!s.backgroundImage.startsWith('linear-gradient(rgba(0, 0, 0, 0)'))return null;const c=P(s.backgroundColor);if(c&&c.a>0){stack.push(c);if(c.a>=.99)break;}cur=cur.parentElement;}
   if(!stack.length)return null;let base=stack.pop();if(base.a<.99)return null;while(stack.length){const c=stack.pop();base={r:c.r*c.a+base.r*(1-c.a),g:c.g*c.a+base.g*(1-c.a),b:c.b*c.a+base.b*(1-c.a),a:1};}return base};
 const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};
 const covered=e=>{const r=e.getBoundingClientRect();const x=Math.min(Math.max(r.left+r.width/2,1),innerWidth-1),y=Math.min(Math.max(r.top+r.height/2,1),innerHeight-1);const t=document.elementFromPoint(x,y);return t&&!(t===e||e.contains(t)||t.contains(e))};
 const paper=e=>e.closest('[data-papier]');
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while(n=walker.nextNode()){const t=n.textContent.trim();if(!t)continue;const e=n.parentElement;if(!e||!vis(e))continue;if(e.closest('[aria-hidden="true"]'))continue;if(covered(e))continue;
   const s=getComputedStyle(e);let op=1,c2=e;while(c2){op*=parseFloat(getComputedStyle(c2).opacity);c2=c2.parentElement}if(op<.95)continue;
   const fg=P(s.color);const bg=bgOf(e);if(!fg||!bg)continue;const l1=L(fg),l2=L(bg);const cr=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
   const fs=parseFloat(s.fontSize),fw=parseInt(s.fontWeight);const large=fs>=24||(fs>=18.66&&fw>=700);
   if(!e.closest('[aria-disabled="true"],[disabled]')&&cr<(large?3:4.5))add('contraste|'+cr.toFixed(2)+' « '+t.slice(0,30)+' »');
   const fam=s.fontFamily.split(',')[0].replace(/["']/g,'').trim();if(!['Figtree','Caveat Brush'].includes(fam))add('police|'+fam+' « '+t.slice(0,20)+' »');
   if(fs<12)add('texte sous 12 px|'+fs+' px « '+t.slice(0,20)+' »');
   if(dark&&!paper(e)&&L(fg)<0.05&&L(bg)<0.05)add('texte sombre sur fond sombre|« '+t.slice(0,30)+' »');
   const r=e.getBoundingClientRect(); if(r.right>innerWidth+1&&s.position!=='fixed'&&!e.closest('[data-defile]'))add('débordement|« '+t.slice(0,30)+' »');
 }
 const phone=innerWidth<500;
 for(const e of document.querySelectorAll('a,button,[role=button],[role=switch],[role=radio],[role=tab],[role=checkbox],[role=link],input,select,textarea')){if(!vis(e)||e.closest('[aria-hidden="true"]')||covered(e))continue;if(e.getAttribute('tabindex')==='-1')continue;{let o=1,c=e;while(c&&c.nodeType===1){o*=parseFloat(getComputedStyle(c).opacity);c=c.parentElement}if(o<.05)continue;}const r=e.getBoundingClientRect();const pa=getComputedStyle(e,'::after');const ah=(pa.content&&pa.content!=='none'&&pa.position==='absolute')?parseFloat(pa.height)||0:0;const aw=ah?parseFloat(pa.width)||0:0;
   const nm=(e.getAttribute('aria-label')||e.textContent.trim()).slice(0,25);
   // zone touchable : l'élément ou son ::before agrandi (data-cible)
   let zr=r;if(['INPUT','TEXTAREA','SELECT'].includes(e.tagName)){const lab=e.closest('label')||e.parentElement;if(lab){const lr=lab.getBoundingClientRect();if(lr.height>=r.height)zr=lr;}}const zh=Math.max(zr.height,ah), zw=Math.max(zr.width,aw);
   if(phone&&zh<44)add('cible téléphone|'+Math.round(zh)+' px « '+nm+' »');
   if(!phone&&(zw<24||zh<24))add('cible ordinateur|'+Math.round(zw)+'×'+Math.round(zh)+' « '+nm+' »');
   const lb=e.getAttribute('aria-labelledby');const name=(e.getAttribute('aria-label')||e.getAttribute('title')||(lb&&document.getElementById(lb)&&document.getElementById(lb).textContent.trim())||e.textContent.trim()||(e.labels&&e.labels.length?'lab':'')||'');
   if(!name)add('sans nom lu|<'+e.tagName.toLowerCase()+(e.getAttribute('role')?' role='+e.getAttribute('role'):'')+'>');}
 if(dark){let clair=0,tot=0;for(let i=1;i<10;i++)for(let j=1;j<10;j++){const st=document.elementsFromPoint(innerWidth*i/10,innerHeight*j/10);const opq=x=>{let o=1,c=x;while(c&&c.nodeType===1){const k=getComputedStyle(c);if(k.visibility==='hidden')return 0;o*=parseFloat(k.opacity);c=c.parentElement}return o};const t=st.find(x=>{const cs=getComputedStyle(x);if(opq(x)<.5)return false;const rr=x.getBoundingClientRect();const c=P(cs.backgroundColor);return !(rr.width>=innerWidth*.9&&rr.height>=innerHeight*.9&&c&&c.a<1&&c.a>0)});if(!t)continue;if(paper(t))continue;const bg=bgOf(t);if(!bg)continue;tot++;if(L(bg)>0.6)clair++}
   if(tot&&clair/tot>0.15)add('fond clair en sombre|'+Math.round(100*clair/tot)+' % de l’écran');}
 return out;},label.includes('Sombre'));
all[label]=r;await p.close();}
fs.writeFileSync(process.argv[3],JSON.stringify(all,null,1));await b.close();})();
