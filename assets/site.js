const $=s=>document.querySelector(s);
const base=document.body.dataset.base;
const mode=$('#theme'), menu=$('#menu'), nav=$('#nav'), drop=$('.drop');
const scheme=matchMedia('(prefers-color-scheme: dark)');
function theme(value){
  const choice=value||document.documentElement.dataset.theme||(scheme.matches?'dark':'light');
  document.documentElement.dataset.theme=choice;
  mode.setAttribute('aria-label',choice==='dark'?'切换到浅色模式':'切换到深色模式');
}
theme();
mode.onclick=()=>{
  theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
  try{localStorage.setItem('sn-theme',document.documentElement.dataset.theme)}catch{}
};
scheme.onchange=()=>{try{if(!localStorage.getItem('sn-theme'))theme(scheme.matches?'dark':'light')}catch{}};
function toggle(open){
  nav.classList.toggle('show',open);
  menu.setAttribute('aria-expanded',String(open));
  if(!open)drop.open=false;
}
menu.onclick=()=>toggle(!nav.classList.contains('show'));
document.addEventListener('click',e=>{
  if(!drop.contains(e.target))drop.open=false;
  if(!e.target.closest('header')||e.target.closest('a'))toggle(false);
});
const modal=$('dialog'), field=$('.query input'), results=$('.results');
let index;
function render(){
  const q=field.value.trim().toLowerCase();
  const words=q.split(/\s+/);
  const items=index.filter(r=>{
    const hay=[r.title,r.summary,r.topic,...(r.tags||[]),r.text].join(' ').toLowerCase();
    return words.every(w=>hay.includes(w));
  });
  results.replaceChildren();
  const title=document.createElement('small');
  title.textContent=q?(items.length?'找到 '+items.length+' 项':'没有匹配结果，试试产品名或更短的关键词'):'快速访问';
  results.append(title);
  for(const item of items.slice(0,50)){
    const link=document.createElement('a');
    link.href=base+item.path;
    const label=document.createElement('b');
    label.textContent=item.title;
    const meta=document.createElement('span');
    meta.textContent=item.summary;
    link.append(label,meta);
    results.append(link);
  }
  results.scrollTop=0;
}
async function search(){
  toggle(false);
  if(!modal.open)modal.showModal();
  field.value='';
  field.focus();
  if(!index){
    results.textContent='正在加载索引…';
    try{
      const response=await fetch(base+'search.json');
      if(!response.ok)throw Error();
      index=await response.json();
    }catch{results.textContent='索引加载失败，请检查网络后重新打开搜索。';return}
  }
  render();
}
document.querySelectorAll('[data-search]').forEach(b=>b.onclick=search);
field.oninput=()=>{if(index)render()};
$('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')toggle(false);
  if(!modal.open&&(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'))){
    e.preventDefault();search();
  }else if(modal.open){
    if(e.key==='Enter'&&e.target===field){e.preventDefault();results.querySelector('a')?.click()}
    if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();
      const links=[field,...results.querySelectorAll('a')];
      const next=links.indexOf(e.target)+(e.key==='ArrowDown'?1:-1);
      links[(next+links.length)%links.length].focus();
    }
  }
});
if($('#tagTitle')){
  const key=new URLSearchParams(location.search).get('tag');
  if(key)$('#tagTitle').textContent='# '+key;
  const entries=[...document.querySelectorAll('.entry')];
  entries.forEach(a=>a.hidden=!!key&&!JSON.parse(a.dataset.tags).includes(key));
  $('#noTags').hidden=entries.some(a=>!a.hidden);
}
if($('#copy')){
  const b=$('#copy'), initial=b.innerHTML;
  b.onclick=async()=>{
    const link=location.href.split(/[?#]/)[0];
    try{await navigator.clipboard.writeText(link);b.textContent='已复制';setTimeout(()=>b.innerHTML=initial,1600)}
    catch{window.prompt('复制本文链接',link)}
  };
}
document.querySelectorAll('.prose table').forEach(table=>{
  const wrap=document.createElement('div');
  wrap.className='table-wrap';
  table.before(wrap);wrap.append(table);
});
