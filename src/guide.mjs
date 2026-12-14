// Source conventions: H2 chapters, H3 device names, standalone URL autolinks.
export function guide(p,{url,esc,crumbs,topic,tags}){
  const chapters=p.toc.filter(h=>h.tag==='h2');
  const devices=p.toc.filter(h=>h.tag==='h3');
  const links=chapters.map((h,i)=>`<a href="#s${i+1}">${esc(h.label)}</a>`).join('');
  const [intro,...parts]=p.html.split(/(?=<h2 )/);
  let groups=0;
  const sections=parts.map((part,i)=>{
    const [lead,...panels]=part.split(/(?=<h3 )/);
    let body=lead;
    if(panels.length){
      if(++groups>1||panels.length!==devices.length)throw Error('设备标题须放在同一个章节');
      body+='<div class="tabs" role="tablist" aria-label="设备选择" hidden>'+devices.map((h,j)=>
        `<button role="tab" id="tab${j}" aria-controls="dev${j}" aria-selected="${j===0}">${esc(h.label)}</button>`).join('')+'</div>';
      body+=panels.map((html,j)=>`<div class="device" id="dev${j}" role="tabpanel" aria-labelledby="tab${j}">${html}</div>`).join('');
    }
    return `<section id="s${i+1}">${body}</section>`;
  }).join('').replaceAll('<p>[待核验]</p>','<div class="pending">相关商业资源待核验，暂不展示。</div>')
    .replace(/<p><a href="(https:\/\/[^"]+)">\1<\/a><\/p>/g,
    '<div class="url"><a href="$1" target="_blank" rel="noopener noreferrer">$1</a><button class="copy" aria-live="polite" hidden>复制</button></div>');
  return `<div class="guide"><div class="guide-body"><div class="crumb">${crumbs}<a href="${url(topic.path)}">${topic.title}</a> / 教程 ${esc(p.number)}</div>
  <div class="layout"><article><span class="tag">${esc(p.tags[0])} · 教程 ${esc(p.number)}</span>
  <h1>${esc(p.title)}</h1><div class="meta">硅基笔记 · <time>${p.date}</time><button id="copy">复制链接</button></div>
  <details class="mobile-toc"><summary>本文目录</summary>${links}</details>
  <div class="intro">${intro}</div>${sections}${tags(p.tags)}</article>
  <aside class="toc"><b>本文目录</b>${links}</aside></div></div></div>`;
}
