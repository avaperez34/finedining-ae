(async function(){
  const {venues} = await FD.load(); const e=FD.esc;
  const INFO={
    'Dubai':'The UAE\u2019s dining capital, with the country\u2019s only three-MICHELIN-starred restaurants and most of its 50 Best entries, from DIFC and Downtown to Palm Jumeirah and Jumeirah.',
    'Abu Dhabi':'The capital\u2019s fine dining centres on Al Maryah Island, Saadiyat Island, Emirates Palace and the Corniche, with its own MICHELIN Guide edition.',
    'Sharjah':'The UAE\u2019s cultural capital and a dry emirate: no alcohol is served. Gault&Millau-selected restaurants focus on Emirati heritage, Persian and steakhouse cooking.',
    'Ajman':'A calm coastal emirate where the finest tables sit in beachfront resorts such as Ajman Saray and Al Zorah.',
    'Umm Al Quwain':'Mangroves and lagoons: small, scenic venues rather than formal fine dining.',
    'Ras Al Khaimah':'Desert, mountain and island resorts, including Gault&Millau-rated Farmhouse by Syrco at Al Wadi Desert and restaurants on Al Marjan Island and Jebel Jais.',
    'Fujairah':'The east coast on the Gulf of Oman: beachfront seafood on Al Aqah and relaxed dining on Umbrella Beach.'};
  document.getElementById('em-overview').innerHTML=FD.EMIRATES.map(em=>{
    const l=venues.filter(v=>v.emirate===em).sort((a,b)=>b.score-a.score);
    const by=c=>l.filter(v=>v.categories.includes(c)).length;
    const st=l.filter(v=>FD.stars(v)>0).length, bib=l.filter(v=>FD.has(v,'BIB')).length, tq=l.filter(v=>FD.has(v,'GM')).length;
    return `<div class="panel" style="margin-top:22px"><div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:baseline"><h2 style="margin:0">${e(em)}</h2><a href="index.html?emirate=${encodeURIComponent(em)}#directory">See all ${l.length} &rarr;</a></div>
      <p style="color:var(--muted);max-width:780px">${e(INFO[em])}</p>
      <div class="badges" style="margin-bottom:14px"><span class="bd m">${l.length} venues</span>${st?`<span class="bd">${st} MICHELIN-starred</span>`:''}${bib?`<span class="bd bib">${bib} Bib Gourmand</span>`:''}${tq?`<span class="bd gm">${tq} with G&amp;M toques</span>`:''}${by('Lounge & bar')?`<span class="bd">${by('Lounge & bar')} lounges &amp; bars</span>`:''}${by('Cigar lounge')?`<span class="bd">${by('Cigar lounge')} cigar lounges</span>`:''}${by('Members\u2019 & supper club')?`<span class="bd">${by('Members\u2019 & supper club')} members&rsquo; clubs</span>`:''}</div>
      <div class="grid">${l.slice(0,4).map(FD.card).join('')}</div></div>`; }).join('');
  document.getElementById('em-overview').addEventListener('change',ev=>{const c=ev.target.closest('[data-cmp]'); if(c && !FD.toggleCompare(c.dataset.cmp,c.checked)) c.checked=false;});
})();
