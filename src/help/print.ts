import { articles, sections, updated, version } from "./manual.ts";

const escape=(value:string)=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export function printHtml(images: Record<string,string>, web=false) {
  const link=(id:string)=>`<a href="#${id}">${escape(articles.find(a=>a.id===id)!.title)}</a>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PUNDO User Manual</title><style>
@page{size:A4;margin:16mm}
*{box-sizing:border-box} body{font:16px/1.47 Inter,"Segoe UI",Arial,sans-serif;background:#F5F9FC;color:#0B1320;margin:0}
section,nav{max-width:820px;margin:1rem auto;background:white;padding:clamp(16px,5vw,52px);border-radius:12px}
header,small{color:#0B7285;font-weight:bold;letter-spacing:.04em} h1{font-size:2.1em} h2{font-size:1.55em;line-height:1.2}
a{color:#07596B} p{margin:.75em 0} figure{margin:1em 0;break-inside:avoid} img{width:100%;max-height:74mm;object-fit:contain}
figcaption,footer{font-size:.9em;color:#405568} footer{border-top:1px solid #DBE4EB;padding-top:12px;margin-top:1.5em}
nav h3{margin:.5em 0 .1em} nav a{display:block} button{background:#0B7285;color:white;padding:12px 18px;border:0;border-radius:8px;font:inherit;cursor:pointer}
.cover{border-top:7px solid #2EC4B6} .cover header{font-size:2em} .cover strong{display:block;margin-top:2em}
@media print{button{display:none}body{background:white;font-size:11pt;line-height:1.38}
section,nav{margin:0;max-width:none;padding:0;break-before:page} .cover{break-before:auto;padding-top:55mm}
nav a{line-height:1.28}h2{margin:.6em 0}p{orphans:3;widows:3}footer{break-inside:avoid} a{text-decoration:none}}
</style></head><body>
<section class="cover"><header>PUNDO</header>Grow at your own pace<h1>User Manual</h1>
<p>Version ${version} · Updated ${updated}</p><strong>Start with your first ten minutes, or choose a topic in the contents.</strong>
<p>All examples and screenshots use fictional records. Verify estimates against your own statements.</p>
<a href="#contents">Table of contents</a> ${web?'<button onclick="window.print()">Print or save PDF</button>':""}</section>
<nav id="contents"><header>PUNDO</header><h2>Table of contents</h2>${sections.map((s,i)=>
    `<h3>${escape(s)}</h3>`+articles.filter(a=>a.group===i).map(a=>link(a.id)).join("")).join("")}</nav>
${articles.map((a,i)=>`<section id="${a.id}"><header>PUNDO &nbsp; / &nbsp; ${escape(sections[a.group])} &nbsp; / &nbsp; ${i+1}</header>
<h2>${escape(a.title)}</h2>${a.lines.map(line=>`<p>${escape(line)}</p>`).join("")}
${images[a.id]?`<figure><img src="${escape(images[a.id])}" alt="${escape(a.caption)}"><figcaption>${escape(a.caption)}</figcaption></figure>`:""}
<footer>Related articles · ${a.related.map(link).join(" · ")}<br><a href="#contents">Back to contents</a></footer></section>`).join("")}
</body></html>`;
}
