import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {parse} from 'yaml';

const fixture=fs.readFileSync('templates/article.md','utf8');
const live=fixture.replace('draft: true','draft: false').replace('replace-with-stable-slug','qa-example');
const base='https://example.org/silicon-notes';
function build(t,files={}){
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'sn-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  fs.cpSync('assets',cwd+'/assets',{recursive:true});
  fs.writeFileSync(cwd+'/assets/images/qa.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'));
  fs.mkdirSync(cwd+'/content');
  fs.mkdirSync(cwd+'/src');
  fs.copyFileSync('src/modules.json',cwd+'/src/modules.json');
  for(const [name,s] of Object.entries(files))fs.writeFileSync(cwd+'/content/'+name+'.md',s);
  const result=spawnSync(process.execPath,[path.resolve('src/build.mjs')],{cwd,encoding:'utf8',env:{...process.env,SITE_URL:base,GITHUB_REPOSITORY:'example/silicon-notes'}});
  const read=name=>fs.readFileSync(cwd+'/dist/'+name,'utf8');
  return {read,...result};
}
test('发布配置只接受 main 与手动触发',()=>{
  const config=parse(fs.readFileSync('.github/workflows/pages.yml','utf8'));
  assert.deepEqual(config.on.push.branches,['main']);
  assert.equal(config.jobs.deploy.needs,'build');
  assert.equal(config.permissions.contents,'read');
});
test('九个栏目与项目子路径，草稿不进入索引',t=>{
  const r=build(t,{draft:fixture});
  assert.equal(r.status,0,r.stderr);
  for(const page of ['','chatgpt/','claude/','gemini/','codex/','news/','tools/','reviews/','about/','tags/']){
    assert.ok(r.read(page+'index.html').includes('href="'+base+'/'+page+'"'));
  }
  assert.match(r.read('404.html'),/\/silicon-notes\/assets\/style.css/);
  assert.equal(JSON.parse(r.read('search.json')).length,8);
  assert.doesNotMatch(r.read('sitemap.xml'),/posts\//);
});
test('模板可生成稳定地址、图片、目录、标签与全文索引',t=>{
  const r=build(t,{post:live+'\n## 同名\n\n## 同名\n\n![配图](images/qa.png)\n\n全文搜索特征\n\n<script>alert(1)</script>'});
  assert.equal(r.status,0,r.stderr);
  const html=r.read('posts/qa-example/index.html');
  assert.ok(html.includes('src="/silicon-notes/assets/images/qa.png"'));
  assert.ok(html.includes('id="同名-2"')&&html.includes('<aside>'));
  assert.ok(html.includes('/silicon-notes/tags/?tag='));
  assert.ok(!html.includes('<script>alert'));
  assert.ok(r.read('search.json').includes('全文搜索特征'));
  assert.ok(r.read('sitemap.xml').includes(base+'/posts/qa-example/'));
  assert.ok(r.read('tools/index.html').includes('/posts/qa-example/'));
});
for(const [name,data] of Object.entries({
  '重复地址':{a:live,b:live},'非法地址':{a:live.replace('qa-example','../x')},
  '错误分类':{a:live.replace('category: tools','category: other')},
  '丢失图片':{a:live+'\n![图](images/not-found.webp)'},'未声明草稿状态':{a:live.replace('draft: false','')}
})){
  test('阻止发布 · '+name,t=>assert.notEqual(build(t,data).status,0));
}

test('001 教程的设备、官方链接、原文和索引',t=>{
  const source=fs.readFileSync('content/001-chatgpt-start.md','utf8');
  const r=build(t,{guide:source});
  assert.equal(r.status,0,r.stderr);
  const path='posts/chatgpt-start/';
  const html=r.read(path+'index.html');
  assert.equal(html.match(/role="tabpanel"/g).length,3);
  assert.equal(html.match(/class="copy"/g).length,4);
  assert.match(html,/下载安装谷歌邮箱 App/);
  assert.match(html,/好家伙，最难的两步直接给我跳过去了。/);
  assert.equal(html.match(/<section id="s[1-4]"/g).length,4);
  for(const file of ['index.html','chatgpt/index.html','sitemap.xml','search.json']){
    assert.ok(r.read(file).includes(path));
  }
  for(const link of ['https://v1.xiaozhu235.com/zhuce/cd=IUugyryw','https://v1.xiaozhu235.com/zhuce/cd=A4hWuGwR','https://zhiheai.vip']){
    assert.ok(html.includes('href="'+link+'"'));
  }
  assert.match(html,/如果注册有困难，也可以直接选择购买成品账号/);
  assert.match(html,/有质保且稳定/);
  assert.match(html,/我们可以用我刚才推荐的资源网站里面的共享美区id来下载ChatGPT/);
  assert.match(html,/大概过程：注册账号——阅读对应设备的使用教程——购买节点/);
  assert.doesNotMatch(html,/相关商业资源待核验，暂不展示/);
});
