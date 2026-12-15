import sharp from 'sharp';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {WORKS} from '../src/data/works.ts';

const html=await readFile('dist/index.html','utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const base='__SITE_ORIGIN__';
const write=(name,data)=>writeFile('dist/'+name,data);
for(const folder of ['books','thumb','share'])await mkdir('dist/'+folder,{recursive:true});
const paths=['/'];
function page(path,title,desc,image){
  const meta=`<link rel="canonical" href="${base+path}">
<meta name="description" content="${desc}">
<meta property="og:title" content="${title}">
<meta property="og:type" content="${path==='/'?'website':'book'}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${base+path}">
<meta property="og:image" content="${base}/share/${image}.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">`;
  return html.replace(/<title>.*?<\/title>/,'<title>'+title+'</title>').replace(/<meta name="description"[^>]+>/,meta);
}
const shop=sharp('public/art/shop.webp');
await shop.clone().resize(1200,630).jpeg().toFile('dist/share/shop.jpg');
await shop.clone().resize(180,180,{position:'right'}).png().toFile('dist/apple-touch-icon.png');
await write('index.html',page('/','灯火 · 纪念东野圭吾','一间深夜不熄灯的书店。翻阅东野圭吾的 106 部著作，为你记得的那本书留一盏灯。','shop'));
for(const w of WORKS){
  const path='/books/'+w.id;
  paths.push(path);
  const art=sharp('public/art/'+w.id+'.webp');
  await art.clone().resize(420,210).webp({quality:78}).toFile('dist/thumb/'+w.id+'.webp');
  await art.clone().resize(1200,630).jpeg({quality:87}).toFile('dist/share/'+w.id+'.jpg');
  const name=escape(w.zh), desc=escape(w.teaser);
  const content=`<article id="staticBook" class="wrap section"><h1>${name}</h1><p lang="ja">${escape(w.ja)}</p><p>东野圭吾 · ${w.year} 年初版</p><img src="/art/${w.id}.webp" alt="${name}"><p>${desc}</p><a href="/">回到灯火书店</a></article>`;
  const doc=page(path,name+' · 东野圭吾 · 灯火',desc,w.id)
    .replace('<head>','<head><base href="/">')
    .replace('<body id="top">','<body id="top">'+content)
    .replace('<main id="main"','<main hidden id="main"');
  await write('books/'+w.id+'.html',doc);
}
await write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+base+p+'</loc></url>').join('')+'</urlset>');
await write('robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+base+'/sitemap.xml\n');
