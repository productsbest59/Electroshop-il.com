import {mirrorDevice} from '../supabase/functions/electroshop-sync-devices/mirror.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

test('mirror only complete verified galleries', async t=>{
  const png = readFileSync(new URL('../images/smartphones-source/01cae45caba8-iphone_16_pro_max_black.png',import.meta.url));
  const image = (bytes=png)=>new Response(bytes,{headers:{'Content-Type':'image/png'}});
  const product={sku:'PELEPHONE-123',images:['blue','red'].map(color=>({color,url:'https://www.pelephone.co.il/'+color}))};
  const store=new Map();
  let mode='';
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(options.redirect,'error');
    if(String(url).startsWith('https://www.pelephone.co.il/')){
      assert.equal(options.headers,undefined);
      if(url.pathname==='/red'){
        if(mode==='redirect')return Response.redirect(url.href);
        if(mode==='html')return new Response('blocked');
        if(mode==='partial')return image(png.subarray(0,500));
      }
      return image();
    }
    if(options.method==='POST'){
      assert.equal(options.headers['x-upsert'],'false');
      if(mode==='upload')return new Response(null,{status:403});
      if(store.has(url))return new Response(null,{status:409});
      store.set(url,options.body);
      return new Response(null);
    }
    const data=store.get(url.replace('/public/','/'));
    assert.ok(data);
    if(mode==='mismatch')return image(readFileSync(new URL('../android-chrome-192x192.png',import.meta.url)));
    return image(data);
  });
  const save=()=>mirrorDevice(product,'https://test.invalid',{Authorization:'test'});
  const result=await save();
  assert.deepEqual(result.images.map(i=>i.color),['blue','red']);
  assert.match(result.images[0].url,/^devices\/PELEPHONE-123\/[a-f0-9]{64}\.png$/);
  assert.deepEqual(await save(),result);
  for(mode of ['redirect','html','partial','upload','mismatch']){
    await assert.rejects(save,/הדגם לא עודכן/);
  }
  assert.ok(product.images.every(i=>i.url.startsWith('https://www.pelephone.co.il/')));
});
