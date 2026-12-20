(async function(){
  const {venues} = await FD.load(); const e=FD.esc; const box=document.getElementById('cmp');
  function render(){
    const items=FD.compareList().map(id=>venues.find(v=>v.id===id)).filter(Boolean);
    if(!items.length){ box.innerHTML='<div class="empty" style="margin-top:24px">No venues selected yet. Tick &ldquo;Compare&rdquo; on up to four venues in <a href="index.html#directory">the guide</a>.</div>'; return; }
    const ns='<span class="np">Not stated</span>';
    const row=(label,f)=>`<tr><th>${label}</th>${items.map(v=>`<td>${f(v)||ns}</td>`).join('')}</tr>`;
    box.innerHTML=`<div class="cmp-wrap" style="margin-top:24px"><table class="cmp"><thead><tr><th style="background:var(--ink)"></th>${items.map(v=>`<td><a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}venue/${v.id}.html">${e(v.name)}</a><div style="font-size:13px;color:#BFB5A5">${e(v.emirate)}</div><button class="rm" type="button" data-rm="${v.id}">Remove</button></td>`).join('')}</tr></thead><tbody>
      ${row('Distinctions',v=>v.distinctions.map(d=>e(d.label)).join('<br>'))}
      ${row('Category',v=>e(v.categories.join(', ')))}
      ${row('Cuisine',v=>e(v.cuisine))}
      ${row('Area',v=>e(v.area))}
      ${row('Hotel or building',v=>e(v.hotel))}
      ${row('Price level',v=>v.price?e(FD.priceText(v)):'')}
      ${row('Licensed',v=>v.emirate==='Sharjah'?'No (Sharjah is dry)':v.licensed===true?'Yes (stated)':'')}
      ${row('Cigars',v=>(v.cigar||v.categories.includes('Cigar lounge'))?'Yes (stated)':'')}
      ${row('Dress code',v=>e(v.dress))}
      ${row('Status',v=>e(v.status))}
      ${row('Website',v=>v.website?`<a href="${e(v.website)}" rel="noopener" target="_blank">Official site</a>`:'')}
      ${row('Sources',v=>v.sources.length+' linked')}
    </tbody></table></div><p style="margin-top:16px"><button class="btn light" type="button" id="clear">Clear comparison</button></p>`;
  }
  box.addEventListener('click',ev=>{ const b=ev.target.closest('[data-rm]'); if(b){ FD.toggleCompare(b.dataset.rm,false); render(); } if(ev.target.id==='clear'){ FD.setCompare([]); render(); } });
  render();
})();
