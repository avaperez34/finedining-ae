/* Infinitle assistant v1 - runs entirely in the browser on this site's own JSON data.
   No external requests, no API keys, no cookies, no tracking. */
(function(){
'use strict';
if(window.__infinitle) return; window.__infinitle = true;
var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); };
var STOP = new RegExp('^(?:'+('a an the and or of to in on at near with for from by me my our we i you your it its is are was were be do does did can could would should will '+
 'show find list give get tell want wanna need looking look search any some all which what where who how many much more most less than also please there here have has had '+
 'that this these those one ones kids kid child children son daughter family best top good great nice cheap cheapest affordable budget under below over above '+
 'around about between max maximum min minimum least up upto per year yearly month annual aed usd sar qar bhd omr kwd dollar dollars dirham dirhams '+
 'million thousand rated rating ratings fee fees tuition price prices priced cost costs curriculum curricula language languages teach teaches teaching taught '+
 'school schools project projects development developments community communities property properties real estate new gulf gcc middle east area areas city cities '+
 'country countries type types status handover delivery delivered lowest highest sorted option options recommend suggestions suggest something anything everything stuff things thing').split(' ').join('|')+')$');

/* ---- shared parsing helpers ---- */
var MULT = {k:1e3,thousand:1e3,m:1e6,mn:1e6,million:1e6,b:1e9,billion:1e9};
var CURW = {aed:'AED',dh:'AED',dhs:'AED',dirham:'AED',dirhams:'AED',usd:'USD','us$':'USD','$':'USD',dollar:'USD',dollars:'USD',sar:'SAR',riyal:'SAR',riyals:'SAR',qar:'QAR',bhd:'BHD',bd:'BHD',omr:'OMR',kwd:'KWD'};
/* finds money amounts, e.g. "under AED 60,000", "$1.5m", "below 40k", "between 20k and 40k". Returns {min,max,cur,rest} */
function parseMoney(q){
  var re=/(?:(aed|usd|sar|qar|bhd|omr|kwd|us\$|\$|dhs?)\s*)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|m|mn|million|thousand|billion|b)?\b\s*(aed|usd|dollars?|dirhams?|sar|riyals?|qar|bhd|bd|omr|kwd|dhs?)?/g;
  var m, found=[], rest=q;
  while((m=re.exec(q))){
    var raw=m[2].replace(/,/g,''), val=parseFloat(raw), suf=m[3]&&m[3].toLowerCase(), cur=(m[1]||m[4]||'').toLowerCase();
    if(suf) val*=MULT[suf];
    var isYear = !suf && !cur && /^20[0-4]\d$/.test(raw);
    if(isYear || (!suf && !cur && val<1000) ) continue;
    var before=q.slice(Math.max(0,m.index-24),m.index);
    var dir = /(under|below|less than|up to|upto|max(?:imum)?|at most|within|cheaper than|no more than|<)\s*(?:aed|usd|us\$|\$|sar|qar|\s)*$/.test(before) ? 'max'
            : /(over|above|more than|at least|min(?:imum)?|from|starting|>)\s*(?:aed|usd|us\$|\$|sar|qar|\s)*$/.test(before) ? 'min' : '';
    found.push({val:val,cur:CURW[cur]||'',dir:dir,text:m[0],idx:m.index});
  }
  if(!found.length) return {rest:q};
  var out={cur:'',rest:q};
  found.forEach(function(f){ if(f.cur && !out.cur) out.cur=f.cur; });
  if(found.length>=2 && /between|from .* to|\bto\b|-/.test(q)){
    var a=found[0].val,b=found[1].val; out.min=Math.min(a,b); out.max=Math.max(a,b);
  } else {
    var f=found[0]; if(f.dir==='min') out.min=f.val; else out.max=f.val;
  }
  found.slice(0,2).forEach(function(f){ out.rest=out.rest.replace(f.text,' '); });
  out.rest=out.rest.replace(/\b(under|below|less than|up to|upto|max(?:imum)?|at most|within|cheaper than|no more than|over|above|more than|at least|min(?:imum)?|starting|between)\b/g,' ');
  return out;
}
function take(q, re){ var m=q.match(re); return m ? {hit:m, rest:q.replace(re,' ')} : null; }
function tokens(rest){ return rest.split(/[^a-z0-9\u0600-\u06ff'\-]+/).filter(function(t){ return t && t.length>1 && !STOP.test(t) && !/^(in|and|of|or)$/.test(t); }); }
function stem(t){ return t.replace(/'s$/,'').replace(/ies$/,'y').replace(/s$/,''); }
function wordRe(w){ var b=stem(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); return new RegExp('(?:^|[^a-z0-9])'+b+'(?:s|es|ies|y)?(?![a-z0-9])'); }
function fmtN(n){ return Math.round(n).toLocaleString('en-US'); }

/* ---- UI ---- */
var CSS = [
'.inf-btn{position:fixed;right:18px;bottom:18px;z-index:70;display:flex;align-items:center;gap:8px;height:54px;padding:0 18px 0 8px;border:0;border-radius:999px;background:#fff;color:#1C1633;font:600 14px/1 var(--sans,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif);cursor:pointer;box-shadow:0 6px 24px rgba(28,22,51,.28),0 0 0 2px rgba(255,255,255,.9);transition:transform .15s,bottom .25s}',
'.inf-btn:hover{transform:translateY(-2px)}.inf-btn:focus-visible,.inf-panel button:focus-visible,.inf-panel input:focus-visible,.inf-panel a:focus-visible{outline:3px solid #E5447F;outline-offset:2px}',
'.inf-btn img{width:46px;height:auto;display:block}',
'.inf-spin{display:inline-grid;place-items:center;perspective:180px;flex:none;line-height:0}',
'.inf-spin img{transform-origin:50% 50%;animation:inf-face-spin 5.5s ease-in-out infinite;backface-visibility:visible;will-change:transform}',
'@keyframes inf-face-spin{0%,72%{transform:rotateY(0deg)}94%{transform:rotateY(360deg)}100%{transform:rotateY(360deg)}}',
'@keyframes inf-face-spin-once{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}',
'.inf-btn:hover .inf-spin img,.inf-logo:hover .inf-spin img,.network:hover .inf-spin img,.inf-spin:hover img{animation:inf-face-spin-once 1.2s ease-in-out}',
'.inf-panel{position:fixed;right:18px;bottom:84px;z-index:71;width:392px;max-width:calc(100vw - 20px);height:min(600px,calc(100vh - 110px));display:none;flex-direction:column;background:var(--ivory,#faf8f3);color:var(--ink,#0E1726);border:1px solid rgba(28,22,51,.14);border-radius:18px;box-shadow:0 24px 60px rgba(14,23,38,.35);overflow:hidden;font:400 14px/1.45 var(--sans,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif)}',
'.inf-panel.open{display:flex}',
'.inf-head{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--ink,#0E1726);color:#fff}',
'.inf-head .inf-logo{flex:none;width:52px;height:38px;border-radius:12px;background:#fff;display:grid;place-items:center}.inf-head .inf-logo img{width:42px;display:block}',
'.inf-head b{display:block;font-size:15px;line-height:1.2}.inf-head small{display:block;font-size:11.5px;opacity:.75;line-height:1.25}',
'.inf-head .inf-x{margin-left:auto;background:none;border:0;color:#fff;font-size:26px;line-height:1;cursor:pointer;padding:4px 8px;border-radius:8px}.inf-head .inf-x:hover{background:rgba(255,255,255,.14)}',
'.inf-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}',
'.inf-m{max-width:92%;padding:9px 12px;border-radius:14px;word-wrap:break-word;overflow-wrap:anywhere}',
'.inf-m.bot{align-self:flex-start;background:#fff;border:1px solid var(--line,#e7e2d8);border-top-left-radius:4px}',
'.inf-m.me{align-self:flex-end;background:var(--ink,#0E1726);color:#fff;border-top-right-radius:4px}',
'.inf-m p{margin:0 0 6px}.inf-m p:last-child{margin-bottom:0}',
'.inf-int{display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 8px}.inf-int span{font-size:11.5px;background:#f1ece0;border:1px solid var(--line,#e7e2d8);border-radius:999px;padding:1px 8px;color:#4a4a55}',
'.inf-res{display:block;margin:6px 0 0;padding:8px 10px;border:1px solid var(--line,#e7e2d8);border-radius:10px;background:var(--ivory,#faf8f3);text-decoration:none;color:inherit}',
'.inf-res:hover{border-color:var(--gold,#b08d4c);box-shadow:0 2px 8px rgba(14,23,38,.08)}.inf-res b{display:block;font-size:14px;color:var(--ink,#0E1726)}.inf-res span{display:block;font-size:12.5px;color:#5a6270;margin-top:1px}',
'.inf-all{display:inline-block;margin-top:8px;font-weight:600;color:var(--ink,#0E1726);text-decoration:underline;text-underline-offset:2px}',
'.inf-note{font-size:12.5px;color:#5a6270}',
'.inf-ex{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.inf-ex button{font:inherit;font-size:12.5px;text-align:left;background:#fff;color:var(--ink,#0E1726);border:1px solid var(--gold,#b08d4c);border-radius:999px;padding:5px 11px;cursor:pointer}.inf-ex button:hover{background:var(--ink,#0E1726);color:#fff}',
'.inf-form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line,#e7e2d8);background:#fff}',
'.inf-form input{flex:1;min-width:0;font:inherit;font-size:16px;border:1px solid var(--line,#d9d3c4);border-radius:999px;padding:9px 14px;color:var(--ink,#0E1726);background:#fff}',
'.inf-form button{flex:none;font:inherit;font-weight:700;border:0;border-radius:999px;padding:0 16px;background:linear-gradient(135deg,#6A3DF0,#E5447F 60%,#FF8A3D);color:#fff;cursor:pointer}',
'.inf-foot{padding:5px 12px 8px;text-align:center;font-size:11.5px;color:#7a808c;background:#fff}',
'@media (max-width:640px){.inf-btn{right:12px;bottom:12px;width:56px;height:56px;padding:0;justify-content:center}.inf-btn img{width:42px}.inf-btn .inf-lbl{display:none}',
'.inf-panel{left:8px;right:8px;width:auto;max-width:none;bottom:8px;height:min(78vh,calc(100vh - 24px));height:min(78dvh,calc(100dvh - 24px))}.inf-btn.inf-hide{display:none}}',
'@media (prefers-reduced-motion:reduce){.inf-btn{transition:none}.inf-spin img,.inf-btn:hover .inf-spin img,.inf-logo:hover .inf-spin img,.network:hover .inf-spin img,.inf-spin:hover img{animation:none!important}}'
].join('\n');

function boot(SITE){
  var st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  var btn=document.createElement('button'); btn.type='button'; btn.className='inf-btn'; btn.setAttribute('aria-label','Ask Infinitle, the assistant'); btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls','inf-panel');
  btn.innerHTML='<span class="inf-spin"><img src="assets/img/infinitle-logo.svg" alt="" width="46" height="32"></span><span class="inf-lbl">Ask Infinitle</span>';
  var pan=document.createElement('div'); pan.className='inf-panel'; pan.id='inf-panel'; pan.setAttribute('role','dialog'); pan.setAttribute('aria-label','Infinitle assistant');
  pan.innerHTML='<div class="inf-head"><div class="inf-logo"><span class="inf-spin"><img src="assets/img/infinitle-logo.svg" alt="" width="42" height="29"></span></div><div><b>Infinitle</b><small>'+esc(SITE.tagline)+'</small></div><button type="button" class="inf-x" aria-label="Close assistant">&times;</button></div>'+
   '<div class="inf-log" role="log" aria-live="polite"></div>'+
   '<form class="inf-form" autocomplete="off"><input type="text" name="q" placeholder="'+esc(SITE.placeholder)+'" aria-label="Ask Infinitle a question" maxlength="200"><button type="submit">Ask</button></form>'+
   '<div class="inf-foot">Powered by Infinitle</div>';
  document.body.appendChild(pan); document.body.appendChild(btn);
  document.querySelectorAll('.network img, .site-footer img[src*="infinitle-logo"]').forEach(function(img){
    if(img.closest('.inf-spin')) return;
    var w=document.createElement('span'); w.className='inf-spin';
    img.parentNode.insertBefore(w,img); w.appendChild(img);
  });
  var log=pan.querySelector('.inf-log'), form=pan.querySelector('form'), inp=form.q, data=null, loading=null, started=false;
  function add(cls,html){ var d=document.createElement('div'); d.className='inf-m '+cls; d.innerHTML=html; log.appendChild(d); log.scrollTop=log.scrollHeight; return d; }
  function load(){ if(data) return Promise.resolve(data); if(!loading) loading=fetch(SITE.dataUrl).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ data=SITE.prepare(j); return data; }); return loading; }
  function start(){
    if(started) return; started=true;
    var ex=SITE.examples.map(function(e){ return '<button type="button">'+esc(e)+'</button>'; }).join('');
    add('bot','<p>'+esc(SITE.intro)+'</p><p class="inf-note">Try one of these:</p><div class="inf-ex">'+ex+'</div>');
    load().catch(function(){});
  }
  function open(){ pan.classList.add('open'); btn.setAttribute('aria-expanded','true'); btn.classList.add('inf-hide'); start(); setTimeout(function(){ inp.focus({preventScroll:true}); },30); }
  function close(){ pan.classList.remove('open'); btn.setAttribute('aria-expanded','false'); btn.classList.remove('inf-hide'); btn.focus({preventScroll:true}); }
  btn.addEventListener('click',open);
  pan.querySelector('.inf-x').addEventListener('click',close);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && pan.classList.contains('open')) close(); });
  log.addEventListener('click',function(e){ var b=e.target.closest('.inf-ex button'); if(b) ask(b.textContent); });
  form.addEventListener('submit',function(e){ e.preventDefault(); var q=inp.value.trim(); if(q){ inp.value=''; ask(q); } });
  function ask(q){
    add('me',esc(q));
    var wait=add('bot','<span class="inf-note">Searching the directory…</span>');
    load().then(function(d){
      var r; try{ r=SITE.answer(q,d); }catch(err){ r={html:'<p>Sorry, something went wrong while searching. Please try the filters on the directory page.</p>'}; if(window.console) console.warn('Infinitle',err); }
      wait.innerHTML=r.html; log.scrollTop=log.scrollHeight;
    }).catch(function(){ wait.innerHTML='<p>I could not load the directory data just now. Please try again in a moment.</p>'; });
  }
  /* lift the button above this site's fixed compare bar on small screens */
  var bar=document.querySelector('.compare-bar,.tray');
  if(bar && window.MutationObserver){ var sync=function(){ var up=bar.classList.contains('show') && window.matchMedia('(max-width:640px)').matches; btn.style.bottom= up ? (bar.offsetHeight+28)+'px' : ''; }; new MutationObserver(sync).observe(bar,{attributes:true,attributeFilter:['class']}); window.addEventListener('resize',sync); sync(); }
}
window.__infinitleBoot = boot;
/* ---- FineDining.ae adapter ---- */
(function(){
var EM=[['Abu Dhabi',/\babu\s?dhabi\b|\bauh\b/],['Dubai',/\bdubai\b|\bdxb\b/],['Sharjah',/\bsharjah\b/],['Ras Al Khaimah',/\bras al khaimah\b|\brak\b/],['Ajman',/\bajman\b/],['Umm Al Quwain',/\bumm al quwain\b|\buaq\b/],['Fujairah',/\bfujairah\b/]];
var NORTH=['Sharjah','Ajman','Umm Al Quwain','Ras Al Khaimah','Fujairah'];
var CAT=[['Cigar lounge',/\bcigars?( (lounges?|bars?|rooms?|clubs?))?\b|\bhumidors?\b|\bcohiba\b|\bcuban\b/g],['Members\u2019 & supper club',/\bmembers'?( only)? clubs?\b|\bmembers?'?\b|\bmembership\b|\bprivate club\b|\bsupper club\b|\bmembers'? clubs?\b/],
 ['Rooftop & beach club',/\b(rooftops?|beach ?clubs?|beach|beachfront|pool ?clubs?)( (bars?|lounges?|restaurants?|dining))?\b|\bsky ?(bars?|lounges?)\b/g],['Lounge & bar',/\blounges?\b|\bbars?\b|\bcocktails?\b|\bspeakeas(y|ies)\b|\bmixolog\w*\b|\blistening bar\b/],
 ['Bistro & casual gourmet',/\bbistros?\b|\bcasual\b|\bbib gourmand\b/],['Fine dining',/\bfine[- ]dining\b|\btasting menus?\b|\bgastronom\w*\b/]];
var DIST=[['bars50',/\b(50|fifty) ?best bars?\b|\bworld'?s best bars?\b/,'The 50 Best Bars'],['star3',/\b(three|3)[- ]?(michelin )?stars?\b/,'Three MICHELIN Stars'],['star2',/\b(two|2)[- ]?(michelin )?stars?\b/,'Two MICHELIN Stars'],['star1',/\b(one|1)[- ]?(michelin )?stars?\b/,'One MICHELIN Star'],
 ['starred',/\bmichelin[- ]?starr?ed\b|\bstarr?ed\b|\bmichelin stars?\b|\bstars?\b/,'MICHELIN-starred'],['bib',/\bbib( gourmand)?\b/,'Bib Gourmand'],['fifty',/\b(50|fifty) ?best( restaurants?)?\b/,'MENA\u2019s 50 Best Restaurants'],
 ['gm',/\btoques?\b|\btoqued\b/,'Gault&Millau toque'],['gmany',/\bgault( ?(&|and)? ?millau)?\b|\bmillau\b|\bg ?& ?m\b/,'Gault&Millau (toque or selected)'],['michelin',/\bmichelin\b/,'In the MICHELIN Guide']];
function cuisineWords(D){ if(D._cw) return D._cw; var m={}; D.venues.forEach(function(v){ (v.cuisine||'').toLowerCase().split(/[^a-z\u00e0-\u00ff]+/).forEach(function(w){ if(w.length>3 && !/^(cuisine|modern|contemporary|traditional|style|food|grill|grills|house|menu|tasting|bakery|cafe)$/.test(w)) m[w]=1; }); }); D._cw=Object.keys(m); return D._cw; }
var CUI_SYN={sushi:'japanese',omakase:'japanese',yakitori:'japanese',kaiseki:'japanese',steak:'steakhouse',steaks:'steakhouse',steakhouse:'steakhouse',fish:'seafood',arabic:'middle',emirati:'emirati',lebanese:'lebanese',levantine:'levantine',curry:'indian',pasta:'italian',pizza:'pizzeria',dim:'chinese',cantonese:'chinese'};
function prepare(j){ j.venues.forEach(function(v){ v._h=(v.name+' '+(v.area||'')+' '+(v.hotel||'')+' '+(v.address||'')+' '+(v.cuisine||'')+' '+v.emirate).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }); return j; }
function dm(v,k){ var s=0; v.distinctions.forEach(function(d){ if(d.type==='MICHELIN') s={'Three MICHELIN Stars':3,'Two MICHELIN Stars':2,'One MICHELIN Star':1}[d.label]||0; });
  var has=function(t){ return v.distinctions.some(function(d){return d.type===t;}); };
  return k==='star3'?s===3:k==='star2'?s===2:k==='star1'?s===1:k==='starred'?s>0:k==='bib'?has('BIB'):k==='fifty'?has('50BEST'):k==='bars50'?has('50BARS'):k==='gm'?has('GM'):k==='gmany'?(has('GM')||has('GM_SEL')):k==='michelin'?(s>0||has('BIB')||has('SELECTED')):true; }
function answer(raw,D){
  var q=' '+raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u201c\u201d"?!.]/g,' ').replace(/[\u2019]/g,"'").replace(/\s+/g,' ')+' ';
  if(/^\s*(hi|hello|hey|salam|marhaba|thanks|thank you)\W*\s*$/.test(q)) return {html:'<p>Hello! Ask me about the UAE\u2019s finest restaurants, lounges and cigar lounges, for example by emirate, area, cuisine or distinction.</p>'+exHtml()};
  var chips=[], f={em:[],cats:[],dist:'',cui:[],price:'',lic:false,cig:false}, rest=q, t;
  if(/\bnorthern emirates?\b/.test(rest)){ f.em=NORTH.slice(); rest=rest.replace(/\bnorthern emirates?\b/,' '); chips.push('Northern Emirates'); }
  EM.forEach(function(e){ if(e[1].test(rest)){ f.em.push(e[0]); rest=rest.replace(e[1],' '); } });
  if(f.em.length && chips.indexOf('Northern Emirates')<0) chips.push(f.em.join(' / '));
  DIST.some(function(d){ if(d[1].test(rest)){ f.dist=d[0]; rest=rest.replace(d[1],' '); chips.push(d[2]); return true; } return false; });
  rest=rest.replace(/\bmichelin\b|\bgault\b|\bmillau\b|\bguide\b/g,' ');
  if(/\b(licensed|alcohol|wine|wines|drinks|sommelier|champagne)\b/.test(rest)){ f.lic=true; rest=rest.replace(/\b(licensed|alcohol|wine list|wines?|drinks|sommelier|champagne)\b/g,' '); chips.push('Licensed (stated)'); }
  CAT.forEach(function(c){ if(c[1].test(rest)){ if(c[0]==='Cigar lounge') f.cig=true; else f.cats.push(c[0]); rest=rest.replace(c[1],' '); } });
  if(f.cig) chips.push('Cigars'); if(f.cats.length) chips.push(f.cats.join(' or '));
  if(/\b(cheap|cheapest|affordable|budget|value|inexpensive)\b/.test(rest)){ f.price='low'; chips.push('Lower price levels ($\u2013$$)'); }
  else if(/\b(expensive|luxur\w*|splurge|lavish|priciest|high[- ]end)\b/.test(rest)){ f.price='high'; chips.push('Top price level ($$$$)'); }
  rest=rest.replace(/\b(cheap|cheapest|affordable|budget|value|inexpensive|expensive|luxur\w*|splurge|lavish|priciest|high[- ]end)\b/g,' ');
  var cw=cuisineWords(D);
  rest.split(/[^a-z']+/).forEach(function(w){ var k=CUI_SYN[w]||w; if(k.length>3 && cw.indexOf(k)>=0 && f.cui.indexOf(k)<0){ f.cui.push(k); rest=rest.replace(new RegExp('\\b'+w+'\\b'),' '); } });
  if(f.cui.length) chips.push('Cuisine: '+f.cui.join(', '));
  var toks=tokens(rest).filter(function(w){ return !/^(restaurants?|places?|venues?|spots?|dinner|lunch|eat|eating|dining|dine|table|tables|book|booking|reservation|night|evening|uae|emirate|emirates|fine|finest|food|cuisine|go|smoke|smoking|open|club|clubs|private|serve|serves|serving|where|recommend)$/.test(w); });
  var structured=f.em.length||f.cats.length||f.dist||f.cui.length||f.price||f.lic||f.cig;
  if(!structured && !toks.length) return {html:'<p>I can search this guide by emirate, area, hotel, cuisine, category (restaurants, lounges, cigar lounges, members\u2019 clubs, rooftop and beach clubs) and distinction (MICHELIN, Gault&amp;Millau, 50 Best).</p>'+exHtml()};
  var shjLic = f.lic && f.em.length===1 && f.em[0]==='Sharjah';
  if(shjLic) return {html:intHtml(chips)+'<p>Sharjah is a dry emirate, so no venue there serves alcohol. I can show you Sharjah\u2019s Gault&amp;Millau-selected restaurants instead.</p><a class="inf-all" href="index.html?emirate=Sharjah#directory">See Sharjah venues &rarr;</a>'};
  var pool=D.venues.filter(function(v){
    if(f.em.length && f.em.indexOf(v.emirate)<0) return false;
    if(f.cats.length && !f.cats.some(function(c){ return v.categories.indexOf(c)>=0; })) return false;
    if(f.cig && !(v.cigar || v.categories.indexOf('Cigar lounge')>=0)) return false;
    if(f.dist && !dm(v,f.dist)) return false;
    if(f.cui.length && !f.cui.some(function(c){ return (v.cuisine||'').toLowerCase().indexOf(c)>=0; })) return false;
    if(f.price==='low' && !(v.price==='$'||v.price==='$$')) return false;
    if(f.price==='high' && v.price!=='$$$$') return false;
    if(f.lic && v.licensed!==true) return false;
    return true; });
  var used=[], ignored=[];
  toks.forEach(function(w){ var re=wordRe(w); var next=pool.filter(function(v){ return re.test(v._h); }); if(next.length){ pool=next; used.push(w); } else ignored.push(w); });
  if(toks.length && !used.length && !structured) return {html:'<p>I couldn\u2019t find a venue matching &ldquo;'+esc(raw)+'&rdquo; in this guide. Try an emirate, an area such as DIFC or Palm Jumeirah, a cuisine or a venue name.</p><a class="inf-all" href="index.html#directory">Open the guide&rsquo;s filters &rarr;</a>'};
  if(used.length) chips.push('Name, hotel or area: '+used.join(', '));
  if(!pool.length){ var msg='<p>I couldn\u2019t find any venue in this guide that matches all of that. Try fewer conditions, or use the filters.</p>'; if(ignored.length) msg+='<p class="inf-note">I didn\u2019t recognise: '+esc(ignored.join(', '))+'.</p>'; return {html:intHtml(chips)+msg+'<a class="inf-all" href="index.html#directory">Open the guide&rsquo;s filters &rarr;</a>'}; }
  pool=pool.slice().sort(function(a,b){ return b.score-a.score || (a.name<b.name?-1:1); });
  var n=pool.length, html=intHtml(chips)+'<p>I found <b>'+n+'</b> venue'+(n>1?'s':'')+' in the guide'+(n>5?'. Here are the 5 most recognised:':':')+'</p>';
  pool.slice(0,5).forEach(function(v){ var d=v.distinctions[0]; var bits=[[v.hotel,v.area,v.emirate].filter(function(x,i,a){return x&&a.indexOf(x)===i;}).slice(0,2).join(', '), d?d.label:v.categories[0], v.cuisine, v.price];
    if(v.status!=='Open') bits.push('temporarily closed');
    html+='<a class="inf-res" href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'venue/'+encodeURIComponent(v.id)+'.html"><b>'+esc(v.name)+'</b><span>'+esc(bits.filter(Boolean).join(' \u00b7 '))+'</span></a>'; });
  var link=seeAll(f,used); if(link) html+='<a class="inf-all" href="'+esc(link)+'">See all '+n+' in the guide &rarr;</a>';
  var notes=[]; if(f.lic) notes.push('\u201cLicensed\u201d is shown only where a venue or guide states it; alcohol is served to guests 21+ in licensed venues only.');
  if(f.cig) notes.push('Cigars are listed only where a source says so.');
  if(ignored.length) notes.push('I didn\u2019t use: '+esc(ignored.join(', '))+'.');
  if(notes.length) html+='<p class="inf-note" style="margin-top:8px">'+notes.join(' ')+'</p>';
  return {html:html};
}
function seeAll(f,used){
  if(f.cui.length||f.price) return '';
  var p=new URLSearchParams(); if(f.em.length) p.set('emirate',f.em.join(',')); var cats=f.cats.slice(); if(f.cig) cats.push('Cigar lounge'); if(cats.length) p.set('cat',cats.join(','));
  if(f.dist==='gmany') return ''; if(f.dist) p.set('dist',f.dist==='bars50'?'bars':f.dist); if(f.lic) p.set('licensed','1'); if(used.length) p.set('q',used.join(' '));
  var s=p.toString(); return s?('index.html?'+s+'#directory'):'';
}
function intHtml(c){ return c.length? '<div class="inf-int">'+c.map(function(x){return '<span>'+esc(x)+'</span>';}).join('')+'</div>' : ''; }
function exHtml(){ return '<div class="inf-ex">'+SITE.examples.map(function(e){return '<button type="button">'+esc(e)+'</button>';}).join('')+'</div>'; }
var SITE={
  tagline:'Middle East answer engine \u00b7 fine dining',
  placeholder:'Ask about the UAE\u2019s finest tables\u2026',
  intro:'Hi, I\u2019m Infinitle, the Middle East\u2019s answer engine and part of the Infinitle network. Ask me about the UAE\u2019s finest restaurants, lounges and cigar bars and I\u2019ll find matches from our sourced guide.',
  examples:['MICHELIN-starred restaurants in Dubai','Cigar lounges in Abu Dhabi','Japanese in DIFC','Fine dining in Ras Al Khaimah'],
  dataUrl:'data/venues.json', prepare:prepare, answer:answer
};
function go(){ window.__infinitleBoot(SITE); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else go();
})();

})();
