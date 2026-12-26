document.addEventListener('error',event=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement))return;
  const thumb=image.closest('.product-detail-thumbs button');
  if(thumb){thumb.remove();return}
  if(!image.matches('.product-image-wrap img,.product-detail-main'))return;
  const src=image.src;
  setTimeout(()=>{
    if(image.src!==src||image.naturalWidth)return;
    image.dataset.originalAlt??=image.alt;
    image.classList.add('photo-unavailable');
    image.alt=document.documentElement.lang==='en'?'Photo unavailable':'התמונה אינה זמינה';
  });
},true);
document.addEventListener('load',event=>{
  const image=event.target;
  if(image instanceof HTMLImageElement&&image.classList.contains('photo-unavailable')){
    image.classList.remove('photo-unavailable');
    image.alt=image.dataset.originalAlt;
    delete image.dataset.originalAlt;
  }
},true);
