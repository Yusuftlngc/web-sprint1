import assert from 'node:assert/strict';
import { after, afterEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { BrowserRouter } from 'react-router-dom';

const dom = new JSDOM('<!doctype html><html><body><div id="test-root"></div></body></html>', {
  url: 'http://localhost:5173/'
});
for (const key of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'Event', 'MouseEvent', 'PopStateEvent', 'FormData']) {
  globalThis[key] = dom.window[key];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = await import('react-dom/client');
const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error'
});
const {MongoMemoryServer}=await import('../../backend/node_modules/mongodb-memory-server/index.js');
const {default:mongoose}=await import('../../backend/node_modules/mongoose/index.js');
const {randomBytes}=await import('node:crypto');
process.env.JWT_SECRET=randomBytes(64).toString('hex');process.env.JWT_EXPIRES_IN='1h';
const mongo=await MongoMemoryServer.create({binary:{downloadDir:fileURLToPath(new URL('../../backend/node_modules/.cache/mongodb-memory-server',import.meta.url))}});await mongoose.connect(mongo.getUri('sprint11_ui'));
const {default:User}=await import('../../backend/src/models/user-model.js');await User.init();
const {default:EventModel}=await import('../../backend/src/models/event-model.js');
const {default:app}=await import('../../backend/src/app.js');
const apiServer=app.listen(0,'127.0.0.1');await new Promise(resolve=>apiServer.once('listening',resolve));
const {client}=await server.ssrLoadModule('/src/api/client.ts');
client.defaults.baseURL='http://127.0.0.1:'+apiServer.address().port;
// Node HTTP adapter talks to the real disposable API; browser CORS is tested separately.
client.defaults.adapter='http';
globalThis.localStorage=dom.window.localStorage;
const {AuthProvider}=await server.ssrLoadModule('/src/context/AuthContext.tsx');
const { default: App } = await server.ssrLoadModule('/src/App.tsx');
const { EventsProvider } = await server.ssrLoadModule('/src/context/EventsContext.tsx');
const { validateEvent } = await server.ssrLoadModule('/src/utils/validate-event.ts');

const container = document.getElementById('test-root');
let root;

async function mount(path = '/', child = React.createElement(App)) {
  if (root) await act(() => root.unmount());
  window.history.replaceState(null, '', path);
  window.confirm = () => false;
  root = createRoot(container);
  await act(() => root.render(React.createElement(BrowserRouter, null,
    React.createElement(AuthProvider, null, React.createElement(EventsProvider, null, child)))));
}

