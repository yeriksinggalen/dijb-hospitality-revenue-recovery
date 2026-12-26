'use strict';
(async()=>{
 const byId=id=>document.getElementById(id);
 if(!byId('hotel-map'))return;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const external=(href,label)=>/^https?:\/\//i.test(href||'')?'<a rel="noopener noreferrer" target="_blank" href="'+esc(href)+'">'+esc(label)+'</a>':'—';
 const ns='http://www.w3.org/2000/svg', svg=byId('hotel-map');
 function make(tag,attrs={}){const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));return el;}
 function project(lon,lat){return [28+(Number(lon)-94.5)*19.5,28+(6.5-Number(lat))*19.5];}
 function path(geom){const polys=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;return polys.map(poly=>poly.map(ring=>ring.map((c,i)=>{const [x,y]=project(c[0],c[1]);return (i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)}).join(' ')+' Z').join(' ')).join(' ');}
 let data,geometry;
 try{[data,geometry]=await Promise.all(['data/hotel-locations.json','data/indonesia-provinces-osm-reference.geojson'].map(async f=>{let r=await fetch(f);if(!r.ok)throw Error(f);return r.json()}));}
 catch(e){byId('hotel-count').textContent='Interactive map is unavailable. Use the static map and downloadable verified source table.';return;}
 const rows=data.properties.filter(r=>Number.isFinite(Number(r.latitude))&&Number.isFinite(Number(r.longitude)));
 const bg=byId('hotel-map-background'),pts=byId('hotel-map-points');
 geometry.features.forEach(f=>{bg.append(make('path',{d:path(f.geometry),fill:'#cbd9cd',stroke:'#fff','stroke-width':'.5','fill-rule':'evenodd'}));});
 let base=[0,0,1000,400],view=[...base],selected=null;
 const setView=v=>{view=v;svg.setAttribute('viewBox',v.join(' '));pts.querySelectorAll('circle').forEach(c=>{c.setAttribute('r',Math.max(.05,5.3*v[2]/1000));c.setAttribute('stroke-width',Math.max(.01,1.4*v[2]/1000));});};
 function zoom(f){const [x,y,w,h]=view,nw=Math.max(10,Math.min(base[2],w*f)),nh=nw*.4;setView([Math.max(0,Math.min(base[2]-nw,x+(w-nw)/2)),Math.max(0,Math.min(base[3]-nh,y+(h-nh)/2)),nw,nh]);}
 byId('hotel-focus').onclick=()=>setView([180,215,350,140]);
 byId('hotel-zoom-in').onclick=()=>zoom(.65);byId('hotel-zoom-out').onclick=()=>zoom(1.55);byId('hotel-reset').onclick=()=>{setView([...base]);byId('hotel-filter').value='';render();};
 function select(r){selected=r;const panel=byId('hotel-detail');panel.innerHTML='<strong>'+esc(r.property)+'</strong><p>'+esc(r.ticker)+' · '+esc(r.issuer)+'</p><p>'+esc(r.address)+'</p><p><b>WGS 84:</b> '+Number(r.latitude).toFixed(5)+', '+Number(r.longitude).toFixed(5)+'</p><p>'+external(r.issuer_source,'Issuer evidence')+' · '+external(r.location_source,'Location verification')+' · '+external(r.coordinate_source,'Coordinate source')+'</p><p class="fine">'+esc((r.coordinate_method||'Indicative point')+' · '+(r.access_date||'')+' · '+(r.note||'Documented property context; not proof of current ownership or spatial causality.'))+'</p>';
   const [x,y]=project(r.longitude,r.latitude),nw=18,nh=7.2;setView([Math.max(0,Math.min(982,x-nw/2)),Math.max(0,Math.min(392.8,y-nh/2)),nw,nh]);}
 function render(){const q=byId('hotel-filter').value.toLowerCase().trim();const exact=q&&rows.some(r=>String(r.ticker).toLowerCase()===q);const rs=rows.filter(r=>exact?String(r.ticker).toLowerCase()===q:[r.ticker,r.issuer,r.property,r.address].join(' ').toLowerCase().includes(q));pts.replaceChildren(); const table=byId('hotel-table').querySelector('tbody');table.innerHTML='';
   for(const r of rs){const [x,y]=project(r.longitude,r.latitude),g=make('g',{tabindex:0,role:'button','aria-label':r.ticker+' '+r.property,cursor:'pointer'});const circle=make('circle',{cx:x,cy:y,r:Math.max(.05,5.3*view[2]/1000),fill:'#ce592a',stroke:'#fff','stroke-width':Math.max(.01,1.4*view[2]/1000)});const t=make('title');t.textContent=r.ticker+' · '+r.property+' ('+r.latitude+', '+r.longitude+')';circle.append(t);g.append(circle);g.onclick=()=>select(r);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(r);}};pts.append(g);const tr=document.createElement('tr');tr.innerHTML='<td><button class="map-link">'+esc(r.ticker)+'</button></td><td>'+esc(r.property)+'</td><td>'+esc(r.address)+'</td><td>'+Number(r.latitude).toFixed(5)+', '+Number(r.longitude).toFixed(5)+'</td><td>'+external(r.issuer_source,'Issuer')+' · '+external(r.location_source,'Location')+' · '+external(r.coordinate_source,'Coordinates')+'</td>';tr.querySelector('button').onclick=()=>select(r);table.append(tr);}
   byId('hotel-count').textContent=rs.length+' mapped properties shown / '+rows.length+' verified mapped properties; '+data.coverage+' of '+data.denominator+' primary-cohort issuers represented.';
 }
 byId('hotel-filter').addEventListener('input',render);render();
 let start=null;
 svg.addEventListener('pointerdown',e=>{if(e.target.closest('g[role="button"]'))return;start={x:e.clientX,y:e.clientY,v:[...view]};svg.setPointerCapture(e.pointerId);});
 svg.addEventListener('pointermove',e=>{if(!start)return;const r=svg.getBoundingClientRect(),scale=view[2]/r.width;setView([Math.max(0,Math.min(1000-view[2],start.v[0]-(e.clientX-start.x)*scale)),Math.max(0,Math.min(400-view[3],start.v[1]-(e.clientY-start.y)*scale)),view[2],view[3]]);});
 svg.addEventListener('pointerup',()=>{start=null;});
})();
