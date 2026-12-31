(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const node = document.createElement(tag); if(cls) node.className=cls; if(text!=null) node.textContent=text; return node; };
  const media = (path) => {
    if(typeof path !== 'string') return null;
    const clean=path.replace(/^\//,'');
    return /^images\/(?!.*(?:\.\.))[^?#]+\.(jpg|jpeg|png|webp|gif)$/i.test(clean) ? clean : null;
  };
  const load = async (name) => { const res=await fetch('content/'+name+'.json',{cache:'no-cache'}); if(!res.ok) throw Error(name); return res.json(); };
  const grid=$('gallery-grid'), filters=$('gallery-filters'), viewer=$('photo-viewer'), full=$('full-photo');
  let category='All', active=0, visible=[], returnFocus=null;
  function show(index){
    if(!visible.length)return;
    active=(index+visible.length)%visible.length;
    const item=visible[active];
    full.src=item.dataset.photo;
    full.alt=item.dataset.alt;
    $('prev-photo').hidden=$('next-photo').hidden=visible.length<2;
  }
  function applyFilter(){
    visible=[...grid.querySelectorAll('.photo-tile')].filter(b=>{
      b.hidden=category!=='All'&&b.dataset.category!==category;
      return !b.hidden;
    });
    [...filters.children].forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===category)));
  }
  function updateFilters(){
    filters.replaceChildren();
    const cats=['All',...new Set([...grid.children].map(x=>x.dataset.category).filter(Boolean))];
    if(!cats.includes(category)) category='All';
    cats.forEach(c=>{const b=el('button','filter-chip',c);b.type='button';b.onclick=()=>{category=c;applyFilter();};filters.append(b);});
    applyFilter();
  }
  function tile(item){
    const photo=media(item.image); if(!photo)return null;
    const b=el('button','photo-tile');b.type='button';b.dataset.category=item.category||'Other';b.dataset.photo=photo;b.dataset.alt=item.alt||'Completed installation';
    const img=el('img');img.src=photo;img.alt=b.dataset.alt;img.loading='lazy';img.decoding='async';b.append(img);return b;
  }
  if(grid&&viewer){
    updateFilters();
    grid.onclick=e=>{const b=e.target.closest('.photo-tile');if(!b)return;returnFocus=b;show(visible.indexOf(b));viewer.showModal();};
    $('close-photo').onclick=()=>viewer.close();
    $('prev-photo').onclick=()=>show(active-1);
    $('next-photo').onclick=()=>show(active+1);
    viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
    viewer.addEventListener('close',()=>{if(returnFocus)returnFocus.focus();});
    viewer.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(active-1);if(e.key==='ArrowRight')show(active+1);});
    load('gallery').then(items=>{
      if(!Array.isArray(items))return;
      grid.replaceChildren(...items.map(tile).filter(Boolean));updateFilters();
    }).catch(()=>{});
  }
  load('site').then(data=>{
    if(!data||typeof data!=='object')return;
    document.querySelectorAll('[data-copy]').forEach(n=>{
      const value=data[n.dataset.copy];
      if(typeof value!=='string')return;
      if(n.dataset.copy==='headline'){
        const split=value.search(/\bCCTV\b/i);
        if(split>=0){
          const before=value.slice(0,split).trimEnd();
          n.replaceChildren(el('span','text-electrical',before),document.createTextNode(before?' ':''),el('span','text-security',value.slice(split)));
        }else n.replaceChildren(el('span','text-electrical',value));
      }else n.textContent=value;
    });
    if(Array.isArray(data.services)){
      const articles=data.services.filter(x=>x&&typeof x.title==='string').map(x=>{
        const a=el('article','service-tile');const link=el('a',null,'Enquire about this service');link.href='#quote';
        a.append(el('h3',null,x.title),el('p',null,x.description||''),link);return a;
      });
      $('services-grid').replaceChildren(...articles);
    }
  }).catch(()=>{});
  load('projects').then(items=>{
    if(!Array.isArray(items))return;
    const projects=items.filter(x=>x&&typeof x.title==='string'&&x.title.trim());
    if(!projects.length)return;
    const list=$('project-grid');
    projects.forEach(x=>{
      const a=el('article','project-tile');
      const pics=el('div','project-photos');
      (Array.isArray(x.photos)?x.photos:[]).forEach(path=>{const src=media(path);if(!src)return;const img=el('img');img.src=src;img.alt=x.title;img.loading='lazy';pics.append(img);});
      const body=el('div','project-copy');body.append(el('h3',null,x.title));if(x.location)body.append(el('p','project-location',x.location));body.append(el('p','project-description',x.description||''));
      a.append(pics,body);list.append(a);
    });
    $('projects').hidden=false;
  }).catch(()=>{});
})();