async function route(path) {
  await act(() => {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

function control(name) {
  const field = container.querySelector(`[name="${name}"]`);
  assert(field, `Missing field ${name}`);
  return field;
}

async function fill(name, value) {
  const field = control(name);
  const prototype = field instanceof HTMLSelectElement ? HTMLSelectElement.prototype
    : field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(() => {
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(field, value);
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
}

async function click(element) {
  assert(element, 'Missing clickable element');
  await act(() => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })));
}

function link(label) {
  const element = [...container.querySelectorAll('a')].find(a => a.textContent.trim() === label);
  assert(element, `Missing link ${label}`);
  return element;
}

async function submit() { await click(container.querySelector('form button[type="submit"]')); }
const errors = () => container.querySelectorAll('.hata-metni');
const validData = { title: 'Yeni Etkinlik', category: 'Atölye', date: '2026-01-01', time: '12:00', location: 'Lab 1', capacity: '25', description: 'Birlikte öğrenme ve uygulama etkinliği.' };

afterEach(async () => {
  if (root) { await act(() => root.unmount()); root = undefined; }
  localStorage.clear();
});
after(async () => {await server.close();await new Promise(resolve=>apiServer.close(resolve));await mongoose.disconnect();await mongo.stop();dom.window.close();});


async function waitFor(check){for(let i=0;i<100;i++){if(check())return;await act(()=>new Promise(resolve=>setTimeout(resolve,20)));}assert.ok(check(),'UI condition timed out: '+container.textContent);}
async function ready(){await waitFor(()=>!container.textContent.includes('Yükleniyor'));}
const password='test-'+Date.now();
let ownId;
test('Sprint 11: real API registration, session, ownership and CRUD',async()=>{
 await mount('/admin/new');await waitFor(()=>window.location.pathname==='/login');
 await route('/register');await fill('name','Test Kullanıcı');await fill('email','ui@example.test');await fill('password',password);await fill('password2',password);await submit();await waitFor(()=>window.location.pathname==='/admin');
 assert.ok(localStorage.getItem('token'));assert.match(container.textContent,/Test Kullanıcı/);
 await mount('/admin');await ready();assert.equal(window.location.pathname,'/admin');assert.match(container.textContent,/Test Kullanıcı/);
 await route('/admin/new');for(const [name,value] of Object.entries({...validData,date:'2099-12-10'}))await fill(name,value);
 const form=container.querySelector('form');await act(()=>{form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});await waitFor(()=>window.location.pathname==='/admin');
 assert.equal(await EventModel.countDocuments(),1);assert.match(container.textContent,/Yeni Etkinlik/);const event=await EventModel.findOne();ownId=String(event._id);assert.equal(event.toJSON().date,'10-12-2099');assert.equal(event.capacity,25);
 await route('/events/'+ownId);await ready();assert.ok([...container.querySelectorAll('a')].some(a=>a.textContent.includes('güncelle')));
 await route('/admin/'+ownId+'/edit');await ready();assert.equal(control('date').value,'2099-12-10');await fill('title','Güncel Etkinlik');await submit();await waitFor(()=>window.location.pathname==='/admin');assert.match(container.textContent,/Güncel Etkinlik/);
 await route('/events');await ready();await fill('search','bulunmayacak');await waitFor(()=>container.textContent.includes('Henüz etkinlik yok.'));await fill('search','Güncel');await waitFor(()=>container.textContent.includes('Güncel Etkinlik'));
 await route('/');await ready();assert.match(container.textContent,/Güncel Etkinlik/);
 await click([...container.querySelectorAll('button')].find(b=>b.textContent==='Çıkış'));assert.equal(localStorage.getItem('token'),null);
 await route('/login');await fill('email','ui@example.test');await fill('password','wrong-password');await submit();await waitFor(()=>container.textContent.includes('E-posta ya da şifre hatalı.'));
 await route('/register');await fill('name','Test Kullanıcı');await fill('email','ui@example.test');await fill('password',password);await fill('password2',password);await submit();await waitFor(()=>container.textContent.includes('Bu e-posta zaten kayıtlı.'));
 await fill('email','other@example.test');await submit();await waitFor(()=>window.location.pathname==='/admin');assert.equal(container.querySelectorAll('.buton-sil').length,0);
 await route('/admin/'+ownId+'/edit');await ready();assert.match(container.textContent,/Bu etkinlik size ait değil/);assert.equal(container.querySelector('form'),null);
 await click([...container.querySelectorAll('button')].find(b=>b.textContent==='Çıkış'));await route('/login');await fill('email','ui@example.test');await fill('password',password);await submit();await waitFor(()=>window.location.pathname==='/admin');
 window.confirm=()=>false;await click(container.querySelector('.buton-sil'));assert.equal(await EventModel.countDocuments(),1);
 window.confirm=()=>true;await click(container.querySelector('.buton-sil'));await waitFor(()=>container.textContent.includes('Henüz etkinlik yok.'));assert.equal(await EventModel.countDocuments(),0);
 await route('/events/'+ownId);await ready();assert.match(container.textContent,/Kayıt bulunamadı/);
});
test('Expired session clears token and redirects after restoration',async()=>{localStorage.setItem('token','invalid');await mount('/admin');await waitFor(()=>window.location.pathname==='/login');assert.equal(localStorage.getItem('token'),null);});
test('API outage shows an error instead of an empty page',async()=>{const original=client.defaults.baseURL;client.defaults.baseURL='http://127.0.0.1:1';try{await mount('/events');await waitFor(()=>container.textContent.includes('Sunucuya ulaşılamadı.'));}finally{client.defaults.baseURL=original;}});
test('Form validation and date round trip',async()=>{assert.deepEqual(validateEvent(validData),{});assert.ok(validateEvent({...validData,capacity:'1.5'}).capacity);const {apiToInput,inputToApi}=await server.ssrLoadModule('/src/utils/format-date.ts');assert.equal(apiToInput('15-10-2026'),'2026-10-15');assert.equal(inputToApi('2026-10-15'),'15-10-2026');});
