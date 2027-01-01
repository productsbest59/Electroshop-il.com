const limit = 10 * 1024 * 1024;
const bucket = 'electroshop-product-images/';
const options = () => ({redirect:'error',signal:AbortSignal.timeout(9000)});

async function readImage(response) {
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (response.status !== 200 || !['image/png','image/jpeg','image/webp'].includes(type)
      || Number(response.headers.get('content-length')) > limit || !response.body) {
    await response.body?.cancel();
    throw Error('invalid image response');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > limit) throw Error('image too large');
    chunks.push(chunk);
  }
  if (size < 64) throw Error('empty image');
  const bytes = new Uint8Array(size);
  let pos = 0;
  for (const chunk of chunks) { bytes.set(chunk,pos); pos += chunk.length; }
  const view = new DataView(bytes.buffer);
  const tag = offset => String.fromCharCode(...bytes.subarray(offset,offset+4));
  const valid = {
    'image/png': view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a &&
      tag(12) === 'IHDR' && view.getUint32(16) > 1 && view.getUint32(20) > 1 &&
      tag(size-8) === 'IEND' && view.getUint32(size-4) === 0xae426082,
    'image/jpeg': view.getUint16(0) === 0xffd8 && bytes[2] === 255 && view.getUint16(size-2) === 0xffd9,
    'image/webp': tag(0) === 'RIFF' && tag(8) === 'WEBP' && ['VP8 ','VP8X','VP8L'].includes(tag(12))
      && view.getUint32(4,true) + 8 === size
  };
  if (!valid[type]) throw Error('invalid image data');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return {type,bytes,digest:Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')};
}

export async function mirrorDevice(product,base,headers) {
  if (!/^PELEPHONE-[0-9]+$/.test(product.sku) || !product.images.length) throw Error('נתוני מכשיר חסרים');
  const images = [];
  for (const image of product.images) {
    let stage = 'הורדת התמונה מפלאפון';
    try {
      const source = new URL(image.url);
      if (source.origin !== 'https://www.pelephone.co.il') throw Error('invalid source');
      const {bytes,type,digest} = await readImage(await fetch(source,options()));
      const ext = type === 'image/jpeg' ? 'jpg' : type.slice(6);
      const path = 'devices/'+product.sku+'/'+digest+'.'+ext;
      const storage = base+'/storage/v1/object/';
      stage = 'שמירת התמונה בחנות';
      const result = await fetch(storage+bucket+path,{
        ...options(),method:'POST',body:bytes,
        headers:{...headers,'Content-Type':type,'x-upsert':'false'}
      });
      // A repeated sync may find the same content already stored.
      await result.body?.cancel();
      if (!result.ok && ![400,409].includes(result.status)) throw Error('upload failed');
      stage = 'אימות העותק בחנות';
      const saved = await readImage(await fetch(storage+'public/'+bucket+path,options()));
      if (saved.type !== type || saved.digest !== digest) throw Error('copy mismatch');
      images.push({...image,url:path});
    } catch {
      throw Error(stage+' נכשלה (תמונה '+(images.length+1)+(image.color?', '+image.color:'')+'). הדגם לא עודכן.');
    }
  }
  return {...product,images};
}
