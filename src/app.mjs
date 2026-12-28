import {filterProjects,compareProjects,stageIndex} from './model.mjs';
const $=s=>document.querySelector(s);
const button=$('[data-menu]'),nav=$('[data-nav]');
if(button&&nav){
 button.hidden=false;
 button.addEventListener('click',()=>{const next=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(next));nav.dataset.open=String(next)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.dataset.open==='true'){button.setAttribute('aria-expanded','false');nav.dataset.open='false';button.focus()}});
}
const filters=$('[data-filters]');
if(filters){
 const cards=[...document.querySelectorAll('[data-project]')];
 const records=cards.map(c=>({...c.dataset}));
 const category=$('#category'),material=$('#material'),query=$('#query');
 const params=new URLSearchParams(location.search);
 for(const [field,control] of [['category',category],['material',material],['query',query]]){
  const v=params.get(field)||'';
  if(field==='query')control.value=v.slice(0,120);
  else if([...control.options].some(o=>o.value===v))control.value=v;
 }
 function render(){
  const visible=new Set(filterProjects(records,{category:category.value,material:material.value,query:query.value}).map(p=>p.slug));
  cards.forEach(c=>c.hidden=!visible.has(c.dataset.slug));
  $('[data-results]').textContent=visible.size+' of '+records.length+' objects';
  $('[data-empty]').hidden=visible.size!==0;
 }
 function reset(){category.value='';material.value='';query.value='';render()}
 for(const control of [category,material,query])control.addEventListener('input',render);
 $('[data-reset]').addEventListener('click',reset);$('[data-empty-reset]').addEventListener('click',reset);
 render();filters.hidden=false;
}
const stage=$('[data-stage]');
if(stage){
 const tabs=[...stage.querySelectorAll('[role=tab]')],panels=[...stage.querySelectorAll('[role=tabpanel]')];
 if(tabs.length===panels.length&&tabs.length){
  function show(index,focus=false){
   index=stageIndex(index,tabs.length);
   tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;panels[i].hidden=i!==index});
   if(focus)tabs[index].focus();
  }
  tabs.forEach((tab,i)=>{
   tab.addEventListener('click',()=>show(i));
   tab.addEventListener('keydown',e=>{let n=i;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();show(n,true)});
  });
  show(0);stage.querySelector('[role=tablist]').hidden=false;
 }
}
const compare=$('[data-compare]');
if(compare){
 const records=[...document.querySelectorAll('[data-comparison-record]')].map(el=>({...el.dataset}));
 const first=$('#first'),second=$('#second'),status=$('[data-comparison-status]');
 function render(){
  const chosen=compareProjects(records,[first.value,second.value]);
  for(const el of document.querySelectorAll('[data-comparison-record]'))el.hidden=!chosen.some(p=>p.slug===el.dataset.slug);
  if(first.value&&first.value===second.value)status.textContent='Choose two different objects. Showing one object.';
  else status.textContent=chosen.length===2?'Two objects selected for comparison.':chosen.length===1?'Choose a second object.':'Choose two objects to compare.';
 }
 first.addEventListener('input',render);second.addEventListener('input',render);
 $('[data-compare-reset]').addEventListener('click',()=>{first.value='';second.value='';render()});
 render();compare.hidden=false;
}
