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
  const menu=document.querySelector('.site-menu-toggle'), navigation=$('site-navigation');
  if(menu&&navigation){
    const closeMenu=()=>{navigation.classList.remove('is-open');menu.setAttribute('aria-expanded','false');};
    menu.addEventListener('click',()=>{const open=navigation.classList.toggle('is-open');menu.setAttribute('aria-expanded',String(open));});
    navigation.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navigation.classList.contains('is-open')){closeMenu();menu.focus();}});
  }
  if(!$('services-grid'))return;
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
    grid.scrollLeft=0;
    updateStripControls();
  }
  const prevStrip=$('gallery-prev'), nextStrip=$('gallery-next'), pauseStrip=$('gallery-pause'), expandStrip=$('gallery-expand');
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let expanded=false, paused=reducedMotion.matches, hover=false, interactUntil=0;
  const gallery=$('gallery');
  function scrollStrip(dir, wrap=false){
    if(expanded||!visible.length)return;
    const max=grid.scrollWidth-grid.clientWidth;
    if(max<2)return;
    const first=visible[0], second=visible[1];
    const step=second ? second.offsetLeft-first.offsetLeft : first.offsetWidth;
    if(dir>0&&grid.scrollLeft>=max-3){
      if(wrap) grid.scrollTo({left:0,behavior:'auto'});
      return;
    }
    grid.scrollBy({left:dir*step,behavior:reducedMotion.matches?'auto':'smooth'});
  }
  function updateStripControls(){
    if(!prevStrip)return;
    const max=grid.scrollWidth-grid.clientWidth;
    prevStrip.disabled=max<2||grid.scrollLeft<=2;
    nextStrip.disabled=max<2||grid.scrollLeft>=max-3;
    pauseStrip.disabled=max<2;
    pauseStrip.textContent=paused?'Play':'Pause';
    pauseStrip.setAttribute('aria-pressed',String(paused));
  }
  function updateFilters(){
    filters.replaceChildren();
    const order=['Electrical','Lighting','CCTV & security','Commercial','EV charging','Data & networking','Other'];
    const present=[...new Set([...grid.children].map(x=>x.dataset.category).filter(Boolean))];
    const cats=['All',...order.filter(c=>present.includes(c)),...present.filter(c=>!order.includes(c))];
    if(!cats.includes(category)) category='All';
    cats.forEach(c=>{const b=el('button','filter-chip',c);b.type='button';b.onclick=()=>{category=c;applyFilter();};filters.append(b);});
    applyFilter();
  }
  function tile(item){
    const photo=media(item.image); if(!photo)return null;
    const b=el('button','photo-tile');b.type='button';b.dataset.category=item.category||'Other';b.dataset.photo=photo;b.dataset.alt=item.alt||'Completed installation';
    const img=el('img');img.dataset.src=photo;img.alt=b.dataset.alt;img.loading='lazy';img.decoding='async';b.append(img);return b;
  }
  const reveal=img=>{
    if(img.dataset.src){img.src=img.dataset.src;delete img.dataset.src;}
  };
  const nearby=window.IntersectionObserver && new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return;
      reveal(target);nearby.unobserve(target);
      const i=visible.indexOf(target.parentElement);
      if(i>=0)visible.slice(i+1,i+3).forEach(tile=>reveal(tile.firstElementChild));
    });
  },{rootMargin:'600px 0px'});
  function watchGallery(){
    grid.querySelectorAll('img[data-src]').forEach(img=>nearby?nearby.observe(img):reveal(img));
  }
  if(grid&&viewer){
    updateFilters();
    if(prevStrip&&nextStrip&&pauseStrip&&expandStrip){
      const interacted=()=>{interactUntil=Date.now()+10000;};
      prevStrip.onclick=()=>{interacted();scrollStrip(-1);};
      nextStrip.onclick=()=>{interacted();scrollStrip(1);};
      pauseStrip.onclick=()=>{paused=!paused;updateStripControls();};
      expandStrip.onclick=()=>{
        expanded=!expanded;
        grid.classList.toggle('photo-strip',!expanded);
        grid.scrollLeft=0;
        [prevStrip,nextStrip,pauseStrip].forEach(b=>b.hidden=expanded);
        expandStrip.setAttribute('aria-expanded',String(expanded));
        expandStrip.textContent=expanded?'Back to scrolling gallery':'View full gallery';
        gallery.scrollIntoView({block:'start',behavior:reducedMotion.matches?'auto':'smooth'});
        if(expanded)grid.focus({preventScroll:true});
        interacted();updateStripControls();
      };
      grid.addEventListener('scroll',updateStripControls,{passive:true});
      grid.addEventListener('pointerdown',interacted,{passive:true});
      grid.addEventListener('touchstart',interacted,{passive:true});
      grid.addEventListener('wheel',interacted,{passive:true});
      gallery.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true;});
      gallery.addEventListener('pointerleave',()=>hover=false);
      window.addEventListener('resize',updateStripControls);
      reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)paused=true;updateStripControls();});
      const inView=()=>{const r=grid.getBoundingClientRect();return r.bottom>0&&r.top<window.innerHeight;};
      setInterval(()=>{
        if(!paused&&!expanded&&!hover&&!viewer.open&&!document.hidden&&inView()&&!gallery.contains(document.activeElement)&&Date.now()>interactUntil)scrollStrip(1,true);
      },4500);
    }
    grid.onclick=e=>{const b=e.target.closest('.photo-tile');if(!b)return;returnFocus=b;show(visible.indexOf(b));viewer.showModal();};
    $('close-photo').onclick=()=>viewer.close();
    $('prev-photo').onclick=()=>show(active-1);
    $('next-photo').onclick=()=>show(active+1);
    viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
    viewer.addEventListener('close',()=>{if(returnFocus)returnFocus.focus();});
    viewer.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(active-1);if(e.key==='ArrowRight')show(active+1);});
    let touchX=0,touchY=0;
    full.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;touchY=e.changedTouches[0].clientY;},{passive:true});
    full.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)show(active+(dx<0?1:-1));},{passive:true});
    load('gallery').then(items=>{
      if(!Array.isArray(items))return;
      grid.replaceChildren(...items.map(tile).filter(Boolean));updateFilters();
    }).catch(()=>{}).finally(watchGallery);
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
    document.querySelectorAll('[data-image]').forEach(n=>{
      const path=media(data[n.dataset.image]);if(path)n.src=path;
    });
    if(Array.isArray(data.services)&&$('services-grid')){
      const articles=data.services.filter(x=>x&&typeof x.title==='string').map(x=>{
        const a=el('article','service-tile');const link=el('a',null,'Enquire now');link.href='#quote';if(typeof x.enquiry==='string')link.dataset.enquiry=x.enquiry;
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
      if(x.captions?.length===pics.children.length && pics.children.length>1){
        a.classList.add('project-feature');
        const figure=el('figure','project-view'), main=el('img'), caption=el('figcaption');
        main.loading='lazy';
        caption.setAttribute('aria-live','polite');
        figure.append(main,caption);
        const buttons=Array.from(pics.children,(img,i)=>{
          const button=el('button');
          button.type='button';
          button.setAttribute('aria-label',x.captions[i]);
          img.alt='';
          img.replaceWith(button);
          button.append(img);
          button.onclick=()=>{
            main.src=img.src;
            main.alt=caption.textContent=x.captions[i];
            buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
          };
          return button;
        });
        buttons[buttons.length-1].click();
        body.append(pics);
        a.append(figure,body);
      }else a.append(pics,body);
      list.append(a);
    });
    $('projects').hidden=false;
    if(location.hash==='#projects') $('projects').scrollIntoView();
  }).catch(()=>{});
})();
