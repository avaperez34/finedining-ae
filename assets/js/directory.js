(async function(){
  const {venues, meta} = await FD.load();
  const $ = s => document.querySelector(s);
  const P = new URLSearchParams(location.search);
  const NORTH=['Sharjah','Ajman','Umm Al Quwain','Ras Al Khaimah','Fujairah'];
  const PRICES=['$','$$','$$$','$$$$'];
  const split = k => (P.get(k)||'').split(',').filter(Boolean);
  const state={q:P.get('q')||'',em:new Set(split('emirate')),cat:new Set(split('cat')),dist:P.get('dist')||'',cui:P.get('cuisine')||'',price:new Set(split('price')),lic:P.get('licensed')==='1',cig:P.get('cigar')==='1',open:P.get('open')==='1',sort:P.get('sort')||'rec',shown:24};
  const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u2019']/g,"'");
  const cnt = f => venues.filter(f).length;
  // emirate cards
  const cc=$('#em-cards');
  const mini='<svg viewBox="0 0 60 70" fill="none" stroke="#C8A465" stroke-width="1.2"><path d="M8 70V30a22 22 0 0 1 44 0v40"/><path d="M16 70V33a14 14 0 0 1 28 0v37" opacity=".5"/></svg>';
  if(cc){ cc.innerHTML=FD.EMIRATES.map(e=>{const l=venues.filter(v=>v.emirate===e); const s=l.filter(v=>FD.stars(v)>0).length; const c=l.filter(v=>v.categories.includes('Cigar lounge')).length;
      const sub=s?`${s} MICHELIN-starred`:(l.filter(v=>v.distinctions.length).length?`${l.filter(v=>v.distinctions.length).length} with a guide distinction`:'Hotel, beach &amp; mountain tables');
      return `<button class="em" data-e="${e}" type="button">${mini}<b>${l.length}</b><span>${e}</span><small>${sub}${c?` &middot; ${c} cigar lounge${c>1?'s':''}`:''}</small></button>`;}).join('');
    cc.addEventListener('click',e=>{const b=e.target.closest('.em'); if(!b) return; state.em=new Set([b.dataset.e]); sync(); document.getElementById('directory').scrollIntoView({behavior:'smooth'});}); }
  // hero
  const hs=$('#hero-search');
  if(hs){ $('#hero-q').value=state.q; hs.addEventListener('submit',e=>{e.preventDefault(); state.q=$('#hero-q').value.trim(); $('#f-q').value=state.q; sync(); document.getElementById('directory').scrollIntoView({behavior:'smooth'});}); }
  document.querySelectorAll('[data-chip]').forEach(ch=>ch.addEventListener('click',e=>{e.preventDefault(); const i=ch.dataset.chip.indexOf(':'); const k=ch.dataset.chip.slice(0,i), v=ch.dataset.chip.slice(i+1);
    if(k==='dist') state.dist=v; if(k==='cat') state.cat=new Set([v]); if(k==='north') state.em=new Set(NORTH);
    sync(); document.getElementById('directory').scrollIntoView({behavior:'smooth'});}));
  // filter UI
  $('#f-em').innerHTML=FD.EMIRATES.map(e=>`<label><input type="checkbox" value="${e}"> ${e}<small>${cnt(v=>v.emirate===e)}</small></label>`).join('');
  $('#f-cat').innerHTML=FD.CATS.map(c=>`<label><input type="checkbox" value="${FD.esc(c)}"> ${FD.esc(c)}<small>${cnt(v=>v.categories.includes(c))}</small></label>`).join('');
  $('#f-dist').innerHTML='<option value="">Any distinction</option>'+FD.DIST.map(([k,l])=>`<option value="${k}">${FD.esc(l)} (${cnt(v=>FD.distMatch(v,k))})</option>`).join('');
  const cuis={}; venues.forEach(v=>{ if(v.cuisine) cuis[v.cuisine]=(cuis[v.cuisine]||0)+1; });
  $('#f-cui').innerHTML='<option value="">All cuisines</option>'+Object.keys(cuis).sort().map(c=>`<option value="${FD.esc(c)}">${FD.esc(c)} (${cuis[c]})</option>`).join('');
  $('#f-price').innerHTML=PRICES.map(p=>`<label><input type="checkbox" value="${p}"> ${p}<small>${cnt(v=>v.price===p)}</small></label>`).join('')+'<p style="font-size:12px;color:#9A9286;margin:6px 0 0">Price levels as published by the MICHELIN Guide.</p>';
  $('#f-q').value=state.q;
  $('#f-q').addEventListener('input',e=>{state.q=e.target.value; sync(false)});
  const bindSet=(sel,set)=>$(sel).addEventListener('change',e=>{ e.target.checked?state[set].add(e.target.value):state[set].delete(e.target.value); sync(); });
  bindSet('#f-em','em'); bindSet('#f-cat','cat'); bindSet('#f-price','price');
  $('#f-dist').addEventListener('change',e=>{state.dist=e.target.value; sync()});
  $('#f-cui').addEventListener('change',e=>{state.cui=e.target.value; sync()});
  $('#f-lic').addEventListener('change',e=>{state.lic=e.target.checked; sync()});
  $('#f-cig').addEventListener('change',e=>{state.cig=e.target.checked; sync()});
  $('#f-open').addEventListener('change',e=>{state.open=e.target.checked; sync()});
  $('#sort').addEventListener('change',e=>{state.sort=e.target.value; sync()});
  $('#filter-open').addEventListener('click',()=>$('#filters').classList.toggle('open'));
  $('#reset').addEventListener('click',()=>{Object.assign(state,{q:'',em:new Set(),cat:new Set(),dist:'',cui:'',price:new Set(),lic:false,cig:false,open:false,sort:'rec'}); $('#f-q').value=''; if($('#hero-q')) $('#hero-q').value=''; sync();});
  $('#more').addEventListener('click',()=>{state.shown+=24; render()});
  const hayOf = v => v._h || (v._h=norm([v.name,v.emirate,v.area,v.hotel,v.address,v.cuisine,v.categories.join(' '),v.distinctions.map(d=>d.label).join(' '),v.note].join(' ')));
  function filtered(){
    const words=norm(state.q).split(/\s+/).filter(Boolean);
    let l=venues.filter(v=>{
      if(state.em.size && !state.em.has(v.emirate)) return false;
      if(state.cat.size && ![...state.cat].some(c=>v.categories.includes(c))) return false;
      if(state.dist && !FD.distMatch(v,state.dist)) return false;
      if(state.cui && v.cuisine!==state.cui) return false;
      if(state.price.size && !state.price.has(v.price)) return false;
      if(state.lic && v.licensed!==true) return false;
      if(state.cig && !v.cigar && !v.categories.includes('Cigar lounge')) return false;
      if(state.open && v.status!=='Open') return false;
      if(words.length){ const h=hayOf(v); if(!words.every(w=>h.includes(w))) return false; }
      return true; });
    const s=state.sort;
    if(s==='name') l.sort((a,b)=>a.name.localeCompare(b.name));
    else if(s==='price-desc') l.sort((a,b)=>(b.price.length||-1)-(a.price.length||-1)||b.score-a.score);
    else if(s==='price-asc') l.sort((a,b)=>(a.price.length||9)-(b.price.length||9)||b.score-a.score);
    else if(s==='mena') l.sort((a,b)=>(FD.rank50(a)||99)-(FD.rank50(b)||99)||b.score-a.score);
    else if(s==='toques') l.sort((a,b)=>FD.toques(b)-FD.toques(a)||b.score-a.score);
    else if(words.length) l.sort((a,b)=>(norm(b.name).includes(words[0])?1:0)-(norm(a.name).includes(words[0])?1:0)||b.score-a.score);
    else l.sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
    return l;
  }
  function sync(resetShown=true){
    if(resetShown) state.shown=24;
    const q=new URLSearchParams();
    if(state.q) q.set('q',state.q); if(state.em.size) q.set('emirate',[...state.em].join(',')); if(state.cat.size) q.set('cat',[...state.cat].join(','));
    if(state.dist) q.set('dist',state.dist); if(state.cui) q.set('cuisine',state.cui); if(state.price.size) q.set('price',[...state.price].join(','));
    if(state.lic) q.set('licensed','1'); if(state.cig) q.set('cigar','1'); if(state.open) q.set('open','1'); if(state.sort!=='rec') q.set('sort',state.sort);
    history.replaceState(null,'',(q.toString()?'?'+q:location.pathname.split('/').pop()||'index.html')+'#directory');
    render();
  }
  function render(){
    document.querySelectorAll('#f-em input').forEach(i=>i.checked=state.em.has(i.value));
    document.querySelectorAll('#f-cat input').forEach(i=>i.checked=state.cat.has(i.value));
    document.querySelectorAll('#f-price input').forEach(i=>i.checked=state.price.has(i.value));
    $('#f-dist').value=state.dist; $('#f-cui').value=state.cui; $('#f-lic').checked=state.lic; $('#f-cig').checked=state.cig; $('#f-open').checked=state.open; $('#sort').value=state.sort;
    const l=filtered();
    $('#count').innerHTML=`<b>${l.length}</b> ${l.length===1?'venue':'venues'}`;
    const af=[]; if(state.q) af.push(['q',`\u201c${state.q}\u201d`]); state.em.forEach(e=>af.push(['em:'+e,e])); state.cat.forEach(c=>af.push(['cat:'+c,c]));
    if(state.dist) af.push(['dist',(FD.DIST.find(d=>d[0]===state.dist)||[0,state.dist])[1]]); if(state.cui) af.push(['cui',state.cui]); state.price.forEach(p=>af.push(['price:'+p,p]));
    if(state.lic) af.push(['lic','Licensed (stated)']); if(state.cig) af.push(['cig','Cigars available']); if(state.open) af.push(['open','Hide temporarily closed']);
    $('#active').innerHTML=af.map(([k,v])=>`<button class="af" type="button" data-k="${FD.esc(k)}">${FD.esc(v)}</button>`).join('');
    $('#results').innerHTML=l.length? l.slice(0,state.shown).map(FD.card).join('') : '<div class="empty">No venue matches all of these filters. Try removing one.</div>';
    $('#more').style.display=l.length>state.shown?'':'none';
    tray();
  }
  $('#active').addEventListener('click',e=>{const b=e.target.closest('.af'); if(!b) return; const k=b.dataset.k;
    if(k==='q'){state.q=''; $('#f-q').value='';} else if(k.startsWith('em:')) state.em.delete(k.slice(3)); else if(k.startsWith('cat:')) state.cat.delete(k.slice(4)); else if(k==='dist') state.dist=''; else if(k==='cui') state.cui='';
    else if(k.startsWith('price:')) state.price.delete(k.slice(6)); else if(k==='lic') state.lic=false; else if(k==='cig') state.cig=false; else if(k==='open') state.open=false; sync();});
  $('#results').addEventListener('change',e=>{const c=e.target.closest('[data-cmp]'); if(!c) return; if(!FD.toggleCompare(c.dataset.cmp,c.checked)) c.checked=false; tray();});
  function tray(){ const t=$('#tray'); const items=FD.compareList().map(id=>venues.find(v=>v.id===id)).filter(Boolean);
    t.classList.toggle('show',items.length>0);
    t.querySelector('.slots').innerHTML=items.map(v=>`<div class="slot"><span>${FD.esc(v.name)}</span><button type="button" data-rm="${v.id}" aria-label="Remove ${FD.esc(v.name)}">\u00d7</button></div>`).join('');
    t.querySelector('.go').textContent=`Compare ${items.length} \u2192`; }
  $('#tray').addEventListener('click',e=>{const b=e.target.closest('[data-rm]'); if(!b) return; FD.toggleCompare(b.dataset.rm,false); render();});
  render();
})();
