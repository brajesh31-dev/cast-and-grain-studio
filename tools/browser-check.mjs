// Actual local HTTP browser verification. Requires existing Chrome; no downloads.
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,readdir,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join,relative,extname} from 'node:path';
import assert from 'node:assert/strict';

const site=resolve(process.argv[2]||'site');
const content=JSON.parse(await readFile(new URL('../src/catalog.json',import.meta.url),'utf8'));
const prefix=new URL(content.base_url).pathname;
const chrome=process.env.BROWSER||'chromium';
const version=spawnSync(chrome,['--version'],{encoding:'utf8'});
assert.equal(version.status,0,'Existing Chrome required; no browser download performed. '+(version.stderr||version.error||''));
const type={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(!url.pathname.startsWith(prefix)||req.method!=='GET')throw Error('Invalid local request');
    const local=decodeURIComponent(url.pathname.slice(prefix.length));
    let path=resolve(site,local);
    if(path!==site&&!path.startsWith(site+'/'))throw Error('Path escape');
    let code=200;
    try{if((await stat(path)).isDirectory())path=join(path,'index.html');await stat(path)}
    catch{path=join(site,'404.html');code=404}
    if(url.pathname.endsWith('/favicon.ico')){res.writeHead(204);res.end();return}
    const body=await readFile(path);
    res.writeHead(code,{'Content-Type':type[extname(path)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body);
  }catch{res.writeHead(400);res.end()}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
const origin='http://127.0.0.1:'+server.address().port,base=origin+prefix;
const profile=await mkdtemp(join(tmpdir(),'cast-grain-browser-'));
const browser=spawn(chrome,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws,id=0;const pending=new Map(),errors=[],external=[],badResponses=[],downloads=[];
const request=(method,params={})=>new Promise((resolve,reject)=>{const serial=++id;const timer=setTimeout(()=>{pending.delete(serial);reject(Error('CDP timeout '+method))},20000);pending.set(serial,{resolve,reject,timer});ws.send(JSON.stringify({id:serial,method,params}))});
// Runtime.evaluate is used only by fixed, authored expressions. Values such
// as DOM selectors, input text and route names are never interpolated into
// executable code: CDP passes them as structured call arguments.
const evaluate=async expression=>{const r=await request('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value};
const operations=Object.freeze({
  ready:'function(pathname){return document.readyState==="complete"&&location.pathname===pathname}',
  clickPoint:'function(selector){const el=document.querySelector(selector);if(!el||el.hidden)throw Error("Missing visible click target");el.scrollIntoView({block:"center",behavior:"instant"});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}}',
  enter:'function(selector,value){const el=document.querySelector(selector);if(!el)throw Error("Missing input target");el.value=value;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))}'
});
async function invoke(operation,...values){
  assert.ok(Object.hasOwn(operations,operation),'Unknown fixed browser operation');
  const global=await request('Runtime.evaluate',{expression:'globalThis'});
  const objectId=global.result.objectId;
  assert.ok(objectId,'Browser global object unavailable');
  try{
    const r=await request('Runtime.callFunctionOn',{objectId,functionDeclaration:operations[operation],arguments:values.map(value=>({value})),awaitPromise:true,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
    return r.result.value;
  }finally{await request('Runtime.releaseObject',{objectId})}
}
const wait=async(fn,message)=>{for(let n=0;n<100;n++){if(await fn())return;await sleep(40)}throw Error(message)};
async function viewport(width,reduced){
  await request('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await request('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
}
async function navigate(path){
  await request('Page.navigate',{url:base+path});
  const pathname=new URL(base+path).pathname;
  await wait(async()=>await invoke('ready',pathname), 'Page load timeout: '+path);
}
async function click(selector){
  const pt=await invoke('clickPoint',selector);
  await request('Input.dispatchMouseEvent',{type:'mousePressed',x:pt.x,y:pt.y,button:'left',buttons:1,clickCount:1});
  await request('Input.dispatchMouseEvent',{type:'mouseReleased',x:pt.x,y:pt.y,button:'left',buttons:0,clickCount:1});
}
async function tap(selector){
  const pt=await invoke('clickPoint',selector);
  await request('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  try{
    await request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pt.x,y:pt.y,id:1}]});
    await request('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await sleep(180);
  }finally{await request('Emulation.setTouchEmulationEnabled',{enabled:false})}
}
async function enter(selector,value){
  await invoke('enter',selector,value);
}
async function key(key,code=key){
  await request('Input.dispatchKeyEvent',{type:'rawKeyDown',key,code});
  await request('Input.dispatchKeyEvent',{type:'keyUp',key,code});
}
try{
  let port;
  for(let i=0;i<100;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{if(browser.exitCode!==null)break;await sleep(100)}}
  assert.ok(port,'Existing Chrome did not start; no installer was attempted');
  let target;for(let i=0;i<100;i++){try{target=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page');if(target)break}catch{}await sleep(100)}
  assert.ok(target?.webSocketDebuggerUrl,'No browser debugging target');
  ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
  ws.addEventListener('message',e=>{
    const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description??m.params.exceptionDetails?.text);
    if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(x=>x.value??x.description).join(' '));
    if(m.method==='Network.requestWillBeSent'){const u=m.params.request.url;if(!u.startsWith(base)&&u!=='about:blank'&&!u.startsWith('data:'))external.push(u)}
    if(m.method==='Network.responseReceived'&&m.params.response.status>=400&&!m.params.response.url.endsWith('/favicon.ico')&&!m.params.response.url.endsWith('/missing-sample-route/'))badResponses.push(m.params.response.url+' '+m.params.response.status);
    if(m.method==='Page.downloadWillBegin'||m.method==='Browser.downloadWillBegin')downloads.push(m.params.url);
  });
  for(const domain of ['Page','Runtime','Network'])await request(domain+'.enable');
  await request('Browser.setDownloadBehavior',{behavior:'deny',eventsEnabled:true});
  const pages=['','work/',...content.projects.map(c=>'work/'+c.slug+'/'),'compare/','about/','privacy/','404.html'];
  let combinations=0;
  for(const width of [930,390,320])for(const reduced of [false,true]){
    await viewport(width,reduced);
    for(const path of pages){
      await navigate(path);
      const report=await evaluate(`(async()=>{for(const i of document.images)i.loading='eager';const imgs=await Promise.all([...document.images].map(async i=>{try{await i.decode();return i.naturalWidth>0}catch{return false}}));return {width:innerWidth,scroll:document.documentElement.scrollWidth,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,images:imgs.every(Boolean),h1:document.querySelectorAll('h1').length,main:!!document.querySelector('main#main')}})()`);
      assert.equal(report.width,width,path);assert.ok(report.scroll<=width+1,'Horizontal overflow '+path+' @'+width+' '+report.scroll);
      assert.equal(report.reduced,reduced);assert.ok(report.images&&report.main&&report.h1===1,path+' entrypoint');
      combinations++;
    }
  }
  await viewport(930,false);await navigate('work/');
  const count=()=>evaluate("document.querySelector('[data-results]').textContent");
  assert.equal(await count(),'4 of 4 objects');
  await enter('#category','Desk');assert.equal(await count(),'2 of 4 objects');
  await enter('#material','Aluminium');assert.equal(await count(),'1 of 4 objects');
  await enter('#query','shelf');assert.equal(await count(),'0 of 4 objects');
  assert.equal(await evaluate("document.querySelector('[data-empty]').hidden"),false);
  await click('[data-empty-reset]');assert.equal(await count(),'4 of 4 objects');
  await navigate('work/?category=Shelf&material=Wood');assert.equal(await count(),'1 of 4 objects');
  assert.equal(await evaluate("document.querySelector('[data-project]:not([hidden])').dataset.slug"),'span');
  await navigate('work/orbit/');await click('#tab-1');
  assert.equal(await evaluate("document.querySelector('#panel-1').hidden"),false);
  assert.equal(await evaluate("document.querySelector('#panel-0').hidden"),true);
  await evaluate("document.querySelector('#tab-1').focus()");await key('ArrowRight');
  assert.equal(await evaluate("document.activeElement.id"),'tab-2');
  assert.equal(await evaluate("document.querySelector('#panel-2').hidden"),false);
  await key('Home');assert.equal(await evaluate("document.activeElement.id"),'tab-0');
  await navigate('compare/');await enter('#first','rest');await enter('#second','orbit');
  const selected=()=>evaluate("[...document.querySelectorAll('[data-comparison-record]:not([hidden])')].map(e=>e.dataset.slug)");
  assert.deepEqual(await selected(),['rest','orbit']);
  await enter('#second','rest');assert.deepEqual(await selected(),['rest']);
  assert.match(await evaluate("document.querySelector('[data-comparison-status]').textContent"),/different objects/);
  await click('[data-compare-reset]');assert.deepEqual(await selected(),[]);
  await viewport(390,true);await navigate('work/tess/');await tap('#tab-2');
  assert.equal(await evaluate("document.querySelector('#panel-2').hidden"),false);
  await navigate('');await click('[data-menu]');assert.equal(await evaluate("document.querySelector('[data-menu]').getAttribute('aria-expanded')"),'true');await key('Escape');assert.equal(await evaluate("document.querySelector('[data-menu]').getAttribute('aria-expanded')"),'false');
  await navigate('missing-sample-route/');assert.match(await evaluate("document.querySelector('h1').textContent"),/Out of the collection/);
  assert.deepEqual(downloads,[]);assert.deepEqual(external,[]);assert.deepEqual(badResponses,[]);assert.deepEqual(errors,[]);
  console.log('PASS '+combinations+' actual route × viewport × motion checks; intersecting filters, deep link, native tabs/keyboard/touch, comparison duplicate/reset and 404; no external requests/downloads/errors.');
}finally{
  ws?.close();browser.kill('SIGTERM');
  await new Promise(r=>{if(browser.exitCode!==null)r();else{browser.once('exit',r);setTimeout(r,2000)}});
  await sleep(200);await rm(profile,{recursive:true,force:true,maxRetries:8,retryDelay:100});
  await new Promise(r=>server.close(r));
}
