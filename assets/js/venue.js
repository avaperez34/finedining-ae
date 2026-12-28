(async function(){
  const {venues} = await FD.load();
  const id=(window.__DETAIL_ID__||new URLSearchParams(location.search).get('id')||(location.pathname.match(/\/venue\/([^\/]+)\.html$/)||[])[1]);
  const v=venues.find(x=>x.id===id);
  const root=document.getElementById('venue'); const e=FD.esc;
  if(!v){ root.innerHTML='<section class="block"><div class="container"><h1>Venue not found</h1><p><a href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'index.html#directory">Back to the guide</a></p></div></section>'; return; }
  document.title=`${v.name}, ${v.emirate} | FineDining.ae`;
  const desc=`${v.name} in ${[v.area,v.emirate].filter(Boolean).join(', ')}: ${v.distinctions.map(d=>d.label).join('; ')||v.categories.join(', ')}. Details and sources on FineDining.ae.`;
  document.querySelector('meta[name=description]').setAttribute('content',desc);
  const link=(u,t)=>u?`<a href="${e(u)}" rel="noopener" target="_blank">${e(t||u.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))}</a>`:'';
  const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(x){return u}};
  const src=u=>u?` <small>(<a href="${e(u)}" rel="noopener" target="_blank">source</a>)</small>`:'';
  const ns='<span class="np">Not stated by our sources</span>';
  const lic = v.emirate==='Sharjah' ? `Not served: Sharjah is a dry emirate${src(v.licensed_src)}` : v.licensed===true ? `Yes, licensed venue (guests 21+)${src(v.licensed_src)}` : ns;
  const cig = (v.cigar||v.categories.includes('Cigar lounge')) ? `Yes${src(v.cigar_src)}` : ns;
  const rows=[['Emirate',e(v.emirate)],['Area',v.area?e(v.area):ns],['Hotel or building',v.hotel?e(v.hotel):ns],['Address',v.address?e(v.address):ns],['Category',e(v.categories.join(', '))],['Cuisine',v.cuisine?e(v.cuisine):ns],
    ['Price level',v.price?`${e(FD.priceText(v))}${src(v.price_src)}`:ns],['Licensed',lic],['Cigars',cig],['Dress code',v.dress?`${e(v.dress)}${src(v.dress_src)}`:ns]];
  if(v.membership) rows.push(['Membership',e(v.membership)]);
  if(v.phone) rows.push(['Phone',`<a href="tel:${e(v.phone.replace(/\s/g,''))}">${e(v.phone)}</a>`]);
  const socialNet=v.website&&/instagram\.com/.test(v.website)?'Instagram':v.website&&/facebook\.com/.test(v.website)?'Facebook':'';
  rows.push(['Official website',v.website&&!socialNet?link(v.website,host(v.website)+' ↗'):v.website?`<span class="np">No verified website</span> · ${link(v.website,'Official '+socialNet+' ↗')}`:'<span class="np">No verified website</span>']);
  const maps = v.lat ? `https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([v.name,v.hotel,v.emirate,'UAE'].filter(Boolean).join(' '))}`;
  const rel=venues.filter(x=>x.id!==v.id && x.emirate===v.emirate && (v.area? x.area===v.area : true)).slice(0,6);
  const inCmp=FD.compareList().includes(v.id);
  root.innerHTML=`<section class="vhero"><div class="art-bg">${FD.art(v,1200,360)}</div><div class="container">
    <div class="crumbs"><a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}index.html#directory">The guide</a> / <a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}index.html?emirate=${encodeURIComponent(v.emirate)}#directory">${e(v.emirate)}</a>${v.area?` / ${e(v.area)}`:''}</div>
    <h1>${e(v.name)}</h1><div class="vmeta">${[v.hotel,v.area&&v.area!==v.hotel?v.area:'',v.emirate].filter(Boolean).map(x=>`<span>${e(x)}</span>`).join('')}${v.cuisine?`<span>${e(v.cuisine)}</span>`:''}${v.price?`<span>${e(v.price)}</span>`:''}</div>
    <div class="badges">${FD.badges(v,6)}</div></div></section>
  <div class="container vlayout"><div>
    ${v.status!=='Open'?`<div class="notice warn" style="margin-bottom:20px"><b>${e(v.status)}.</b> Check with the venue before planning a visit.</div>`:''}
    ${v.note?`<div class="notice" style="margin-bottom:20px">${e(v.note)}</div>`:''}
    <div class="panel"><h2>At a glance</h2><dl class="facts">${rows.map(([k,x])=>`<dt>${k}</dt><dd>${x}</dd>`).join('')}</dl></div>
    <div class="panel"><h2>Distinctions</h2>${v.distinctions.length?`<ul class="dist-list">${v.distinctions.map(d=>`<li><span>${e(d.label)}${d.year?' \u00b7 '+d.year:''}</span>${link(d.source,'Source')}</li>`).join('')}</ul>`:'<p class="np">Recommended by the publication(s) listed under sources; no formal award recorded.</p>'}</div>
    <div class="panel"><h2>Sources</h2><ol class="src-list">${v.sources.map(u=>`<li>${link(u,host(u)+' \u2014 '+u.replace(/^https?:\/\/[^/]+/,'').slice(0,70))}</li>`).join('')}</ol>
    <p style="font-size:13.5px;color:var(--muted);margin:12px 0 0">Links checked 2026-12-28. Details are shown as published by these sources and may change. Please confirm hours, dress code and reservations with the venue. Alcohol is served only in licensed venues to guests aged 21+.</p></div>
  </div><aside class="side">
    <div class="panel"><h3 style="margin-bottom:6px">Plan your visit</h3>
      ${v.website?`<a class="btn" href="${e(v.website)}" rel="noopener" target="_blank">${socialNet?'Official '+socialNet+' ↗':'Visit the official website'}</a>`:''}
      <a class="btn light" href="${e(maps)}" rel="noopener" target="_blank">Open in Google Maps</a>
      <label class="cmp-toggle" style="justify-content:center;margin-top:14px"><input type="checkbox" id="cmp-one" ${inCmp?'checked':''}> Add to compare</label></div>
    ${rel.length?`<div class="panel related"><h3>More in ${e(v.area||v.emirate)}</h3>${rel.map(x=>`<a class="rel" href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}venue/${x.id}.html">${e(x.name)}<small>${e(x.distinctions[0]?x.distinctions[0].label:x.categories[0])}</small></a>`).join('')}</div>`:''}
  </aside></div>`;
  document.getElementById('cmp-one').addEventListener('change',ev=>{ if(!FD.toggleCompare(v.id,ev.target.checked)) ev.target.checked=false; });
  const pageUrl='https://finedining.ae'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'venue/'+encodeURIComponent(v.id)+'.html';
  const cats=v.categories||[];
  const isRestaurant=cats.includes('Fine dining')||cats.includes('Bistro & casual gourmet');
  const ld={'@context':'https://schema.org','@type':isRestaurant?'Restaurant':'BarOrPub',name:v.name,url:pageUrl};
  const addr={'@type':'PostalAddress',addressRegion:v.emirate,addressCountry:'AE'};
  if(v.address) addr.streetAddress=v.address; else if(v.hotel) addr.streetAddress=v.hotel;
  if(v.area) addr.addressLocality=v.area;
  ld.address=addr;
  if(v.cuisine) ld.servesCuisine=v.cuisine;
  if(v.price) ld.priceRange=v.price;
  if(v.website && !socialNet) ld.sameAs=v.website;
  if(v.phone) ld.telephone=v.phone;
  if(v.lat&&v.lng) ld.geo={'@type':'GeoCoordinates',latitude:v.lat,longitude:v.lng};
  const crumbs={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[
    {'@type':'ListItem','position':1,name:'Home',item:'https://finedining.ae/'},
    {'@type':'ListItem','position':2,name:v.emirate,item:'https://finedining.ae/index.html?emirate='+encodeURIComponent(v.emirate)+'#directory'},
    {'@type':'ListItem','position':3,name:v.name,item:pageUrl}
  ]};
  function addLd(obj){ if(document.querySelector('script[data-static-ld]')) return; const s=document.createElement('script'); s.type='application/ld+json'; s.textContent=JSON.stringify(obj); document.head.appendChild(s); }
  addLd(ld); addLd(crumbs);
})();
