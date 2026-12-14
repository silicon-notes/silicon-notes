import {guide} from './guide.mjs';
import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import {parse} from 'yaml';

const root = path.resolve('dist');
const site = (process.env.SITE_URL || '').replace(/\/+$/, '');
const repo = process.env.GITHUB_REPOSITORY || '';
if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw Error('仓库名格式错误');
if (site && !/^https?:\/\/[\w.:-]+(\/[\w.-]+)*$/.test(site)) throw Error('SITE_URL 格式错误');
const base = site ? new URL(site).pathname.replace(/\/$/, '') : '';
const url = (p='') => base + '/' + p;
const esc = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const out = (p,data) => {
  fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});
  fs.writeFileSync(path.join(root,p), data);
};
const topics = [
  ['chatgpt','ChatGPT','openai','对话技巧、研究与多模态应用'],
  ['claude','Claude','claude-color','长文分析、写作与编程协作'],
  ['gemini','Gemini','gemini-color','图文理解与 Google 生态应用'],
  ['codex','Codex','codex-color','代码生成、项目开发与自动化'],
  ['news','AI 行业动态','news','产品发布、技术进展与行业观察'],
  ['reviews','AI 模型测评','chart','用相同任务对比模型的实际表现'],
  ['tools','AI 工具与效率指南','box','工具选择、操作教程与工作流']
].map(([id,name,icon,desc],i)=>({id,name,icon,desc,title:name+(i<4?' 专区':''),path:id+'/'}));
const models=topics.slice(0,4), extras=topics.slice(4);
const byId = Object.fromEntries(topics.map(t=>[t.id,t]));
const icons = {
  arrow:'M5 12h14m-6-6 6 6-6 6', down:'M12 4v16m-6-6 6 6 6-6',
  up:'M6 18 18 6M6 6h12v12',chev:'m6 9 6 6 6-6',
  search:'M17 17l4 4M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
  moon:'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',menu:'M3 6h18M3 12h18M3 18h18',
  close:'M5 5l14 14M19 5 5 19',copy:'M9 9h11v12H9zM5 15H3V3h11v2',
  news:'M6 6H3v13a2 2 0 0 0 2 2h13a3 3 0 0 0 3-3V3H7v16a2 2 0 0 1-2 2M11 7h6m-6 5h6m-6 5h4',
  chart:'M3 4v16h18M8 15v-4m5 4V5m5 10V8',
  box:'m12 2 9 5-9 5-9-5 9-5ZM3 7v10l9 5 9-5V7M12 12v10M7.5 4.5l9 5',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14'
};
const ico = (k,n=20) => `<svg width="${n}" height="${n}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
const logo = (t,n=40) => icons[t.icon] ? `<span class="badge ${t.icon}">${ico(t.icon,24)}</span>` : `<img class="${t.icon}" width="${n}" height="${n}" alt="" src="${url('assets/'+t.icon+'.svg')}">`;
const brand=`<a class="brand" href="${url()}"><img width="36" height="36" src="${url('assets/brand.svg')}" alt="">硅基笔记</a>`;
const md=new MarkdownIt({html:false});
const posts=[];
const seen=new Set();
for(const file of fs.readdirSync('content').filter(f=>f.endsWith('.md')).sort()){
  const raw=fs.readFileSync('content/'+file,'utf8').replace(/\r\n/g,'\n');
  const m=raw.match(/^---\n([\s\S]+?)\n---\n([\s\S]*)$/);
  const check=(condition,what)=>{if(!condition)throw Error(file+' · '+what)};
  check(m,'缺少 YAML 头部');
  const p=parse(m[1],{maxAliasCount:0});
  check(typeof p.draft==='boolean','必须明确设置 draft');
  if(p.draft)continue;
  for(const key of ['title','slug','date','summary','category'])check(typeof p[key]==='string'&&p[key].trim(),key);
  check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)&&!seen.has(p.slug),'slug 无效或重复');
  seen.add(p.slug);
  check(topics.some(t=>t.id===p.category),'栏目不存在');
  check(Array.isArray(p.tags)&&p.tags.every(x=>typeof x==='string'&&x.trim()),'tags 必须是文本数组');
  check(/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&new Date(p.date).toISOString().slice(0,10)===p.date,'日期无效');
  check(m[2].trim(),'正文为空');
  const tokens=md.parse(m[2],{}), toc=[], used=new Set();
  for(const [i,t] of tokens.entries()){
    if(t.type==='heading_open'){
      check(t.tag!=='h1','正文从二级标题开始');
      if(['h2','h3'].includes(t.tag)){
        const label=tokens[i+1].content;
        const stem=label.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'section';
        let id=stem,j=1;
        while(used.has(id))id=stem+'-'+(++j);
        used.add(id);t.attrSet('id',id);toc.push({label,id,tag:t.tag});
      }
    }
    for(const c of t.children||[]){
      if(c.type==='image'){
        const src=decodeURIComponent(c.attrGet('src'));
        check(/^images\/[\w.-]+\.(png|webp|jpg|jpeg|gif|avif)$/i.test(src)&&fs.existsSync('assets/'+src),'图片不存在或路径错误 '+src);
        c.attrSet('src',url('assets/'+src)); c.attrSet('loading','lazy');
      }
      if(c.type==='link_open'&&c.attrGet('href').startsWith('/'))c.attrSet('href',base+c.attrGet('href'));
    }
  }
  posts.push({...p,path:'posts/'+p.slug+'/',toc,html:md.renderer.render(tokens,md.options,{}),text:tokens.filter(t=>t.type==='inline'||t.type==='fence').map(t=>t.content).join(' ')});
}
posts.sort((a,b)=>b.date.localeCompare(a.date));
fs.rmSync(root,{recursive:true,force:true});
fs.cpSync('assets',path.join(root,'assets'),{recursive:true,filter:f=>!path.basename(f).startsWith('.')});
const pages=[];
// 仅在审核通过后填写。空数组不会生成任何公开入口。
const modules=JSON.parse(fs.readFileSync('src/modules.json','utf8'));
const additional=Object.entries(modules).map(([name,links])=>{
  if(!links.length)return '';
  const items=links.map(({label,href,disclosure})=>{
    if(!label||!disclosure||new URL(href).protocol!=='https:')throw Error('请检查推荐地址及利益披露');
    return `<a class="entry" href="${esc(href)}" rel="sponsored nofollow noopener">${esc(label)}<p>${esc(disclosure)}</p></a>`;
  });
  return `<section><h2>${esc(name)}</h2>${items.join('')}</section>`;
}).join('');
function page(route,title,desc,body,active='',post=false,isGuide=false){
  const nav=(id,label)=>`<a href="${url(id?id+'/':'')}" ${active===id?'aria-current="page"':''}>${label}</a>`;
  const is404=route==='404.html';
  if(!is404)pages.push(route);
  const head=esc(title+' · 硅基笔记 | Silicon Notes');
  const github=repo?`<a href="https://github.com/${repo}" target="_blank" rel="noopener noreferrer">GitHub ${ico('up',15)}</a>`:'';
  out(is404?route:route+'index.html',`<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${head}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${head}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${post?'article':'website'}">
