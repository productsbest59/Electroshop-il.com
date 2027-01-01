import {localImages} from './product-images.mjs';
import {readFile, writeFile} from 'node:fs/promises';
import {getProducts} from '../shop-api.js';

const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>String(s??'').replace(/<[^>]*>|&nbsp;|\s+/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const slug=s=>clean(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').slice(0,75).replace(/^-+|-+$/g,'');
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c');

export async function generateProductPages(origin,categories){
  const products=(await getProducts()).filter(p=>p.active!==false);
  if(!products.length)throw Error('Empty catalog');
  const routes=JSON.parse(await readFile('tools/product-routes.json','utf8'));
  const taken=new Set(Object.values(routes)),links={};
  for(const p of products){
    if(!routes[p.id]){
      const base=slug(p.nameHe||p.nameEn)||'item';
      let name=base,n=1;
      while(taken.has(name))name=base+'-'+(++n);
      routes[p.id]=name;
      taken.add(name);
    }
    links[p.id]=encodeURIComponent('product-'+routes[p.id]+'.html');
  }
  if(process.argv.includes('--save-routes'))return writeFile('tools/product-routes.json',JSON.stringify(routes,null,2)+'\n');
  await localImages(products);
  await writeFile('shop-product-links.js','window.shopProductLinks='+json(links)+';\n');
  const template=(await readFile('shop-category.html','utf8'))
    .replace(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi,'')
    .replace(/<script[^>]+src="shop-(?:categories|category-back|smartphones|price-safety|category-guide-ui)\.js[^"]*"><\/script>/g,'')
    .replace(/<meta (?:property="og:[^"]+"|name="(?:twitter:[^"]+|description|robots)")[^>]*>|<link rel="canonical"[^>]*>/g,'')
    .replace('shop-store.js?v=layout-1','shop-store.js?v=photos-2')
    .replace('</head>','<link rel="stylesheet" href="product-page.css?v=4"><script defer src="shop-product-gallery.js?v=1"></script></head>');
  const urls=[],descriptions=new Set();
  for(const p of [...products,null]){
    const name=clean(p?.nameHe||p?.nameEn||'מוצר'),text=clean(p?.descriptionHe||p?.descriptionEn);
    const url=p?origin+'/'+links[p.id]:'';
    const photos=p?.images?.filter(Boolean)||[];
    const image=photos[0]||'';
    const category=p?.categoryKeys?.[0]||p?.category;
    const back=categories.get(category)||(typeof category==='string'&&category?'shop-category.html?category='+encodeURIComponent(category):'shop.html');
    const variants=p?.variants||[],prices=variants.filter(v=>v.available!==false&&+v.price>0).map(v=>+v.price);
    const price=prices.length?Math.min(...prices):Number(p?.price);
    const available=price>0&&(!variants.length||variants.some(v=>p.sku?.startsWith('PELEPHONE-')?v.available===true:v.available!==false));
    const title=name+' | אלקטרושופ';
    let desc=(text.startsWith(name)?text:name+' – '+text).trim();
    if(desc.length<75)desc+=' | תמונות, פרטים ומחיר באתר אלקטרושופ'+(p?.pickupOnly?' · איסוף עצמי בלבד':'');
    if(desc.length>158)desc=desc.slice(0,156).replace(/\s+\S*$/,'')+'…';
    if(descriptions.has(desc))desc=desc.slice(0,125)+' · מק״ט '+p.sku;
    descriptions.add(desc);
    const schema={'@context':'https://schema.org','@type':'Product',name,url,description:text||desc,sku:p?.sku,
      image:p?.images?.filter(Boolean).map(src=>new URL(src,origin).href),
      offers:price>0?{'@type':'Offer',price,priceCurrency:'ILS',url,availability:'https://schema.org/'+(available?'InStock':'OutOfStock')}:undefined};
    if(p&&schema.image?.length)schema.mainEntityOfPage={'@type':'WebPage','@id':url,url,primaryImageOfPage:{'@type':'ImageObject',url:schema.image[0]}};
    const head=`<title>${esc(title)}</title>`+(p?`
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:type" content="product"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(schema.image?.[0])}">
<script type="application/json" id="pagePhotos">${JSON.stringify(p.imageMap).replaceAll('<','\\u003c')}</script>
<script type="application/ld+json">${json(schema)}</script>`:'<meta name="robots" content="noindex,follow">');
    const main=`<main class="shop-shell">
<nav class="product-navigation"><a href="index.html" data-he="דף הבית" data-en="Home">דף הבית</a><a href="shop.html" data-he="כל הקטגוריות" data-en="All categories">כל הקטגוריות</a><a href="${esc(back)}" id="productBack" data-he="חזרה" data-en="Back">חזרה</a></nav>
<section id="productPage" data-product="${esc(p?.id)}">
<article class="product-detail-card">
<div class="product-detail-gallery"><div class="photo-frame"><img fetchpriority="high" class="product-detail-main" ${image?'src="'+esc(image)+'"':''} alt="${esc(name)}">
<button type="button" class="photo-arrow previous" aria-label="תמונה קודמת" ${photos.length<2?'hidden':''}></button>
<button type="button" class="photo-arrow next" aria-label="התמונה הבאה" ${photos.length<2?'hidden':''}></button></div>
<div class="product-detail-thumbs">${photos.map((src,i)=>`<button type="button" data-detail-image="${i}" class="${i===0?'active':''}"><img loading="lazy" src="${esc(src)}" alt="${esc(name)} ${i+1}"></button>`).join('')}</div>
<div class="product-detail-video-wrap" style="display:none"><video class="product-detail-video" controls playsinline muted preload="metadata"></video><button class="product-detail-video-preview" type="button" aria-label="הפעלת הווידאו"><img alt=""><span aria-hidden="true">▶</span></button></div></div>
<div class="product-detail-copy"><h1>${esc(name)}</h1>
<div class="product-detail-price">${available?(prices.length?'החל מ־':'')+'₪'+price:''}</div>
<div class="product-detail-options variant-fields"></div>
<button class="button product-detail-add" type="button" disabled>טוען אפשרויות רכישה…</button><div class="product-description">${esc(text)}</div></div></article></section>
<p id="productStatus" role="status"></p></main>`;
    await writeFile(p?decodeURIComponent(links[p.id]):'shop-product.html',template.replace(/<title>.*?<\/title>/,()=>head).replace(/<main\b[\s\S]*?<\/main>/,()=>main));
    if(p)urls.push({loc:url,images:schema.image,priority:'0.8',changefreq:'weekly'});
  }
  console.log(products.length,'products,',descriptions.size-1,'unique descriptions');
  return urls;
}
