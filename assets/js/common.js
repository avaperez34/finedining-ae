/* FineDining.ae shared helpers */
const FD = (() => {
  let cache = null;
  const EMIRATES = ['Dubai','Abu Dhabi','Sharjah','Ajman','Umm Al Quwain','Ras Al Khaimah','Fujairah'];
  const CATS = ['Fine dining','Bistro & casual gourmet','Lounge & bar','Cigar lounge','Members\u2019 & supper club','Rooftop & beach club'];
  const DIST = [['star3','Three MICHELIN Stars'],['star2','Two MICHELIN Stars'],['star1','One MICHELIN Star'],['starred','Any MICHELIN Star'],['bib','MICHELIN Bib Gourmand'],['michelin','In the MICHELIN Guide'],['fifty','MENA\u2019s 50 Best Restaurants'],['bars','The 50 Best Bars'],['gm','Gault&Millau toque'],['gm3','Gault&Millau 3+ toques']];
  async function load(){
    if(cache) return cache;
    const r = await fetch('/data/venues.json',{cache:'no-cache'});
    cache = await r.json();
    return cache;
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&','<':'<','>':'>','"':'"',"'":'&#39;'}[c]));
  const stars = v => { const d=v.distinctions.find(x=>x.type==='MICHELIN'); return d? ({'Three MICHELIN Stars':3,'Two MICHELIN Stars':2,'One MICHELIN Star':1}[d.label]||0) : 0; };
  const has = (v,t) => v.distinctions.some(d=>d.type===t);
  const toques = v => { const d=v.distinctions.find(x=>x.type==='GM'); return d? d.toques : 0; };
  const rank50 = v => { const d=v.distinctions.find(x=>x.type==='50BEST'); return d? d.rank : 0; };
  function distMatch(v,k){
    const s=stars(v);
    return k==='star3'? s===3 : k==='star2'? s===2 : k==='star1'? s===1 : k==='starred'? s>0 : k==='bib'? has(v,'BIB') : k==='michelin'? (s>0||has(v,'BIB')||has(v,'SELECTED')) :
      k==='fifty'? has(v,'50BEST') : k==='bars'? has(v,'50BARS') : k==='gm'? has(v,'GM') : k==='gm3'? toques(v)>=3 : false;
  }
  const starIcons = n => '<span class="st" aria-hidden="true">'+'\u2726'.repeat(n)+'</span>';
  function badges(v,max=4){
    const out=[]; const s=stars(v);
    if(s) out.push(`<span class="bd m" title="MICHELIN Guide 2026">${starIcons(s)} ${s} MICHELIN Star${s>1?'s':''}</span>`);
    if(has(v,'BIB')) out.push('<span class="bd bib" title="MICHELIN Guide 2026">Bib Gourmand</span>');
    const r=rank50(v); if(r) out.push(`<span class="bd fifty" title="MENA's 50 Best Restaurants 2026">MENA 50 Best No.${r}</span>`);
    const b=v.distinctions.find(x=>x.type==='50BARS'); if(b) out.push(`<span class="bd fifty" title="The 50 Best Bars 2026">${b.rank?'50 Best Bars No.'+b.rank:'50 Best Bars award'}</span>`);
    const t=toques(v); if(t) out.push(`<span class="bd gm" title="Gault&Millau UAE 2026">${t} toque${t>1?'s':''} G&M</span>`);
    if(!s && !has(v,'BIB') && has(v,'SELECTED')) out.push('<span class="bd" title="MICHELIN Guide 2026">MICHELIN Guide</span>');
    if(has(v,'GM_SEL')) out.push('<span class="bd gm">G&M selected</span>');
    if(has(v,'PRESS') && out.length<2) out.push('<span class="bd">Time Out 2026 pick</span>');
    return out.slice(0,max).join('');
  }
  const priceText = v => v.price ? `${v.price}${v.price_label?' \u00b7 '+v.price_label:''}` : '';
  function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
  // deterministic art-deco artwork per venue (no third-party imagery)
  function art(v, w=400, ht=120){
    const h=hash(v.id); const n=3+(h%4); const id='g'+(h%100000);
    const hue=[[34,30],[28,22],[40,26],[20,18],[44,34]][h%5];
    let shapes=''; const span=w/(n+1);
    for(let i=0;i<n;i++){
      const cx=span*(i+1)+((h>>>(i*3))%20)-10, aw=26+((h>>>(i*2+3))%22), top=24+((h>>>(i+5))%40);
      shapes+=`<path d="M${cx-aw/2} ${ht}V${top+aw/2}a${aw/2} ${aw/2} 0 0 1 ${aw} 0V${ht}" fill="rgba(200,164,101,.05)" stroke="rgba(200,164,101,.55)" stroke-width="1"/>`;
      if((h>>>(i+9))&1) shapes+=`<path d="M${cx-aw/2+6} ${ht}V${top+aw/2+4}a${aw/2-6} ${aw/2-6} 0 0 1 ${aw-12} 0V${ht}" fill="none" stroke="rgba(233,216,180,.28)" stroke-width=".8"/>`;
    }
    const fx=40+(h%(w-80)), fr=46+(h%30); let fan='';
    for(let k=0;k<9;k++){ const a=Math.PI*(k/8); fan+=`<path d="M${fx} ${ht} L${(fx+Math.cos(a)*fr).toFixed(1)} ${(ht-Math.sin(a)*fr).toFixed(1)}" stroke="rgba(200,164,101,.18)" stroke-width=".8"/>`; }
    return `<svg viewBox="0 0 ${w} ${ht}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue[0]},18%,9%)"/><stop offset="1" stop-color="hsl(${hue[0]},${hue[1]}%,17%)"/></linearGradient></defs><rect width="${w}" height="${ht}" fill="url(#${id})"/>${fan}<circle cx="${fx}" cy="${ht}" r="${fr}" fill="none" stroke="rgba(200,164,101,.25)"/>${shapes}<path d="M0 ${ht-.5}H${w}" stroke="rgba(200,164,101,.6)"/></svg>`;
  }
  const locText = v => [v.hotel, v.area].filter((x,i,a)=>x && a.indexOf(x)===i).join(' \u00b7 ');
  function card(v){
    const inCmp=compareList().includes(v.id);
    const cats=v.categories.filter(c=>c!=='Fine dining'||v.categories.length===1);
    return `<article class="card">
      <a class="art" href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}venue/${v.id}.html" aria-label="${esc(v.name)}">${art(v)}<span class="em-tag">${esc(v.emirate)}</span>${v.price?`<span class="price" title="Price level per the MICHELIN Guide">${esc(v.price)}</span>`:''}</a>
      <div class="body"><h3><a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}venue/${v.id}.html">${esc(v.name)}</a></h3>
      <div class="loc">${esc(locText(v))||'<span class="np">Location in sources</span>'}</div>
      <div class="entity-link">${v.website&&!/instagram\.com|facebook\.com/.test(v.website)?`<a href="${esc(v.website)}" target="_blank" rel="noopener">Official website ↗</a>`:v.website?`<span class="np">No verified website</span> · <a href="${esc(v.website)}" target="_blank" rel="noopener">Official ${/instagram\.com/.test(v.website)?'Instagram':'Facebook'} ↗</a>`:'<span class="np">No verified website</span>'}</div>
      ${v.cuisine?`<div class="cu">${esc(v.cuisine)}</div>`:''}
      <div class="badges">${badges(v,3)}</div>
      <div class="tags">${cats.map(c=>`<span class="tag">${esc(c)}</span>`).join('')}${v.cigar?'<span class="tag">Cigars</span>':''}${v.status!=='Open'?'<span class="tag" style="color:#9A5B1E">Temporarily closed</span>':''}</div></div>
      <div class="foot"><label class="cmp-toggle"><input type="checkbox" data-cmp="${v.id}" ${inCmp?'checked':''}> Compare</label><a class="more" href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}venue/${v.id}.html">Details \u2192</a></div>
    </article>`;
  }
  function compareList(){ try{return JSON.parse(localStorage.getItem('fd-compare')||'[]')}catch(e){return []} }
  function setCompare(l){ try{localStorage.setItem('fd-compare', JSON.stringify(l.slice(0,4)));}catch(e){} updateNavCount(); }
  function toggleCompare(id,on){
    let l=compareList();
    if(on){ if(!l.includes(id)){ if(l.length>=4){ alert('You can compare up to 4 venues. Remove one first.'); return false;} l.push(id);} }
    else l=l.filter(x=>x!==id);
    setCompare(l); return true;
  }
  function updateNavCount(){ const n=compareList().length; document.querySelectorAll('[data-cmp-count]').forEach(e=>{e.textContent=n; e.style.display=n?'':'none'}); }
  function menu(){ const b=document.querySelector('.menu-btn'), n=document.querySelector('.nav'); if(b&&n) b.addEventListener('click',()=>{n.classList.toggle('open'); b.setAttribute('aria-expanded',n.classList.contains('open'));}); updateNavCount(); }
  document.addEventListener('DOMContentLoaded', menu);
  return {load,esc,stars,has,toques,rank50,distMatch,badges,priceText,art,card,locText,compareList,setCompare,toggleCompare,updateNavCount,EMIRATES,CATS,DIST};
})();
(function(){var s=document.createElement('script');s.src='/assets/js/infinitle.js';s.defer=true;document.head.appendChild(s);})();
/* inf-legal-nav */
(function(){
  function mount(){
    if (document.querySelector('.inf-legal')) return;
    var net = document.querySelector('nav.inf-net');
    if (!net) return;
    var ar = /^ar\b/i.test(document.documentElement.lang || '');
    var nav = document.createElement('nav');
    nav.className = 'inf-legal';
    nav.setAttribute('aria-label', ar ? 'قانوني' : 'Legal');
    nav.innerHTML = ar
      ? '<a href="privacy.html">الخصوصية</a><span aria-hidden="true"> · </span><a href="contact.html">اتصل بنا</a>'
      : '<a href="privacy.html">Privacy</a><span aria-hidden="true"> · </span><a href="contact.html">Contact</a>';
    net.insertAdjacentElement('afterend', nav);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