${is404?'<meta name="robots" content="noindex">':site?' <link rel="canonical" href="'+site+'/'+route+'"><meta property="og:url" content="'+site+'/'+route+'">':''}
<link rel="icon" href="${url('assets/brand.svg')}">
<script>try{document.documentElement.dataset.theme=localStorage.getItem('sn-theme')||''}catch{}</script>
<link href="${url('assets/style.css')}" rel="stylesheet"><script defer src="${url('assets/site.js')}"></script>
${isGuide?`<link href="${url('assets/guide.css')}" rel="stylesheet"><script defer src="${url('assets/guide.js')}"></script>`:''}</head>
<body data-base="${url()}"><a class="skip" href="#main">跳至正文</a>
<header><div class="wrap bar">${brand}
<nav id="nav" aria-label="主导航">${nav('','首页')}${nav('news','AI 动态')}
<details class="drop ${models.some(t=>t.id===active)?'selected':''}"><summary>模型专区 ${ico('chev',14)}</summary><div>${models.map(t=>nav(t.id,logo(t,21)+t.name)).join('')}</div></details>
${nav('reviews','模型测评')}${nav('tools','工具指南')}${nav('about','关于')}</nav>
<div class="actions"><button class="find" data-search aria-label="搜索笔记">${ico('search',18)}<span>搜索笔记</span><kbd>/</kbd></button>
<button id="theme" aria-label="切换深浅模式">${ico('moon')}${ico('sun')}</button>
<button id="menu" aria-expanded="false" aria-controls="nav" aria-label="导航菜单">${ico('menu')}${ico('close')}</button></div></div></header>
<main id="main">${body}</main>
<footer><div class="wrap"><span>© ${new Date().getUTCFullYear()} 硅基笔记 <span lang="en">Silicon Notes</span></span><div><a href="${url('about/')}">关于硅基笔记</a>${github}</div></div></footer>
<dialog aria-label="站内搜索"><div class="query">${ico('search',22)}<input type="search" autofocus aria-label="搜索关键词" placeholder="搜索栏目、文章或标签" autocomplete="off"><button aria-label="关闭搜索" id="close">${ico('close')}</button></div><div class="results" aria-live="polite"></div></dialog>
</body></html>`);
}
const cards=ts=>ts.map(t=>`<a class="card" href="${url(t.path)}">${logo(t)}<div><h3>${t.name}</h3><p>${t.desc}</p></div>${ico('up',20)}</a>`).join('');
const postList=ps=>ps.map(p=>`<a class="entry" href="${url(p.path)}" data-tags="${esc(JSON.stringify(p.tags))}"><small>${byId[p.category].name} · ${p.date}</small><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></a>`).join('');
const slogan='追踪 AI 动态，实测主流模型，分享工具指南与技术教程。';
page('','首页',slogan,`<section class="hero"><div class="wrap">
<div class="intro"><div class="eyebrow">SILICON NOTES</div><h1>硅基笔记<span></span></h1>
<p class="wide"><span>追踪 AI 动态，实测主流模型，</span><span>分享工具指南与技术教程。</span></p><p class="compact">AI 动态与主流模型实测<br>实用工具指南与技术教程</p><div class="cta"><a class="button primary" href="#models">浏览专区 ${ico('down',17)}</a>
<button class="button" data-search>${ico('search',17)}搜索笔记</button></div></div>
<img class="art" src="${url('assets/stack.svg')}" width="660" height="400" alt=""></div></section>
<div class="wrap home"><section id="models"><h2>模型专区</h2><div class="grid models">${cards(models)}</div></section>
<section><h2>专题导航</h2><div class="grid extras">${cards(extras)}</div></section>
${posts.length?'<section><h2>最新笔记</h2>'+postList(posts.slice(0,6))+'</section>':''}${additional}</div>`);
const crumbs=`<a href="${url()}">首页</a> <span>/</span> `;
const tags=arr=>`<div class="tags">${arr.map(x=>`<a href="${url('tags/')}?tag=${encodeURIComponent(x)}"># ${esc(x)}</a>`).join('')}</div>`;
for(const t of topics){
  const ps=posts.filter(p=>p.category===t.id);
  const list=ps.length? tags([...new Set(ps.flatMap(p=>p.tags))])+postList(ps):`<div class="empty">${ico('book',36)}<h2>首篇笔记正在准备中</h2><a href="${url()}#models">浏览其他栏目 ${ico('arrow',16)}</a></div>`;
  page(t.path,t.title,t.desc,`<div class="wrap inner"><div class="crumbs">${crumbs}${t.title}</div><div class="section-head">${logo(t,46)}<h1>${t.title}</h1></div><p class="lead">${t.desc}</p>${list}</div>`,t.id);
}
page('tags/','标签索引','根据主题标签浏览笔记。',`<div class="wrap inner"><div class="crumbs">${crumbs}标签索引</div><h1 id="tagTitle">标签索引</h1>${tags([...new Set(posts.flatMap(p=>p.tags))])}${postList(posts)}<p id="noTags" hidden>暂无匹配的笔记。</p></div>`,'tags');
for(const p of posts){
  const t=byId[p.category];
  if(p.layout==='device-guide'){
    page(p.path,p.title,p.summary,guide(p,{url,esc,crumbs,topic:t,tags}),t.id,true,true);
    continue;
  }
  const toc=p.toc.length?`<aside><strong>本篇目录</strong>${p.toc.map(h=>`<a class="${h.tag}" href="#${encodeURIComponent(h.id)}">${esc(h.label)}</a>`).join('')}</aside>`:'';
  page(p.path,p.title,p.summary,`<div class="wrap inner"><div class="crumbs">${crumbs}<a href="${url(t.path)}">${t.title}</a></div>
