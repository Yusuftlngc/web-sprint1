import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import User from '../src/models/user-model.js';
import Event from '../src/models/event-model.js';

// Never connect to the developer's .env database. Each run owns a disposable MongoDB.
test('Sprint 10 gerçek HTTP ve MongoDB sözleşmesi', { timeout: 180000 }, async (t) => {
  process.env.JWT_SECRET = randomBytes(64).toString('hex');
  process.env.JWT_EXPIRES_IN = '1h';
  const mongo = await MongoMemoryServer.create();
  t.after(async () => { await mongoose.disconnect(); await mongo.stop(); });
  const uri = mongo.getUri('kampus_test_contract');
  await mongoose.connect(uri);
  await User.init();
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const password = randomBytes(18).toString('hex');
  const request = async (method, path, body, auth) => {
    const headers = { 'Content-Type': 'application/json' };
    if (auth !== undefined) headers.Authorization = auth;
    const response = await fetch(base + path, { method, headers, ...(body === undefined ? {} : {body:JSON.stringify(body)}) });
    const text = await response.text();
    assert.ok(!text.includes('passwordHash'), 'passwordHash must never appear in HTTP responses');
    const json = text ? JSON.parse(text) : null;
    return { status:response.status, json, text };
  };
  let a,b,tokenA,tokenB,eventId;
  const event = {title:'Auth Atölyesi',category:'Atölye',date:'10-12-2026',capacity:20};
  await t.test('register 201; normalize; yalnız _id/name/email; 409; eksik/kısa/tip hatası 400',async()=>{
    const r=await request('POST','/auth/register',{name:' A ',email:' A@EXAMPLE.TEST ',password});
    assert.equal(r.status,201); a=r.json; assert.deepEqual(Object.keys(a).sort(),['_id','email','name']);assert.equal(a.email,'a@example.test');assert.equal(a.name,'A');
    assert.equal((await request('POST','/auth/register',{name:'A',email:'A@example.test',password})).status,409);
    for(const body of [{},{name:'A',email:'x@test.test'},{name:'A',email:'x@test.test',password:'12345'},{name:'A',email:'x@test.test',password:'x'.repeat(73)},{name:'A',email:'x@test.test',password:'ü'.repeat(37)},{name:' ',email:'x@test.test',password},{name:'A',email:{bad:true},password}])assert.equal((await request('POST','/auth/register',body)).status,400);
    const rB=await request('POST','/auth/register',{name:'B',email:'b@example.test',password});assert.equal(rB.status,201);b=rB.json;
  });
  await t.test('eşzamanlı kayıt 201 + 409 (unique index yarış koruması)',async()=>{
    const input={name:'Race',email:'race@example.test',password};
    const rs=await Promise.all([request('POST','/auth/register',input),request('POST','/auth/register',input)]);
    assert.deepEqual(rs.map(r=>r.status).sort(),[201,409]);
  });
  await t.test('DB bcrypt cost 10; timestamps; User toJSON güvenli; zorunlu alanlar',async()=>{
    const u=await User.findById(a._id); assert.notEqual(u.passwordHash,password);assert.equal(bcrypt.getRounds(u.passwordHash),10);assert.ok(await bcrypt.compare(password,u.passwordHash));
    assert.ok(u.createdAt instanceof Date && u.updatedAt instanceof Date);assert.ok(!('passwordHash' in u.toJSON()));assert.ok(!('__v' in u.toJSON()));
    const err=new User({}).validateSync();for(const key of ['name','email','passwordHash'])assert.ok(err.errors[key]);
  });
  await t.test('login 200 token/user; sub; 1 saat; yanlış parola/olmayan email aynı 401',async()=>{
    const r=await request('POST','/auth/login',{email:' A@EXAMPLE.TEST ',password});assert.equal(r.status,200);tokenA=r.json.token;assert.deepEqual(r.json.user,a);
    const payload=jwt.verify(tokenA,process.env.JWT_SECRET);assert.equal(payload.sub,a._id);assert.equal(payload.exp-payload.iat,3600);
    const rb=await request('POST','/auth/login',{email:b.email,password});assert.equal(rb.status,200);tokenB=rb.json.token;
    const wrong=await request('POST','/auth/login',{email:a.email,password:password+'wrong'});const absent=await request('POST','/auth/login',{email:'absent@example.test',password});
    assert.equal(wrong.status,401);assert.equal(absent.status,401);assert.deepEqual(wrong.json,absent.json);
    assert.equal((await request('POST','/auth/login',{})).status,401);
    assert.equal((await request('POST','/auth/login',{email:a.email,password:'x'.repeat(73)})).status,401);
  });
  await t.test('/me 200; yok/bozuk/Bearersız/değiştirilmiş/yanlış secret/expired/alg none/invalid sub 401',async()=>{
    const r=await request('GET','/auth/me',undefined,`Bearer ${tokenA}`);assert.equal(r.status,200);assert.equal(r.json._id,a._id);assert.ok(!('__v' in r.json));
    const wrongSecret=jwt.sign({sub:a._id},randomBytes(64).toString('hex'),{expiresIn:'1h'});
    const expired=jwt.sign({sub:a._id},process.env.JWT_SECRET,{expiresIn:-1});
    const parts=tokenA.split('.');parts[2]=(parts[2][0]==='a'?'b':'a')+parts[2].slice(1);
    const noSignature=jwt.sign({sub:a._id},'',{algorithm:'none'});
    const invalidSub=jwt.sign({sub:'invalid'},process.env.JWT_SECRET,{expiresIn:'1h'});
    for(const auth of [undefined,'Bearer broken',tokenA,'Basic '+tokenA,'Bearer '+parts.join('.'),'Bearer '+wrongSecret,'Bearer '+expired,'Bearer '+noSignature,'Bearer '+invalidSub]) assert.equal((await request('GET','/auth/me',undefined,auth)).status,401);
    const missing=jwt.sign({sub:new mongoose.Types.ObjectId().toString()},process.env.JWT_SECRET,{expiresIn:'1h'});assert.equal((await request('GET','/auth/me',undefined,'Bearer '+missing)).status,401);
  });
  await t.test('POST/PATCH/DELETE tokensız 401; owner body yerine token; owner required ref User',async()=>{
    for(const [method,path]of [['POST','/events'],['PATCH','/events/invalid'],['DELETE','/events/invalid']])assert.equal((await request(method,path,event)).status,401);
    const r=await request('POST','/events',{...event,owner:b._id},'Bearer '+tokenA);assert.equal(r.status,201);eventId=r.json._id;assert.equal(r.json.owner,a._id);assert.equal(r.json.date,event.date);
    assert.equal(Event.schema.path('owner').options.ref,'User');assert.ok(new Event(event).validateSync().errors.owner);
  });
  await t.test('önce 404; B PATCH/DELETE 403 (boş body dahil); sahibi PATCH 200 DELETE 204',async()=>{
    const absent=new mongoose.Types.ObjectId().toString();
    for(const method of ['PATCH','DELETE'])for(const id of [absent,'invalid'])assert.equal((await request(method,'/events/'+id,{},'Bearer '+tokenA)).status,404);
    assert.equal((await request('PATCH','/events/'+eventId,{},'Bearer '+tokenB)).status,403);
    assert.equal((await request('PATCH','/events/'+eventId,{title:'Changed'},'Bearer '+tokenB)).status,403);
    assert.equal((await request('DELETE','/events/'+eventId,undefined,'Bearer '+tokenB)).status,403);
    const r=await request('PATCH','/events/'+eventId,{capacity:55},'Bearer '+tokenA);assert.equal(r.status,200);assert.equal(r.json.capacity,55);assert.equal(r.json.owner,a._id);
    for(const field of ['owner','_id','createdAt','updatedAt','__v'])assert.equal((await request('PATCH','/events/'+eventId,{[field]:b._id},'Bearer '+tokenA)).status,400);
    for(const body of [{},{capacity:-1},{category:'Konser'},{title:'ab'},{date:'31-02-2026'},{date:'2026-12-10'},{unknown:true},{'$set':{owner:b._id}}]) assert.equal((await request('PATCH','/events/'+eventId,body,'Bearer '+tokenA)).status,400);
    const del=await request('DELETE','/events/'+eventId,undefined,'Bearer '+tokenA);assert.equal(del.status,204);assert.equal(del.text,'');assert.equal((await request('GET','/events/'+eventId)).status,404);
  });
  await t.test('Sprint 9 GET açık: health, sıralama, detail, arama, kategori, birleşik filtre, upcoming ve tarih',async()=>{
    const health=await request('GET','/health');assert.equal(health.status,200);assert.equal(health.json.student,'2321032005');assert.equal(health.json.status,'ok');assert.equal(new Date(health.json.time).toISOString(),health.json.time);
    const docs=await Event.insertMany([{...event,title:'Geçmiş',date:'01-01-2020',owner:a._id},{...event,title:'Future [Atölye]',date:'01-01-2099',owner:a._id},{...event,title:'Future Seminer',category:'Seminer',date:'02-01-2099',owner:a._id}]);
    const list=await request('GET','/events');assert.equal(list.status,200);assert.equal(list.json.length,3);assert.equal(list.json[0].title,'Geçmiş');
    const detail=await request('GET','/events/'+docs[1]._id);assert.equal(detail.status,200);assert.equal(detail.json.date,'01-01-2099');
    for(const [query,count]of [['search=future',2],['category='+encodeURIComponent('Atölye'),2],['search=future&category='+encodeURIComponent('Atölye'),1],['search='+encodeURIComponent('[Atölye]'),1],['search=nomatch',0]]){const r=await request('GET','/events?'+query);assert.equal(r.status,200);assert.equal(r.json.length,count);}
    const upcoming=await request('GET','/events/upcoming');assert.equal(upcoming.status,200);assert.deepEqual(upcoming.json.map(e=>e.title),['Future [Atölye]','Future Seminer']);
    for(const body of [{},{...event,title:'ab'},{...event,capacity:-1},{...event,category:'Konser'},{...event,date:'31-02-2026'},{...event,description:'x'.repeat(501)}])assert.equal((await request('POST','/events',body,'Bearer '+tokenA)).status,400);
    const invalid=await fetch(base+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"name":'});assert.equal(invalid.status,400);
  });
  await t.test('seed yalnız ayrı DB: güvenlik kilidi, tekrar çalıştırma, hash ve altı owner',async()=>{
    for(const [db,mode,flag]of [['kampus','test','true'],['kampus_test_forbidden','production','true'],['kampus_dev','development','false']]){
      const result=spawnSync(process.execPath,['src/seed.js'],{cwd:process.cwd(),env:{...process.env,MONGODB_URI:mongo.getUri(db),NODE_ENV:mode,ALLOW_SEED_RESET:flag},encoding:'utf8'});assert.equal(result.status,1);
    }
    const env={...process.env,MONGODB_URI:uri,NODE_ENV:'test',ALLOW_SEED_RESET:'true'};
    for(let i=0;i<2;i++){const result=spawnSync(process.execPath,['src/seed.js'],{cwd:process.cwd(),env,encoding:'utf8'});assert.equal(result.status,0,'seed must succeed on disposable test DB');assert.equal(await User.countDocuments(),1);assert.equal(await Event.countDocuments(),6);}
    const seed=await User.findOne();assert.equal(bcrypt.getRounds(seed.passwordHash),10);assert.equal(await Event.countDocuments({owner:seed._id}),6);
  });
  await t.test('server JWT_SECRET yokken DB bağlantısından önce kapanır',async()=>{
    const result=spawnSync(process.execPath,['src/server.js'],{cwd:process.cwd(),env:{...process.env,JWT_SECRET:'',MONGODB_URI:'mongodb://127.0.0.1:1/kampus_test'},encoding:'utf8',timeout:5000});assert.equal(result.status,1);assert.ok(!result.stdout.includes('MongoDB'));assert.ok(!result.stderr.includes(process.env.JWT_SECRET));
  });
});
