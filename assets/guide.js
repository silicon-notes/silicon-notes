(()=>{
  const root=document.querySelector('.guide');
  const tabs=[...root.querySelectorAll('[role=tab]')];
  function select(index){
    tabs.forEach((tab,i)=>{
      const active=index===i;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
    });
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>select(i);
    tab.onkeydown=e=>{
      const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:tabs.length-1}[e.key];
      if(next===undefined)return;
      e.preventDefault();
      const index=(next+tabs.length)%tabs.length;
      select(index);
      tabs[index].focus();
    };
  });
  if(tabs.length){
    select(0);
    root.querySelector('.tabs').hidden=false;
  }
  root.querySelectorAll('.copy').forEach(b=>{
    b.hidden=false;
    let timer;
    b.onclick=async()=>{
      const value=b.previousElementSibling.href;
      try{await navigator.clipboard.writeText(value)}
      catch{
        const field=document.createElement('textarea');
        field.value=value;
        field.style.position='fixed';
        document.body.append(field);
        field.select();
        let ok=false;
        try{ok=document.execCommand('copy')}finally{field.remove()}
        if(!ok){window.prompt('请复制网址',value);return}
      }
      b.textContent='已复制';
      clearTimeout(timer);
      timer=setTimeout(()=>b.textContent='复制',1800);
    };
  });
})();
