// Reuse the page's controls so cart, language and accessibility handlers stay attached.
function alignShopHeader(){
 const find=selector=>document.querySelector(selector);
 const checkout=find('.checkout-shell');
 const bar=find('.site-topbar')||checkout&&find('header.electroshop-header');
 const brand=find('.mobile-brand')||checkout&&find('.electroshop-header-brand');
 const menu=find('.menu-toggle,.unified-menu-toggle');
 if(!bar||!brand||!menu||bar.classList.contains('es-bar'))return;
 const left=document.createElement('div'),right=document.createElement('div');
 left.className=right.className='es-group';
 for(const el of [find('.topbar-left-controls'),find('.floating-contact')])if(el)left.append(el);
 for(const el of [find('.float-whatsapp'),find('.a11y-fab'),menu])if(el)right.append(el);
 if(checkout){
   const back=bar.querySelector('.electroshop-header-actions a');
   if(back)left.append(back);
   bar.querySelector('.electroshop-header-links')?.remove();
   bar.querySelector('.electroshop-header-actions')?.remove();
 }
 bar.append(left,brand,right);
 bar.classList.add('es-bar');
 document.body.classList.add('es-public');
}

function prepareShop(){
 alignShopHeader();
 const main=document.querySelector('main.shop-shell');
 if(!main)return;
 const intro=main.querySelector('.shop-intro');
 const grid=main.querySelector('.category-grid');
 if(grid)main.querySelector('.electroshop-page-navigation a[href="shop.html"]:not([data-category-back])')?.remove();
 const selector=main.querySelector('#category');
 if(!selector||!intro)return;
 const title=document.createElement('h1');
 title.className='es-heading';
 intro.after(title);
 function update(){
   const slug=main.dataset.storeCategory||main.dataset.category;
   const option=[...selector.options].find(item=>item.value===slug);
   if(option)selector.value=slug;
   title.textContent=grid?(document.documentElement.lang==='en'?'Shop by category':'בחירה לפי קטגוריה'):option?.textContent||'';
   title.hidden=!title.textContent||!!intro.querySelector('h1');
 }
 update();
 new MutationObserver(update).observe(selector,{subtree:true,childList:true});
 new MutationObserver(update).observe(intro,{childList:true});
 document.addEventListener('electroshop-language-change',update);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepareShop,{once:true});
else prepareShop();
window.addEventListener('load',alignShopHeader,{once:true});

