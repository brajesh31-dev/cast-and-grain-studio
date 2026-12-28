export function filterProjects(projects,{category='',material='',query=''}={}){
 const needle=String(query).trim().toLowerCase().slice(0,120);
 return projects.filter(p=>(!category||p.category===category)&&(!material||p.material===material)&&(!needle||[p.name,p.descriptor,p.summary,p.material,p.category].join(' ').toLowerCase().includes(needle)));
}
export function compareProjects(projects,selected){
 const allowed=new Set(projects.map(p=>p.slug));
 const ids=[...new Set(Array.isArray(selected)?selected:[])].filter(id=>allowed.has(id));
 return ids.slice(0,2).map(id=>projects.find(p=>p.slug===id));
}
export function stageIndex(index,count=3){
 return Number.isInteger(index)&&index>=0&&index<count?index:0;
}