<div class="reading"><article><h1>${esc(p.title)}</h1><div class="meta"><time>${p.date}</time> · 硅基笔记 <button id="copy">${ico('copy',16)}复制链接</button></div>${tags(p.tags)}<div class="prose">${p.html}</div></article>${toc}</div></div>`,t.id,true);
}
const about='硅基笔记（Silicon Notes）是一个独立的中文 AI 知识站。';
page('about/','关于硅基笔记',about,`<div class="wrap inner about"><div class="crumbs">${crumbs}关于</div><h1>关于硅基笔记</h1><div class="prose"><p>${about}这里记录模型更新、工具实测和解决具体问题的步骤。</p>
<h2>我们关注什么</h2><p>同一个任务，换一个模型，结果会差多少？一款新工具能帮人省下哪一步？我们从这些问题出发，尽量写清测试条件、操作过程和使用限制。</p>
<h2>阅读与引用</h2><p>从<a href="${url()}#models">模型专区</a>选择产品，或用搜索查找主题。在知乎等平台引用时，可用文章标题下的「复制链接」获取原文地址，并注明作者和出处。</p><p>本站独立运营，与所提及的产品及厂商无隶属关系。</p></div></div>`,'about');
page('404.html','没有找到页面','该页面不存在。',`<div class="wrap inner empty"><h1>页面未找到</h1><a class="button primary" href="${url()}">返回首页</a></div>`,'404');
const index=[...topics.map(t=>({title:t.title,summary:t.desc,path:t.path})),{title:'关于硅基笔记',summary:about,path:'about/'},...posts.map(({title,summary,tags,path,text,category})=>({title,summary,tags,path,text,topic:byId[category].name}))];
out('search.json',JSON.stringify(index));
if(site)out('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(p=>'<url><loc>'+site+'/'+p+'</loc></url>').join('')+'</urlset>');
out('.nojekyll','');
console.log('生成',pages.length,'个页面及 404 页，正式笔记',posts.length,'篇。');
