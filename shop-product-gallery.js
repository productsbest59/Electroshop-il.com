(()=>{
  const gallery=document.querySelector('#productPage .product-detail-gallery');
  if(!gallery)return;
  const main=gallery.querySelector('.product-detail-main');
  const strip=gallery.querySelector('.product-detail-thumbs');
  const prev=gallery.querySelector('.previous'),next=gallery.querySelector('.next');
  const items=()=>Array.from(strip.querySelectorAll('[data-detail-image]'));
  let english=localStorage.getItem('electroshop_store_language')==='en';
  function sync(){
    const buttons=items();
    prev.hidden=next.hidden=buttons.length<2;
    prev.setAttribute('aria-label',english?'Previous image':'תמונה קודמת');
    next.setAttribute('aria-label',english?'Next image':'התמונה הבאה');
    for(const button of buttons){
      const active=button.querySelector('img').src===main.src;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
      if(active){
        const box=button.getBoundingClientRect(),bounds=strip.getBoundingClientRect();
        if(box.left<bounds.left||box.right>bounds.right)strip.scrollLeft+=box.left-bounds.left+(box.width-bounds.width)/2;
      }
    }
  }
  function select(button){
    const image=button.querySelector('img');
    main.src=image.src;
    main.alt=image.alt;
  }
  function move(delta){
    const buttons=items();
    if(buttons.length<2)return;
    const index=buttons.findIndex(b=>b.querySelector('img').src===main.src);
    select(buttons[(Math.max(0,index)+delta+buttons.length)%buttons.length]);
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  strip.addEventListener('click',event=>{
    const button=event.target.closest('[data-detail-image]');
    if(button){event.stopPropagation();select(button)}
  });
  gallery.addEventListener('keydown',event=>{
    if(!event.target.closest('.photo-arrow,[data-detail-image]')||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    move(event.key==='ArrowLeft'?-1:1);
    if(event.target.matches('[data-detail-image]'))items().find(b=>b.querySelector('img').src===main.src)?.focus({preventScroll:true});
  });
  const observer=new MutationObserver(sync);
  observer.observe(strip,{childList:true});
  observer.observe(main,{attributes:true,attributeFilter:['src']});
  document.addEventListener('electroshop-language-change',event=>{english=event.detail==='en';sync()});
  sync();
})();
