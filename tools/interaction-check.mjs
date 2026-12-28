// Executes actual app module with a small synthetic DOM. Browser/layout verification is separate.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class El {
 constructor(){this.value='';this.dataset={};this.hidden=false;this.textContent='';this.attributes={};this.handlers={};this.options=[];this.tabIndex=0}
 addEventListener(k,v){this.handlers[k]=v}
 fire(k,event={}){this.handlers[k]?.({preventDefault(){},...event})}
 setAttribute(k,v){this.attributes[k]=v}
 getAttribute(k){return this.attributes[k]??null}
 focus(){active=this}
}
const {projects}=JSON.parse(await readFile(new URL('../src/catalog.json',import.meta.url)));
let active;
const nodes=new Map();
const get=k=>{if(!nodes.has(k))nodes.set(k,new El());return nodes.get(k)};
const cards=projects.map(p=>Object.assign(new El(),{dataset:p})),comparison=projects.map(p=>Object.assign(new El(),{dataset:{slug:p.slug}}));
const tabs=Array.from({length:3},()=>new El()),panels=Array.from({length:3},()=>new El());
get('[data-stage]').querySelectorAll=s=>s==='[role=tab]'?tabs:panels;get('[data-stage]').querySelector=()=>get('tablist');
get('#category').options=['','Desk','Shelf'].map(value=>({value}));
get('#material').options=['','Wood','Cork','Aluminium'].map(value=>({value}));
globalThis.location={search:'?category=Desk'};
globalThis.document={querySelector:get,querySelectorAll:s=>s==='[data-project]'?cards:comparison,addEventListener(){}};
await import('../src/app.mjs');
assert.equal(get('[data-results]').textContent,'2 of 4 objects');
function enter(k,v){get(k).value=v;get(k).fire('input')}
enter('#material','Aluminium');assert.equal(get('[data-results]').textContent,'1 of 4 objects');
enter('#query','shelf');assert.equal(get('[data-results]').textContent,'0 of 4 objects');assert.equal(get('[data-empty]').hidden,false);
get('[data-empty-reset]').fire('click');assert.equal(get('[data-results]').textContent,'4 of 4 objects');
tabs[1].fire('click');assert.equal(panels[1].hidden,false);assert.equal(panels[0].hidden,true);
tabs[1].fire('keydown',{key:'ArrowRight'});assert.equal(active,tabs[2]);assert.equal(tabs[2].tabIndex,0);
tabs[2].fire('keydown',{key:'Home'});assert.equal(active,tabs[0]);
enter('#first','rest');enter('#second','orbit');assert.deepEqual(comparison.filter(c=>!c.hidden).map(c=>c.dataset.slug),['rest','orbit']);
enter('#second','rest');assert.match(get('[data-comparison-status]').textContent,/different objects/);
get('[data-compare-reset]').fire('click');assert.ok(comparison.every(c=>c.hidden));
get('[data-menu]').fire('click');assert.equal(get('[data-nav]').dataset.open,'true');
console.log('PASS actual app module: URL initial state, filter empty/reset, view click/arrow/Home, comparison duplicates/reset and menu.');
