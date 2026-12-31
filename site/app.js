import {filtered,duration,watchUrl,braveUrl,fresh,needsKoreanTranslation,translateTitleUrl,DEFAULT_SORT,DEFAULT_SHOW_SHORTS,commentUrl,parseYouTubeUrl} from "./core.js";
const $=id=>document.getElementById(id), storeKey="idle.archive.v1";
let saved={};try{saved=JSON.parse(localStorage.getItem(storeKey)||"{}")||{}}catch{}
const safeSet=v=>new Set(Array.isArray(v)?v:[]);
const seen=safeSet(saved.seen), fav=safeSet(saved.fav);
let videos=[],tab="all",limit=36,ready=false,commentWorker="";
function persist(){try{localStorage.setItem(storeKey,JSON.stringify({seen:[...seen],fav:[...fav]}));}catch{$("updated").textContent+=" ・端末への保存ができません";}}
$("sort").value=DEFAULT_SORT;
$("showShorts").checked=DEFAULT_SHOW_SHORTS;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function makeVideo(v){
 const card=el("article","video"), thumb=el("a","thumb");thumb.href=braveUrl(v.id);thumb.setAttribute("aria-label", "Braveで再生: "+v.title);
 const image=el("img");image.loading="lazy";image.decoding="async";image.alt="";if(v.thumbnail&&/^https:\/\/(?:[a-z0-9-]+\.)*(?:ytimg\.com|ggpht\.com|googleusercontent\.com)\//i.test(v.thumbnail))image.src=v.thumbnail;
 thumb.append(image,el("span","duration",duration(v.seconds)));card.append(thumb);
 const d=el("div","detail"),tags=el("div","tags");tags.append(el("span","kind",v.type||"その他"),el("span","",v.era||"未分類"));if(v.source==="cube")tags.append(el("span","cubeTag","United CUBE"));if(v.short&&v.type!=="Shorts候補")tags.append(el("span","","短尺候補"));d.append(tags);
 d.append(el("h3","jp",v.ja||v.title));if(v.ja&&v.ja!==v.title)d.append(el("p","original",v.title));
 if(needsKoreanTranslation(v)){const tr=el("a","translateLink","日本語に翻訳 ↗");tr.href=translateTitleUrl(v.title);tr.target="_blank";tr.rel="noopener noreferrer";tr.setAttribute("aria-label","日本語に翻訳: "+v.title+"（Google翻訳・別タブ）");d.append(tr);}
 const date=new Date(v.date), formatted=Number.isNaN(date.getTime())?"—":new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
 const meta=el("div","meta");meta.append(el("span","",formatted),el("span","",v.views==null?"再生回数非公開":Number(v.views).toLocaleString("ja-JP")+" 回"));d.append(meta);
 const controls=el("div","controls"),play=el("a","play","▶ Brave");play.href=braveUrl(v.id);play.setAttribute("aria-label","Braveで再生: "+v.title);
 function toggle(set,off,on,label){const b=el("button","",set.has(v.id)?on:off);b.type="button";b.setAttribute("aria-pressed",String(set.has(v.id)));b.setAttribute("aria-label",label);b.title=label;b.onclick=()=>{set.has(v.id)?set.delete(v.id):set.add(v.id);persist();render();};return b;}
 controls.append(play,toggle(seen,"○","✓","視聴済みを切り替える"),toggle(fav,"☆","★","お気に入りを切り替える"));d.append(controls);
 const url=commentUrl(commentWorker,v.id);if(url){const comments=el("a","commentLink","💬 コメント・日本語訳 ↗");comments.href=url;comments.target="_blank";comments.rel="noopener noreferrer";d.append(comments);}
 const fallback=el("a","fallback","通常のYouTubeリンク ↗");fallback.href=watchUrl(v.id);fallback.target="_blank";fallback.rel="noopener noreferrer";d.append(fallback);card.append(d);return card;
}
function render(){if(!ready)return;const result=filtered(videos,{q:$("query").value,era:$("era").value,type:$("type").value,source:$("channelSource").value,sort:$("sort").value,showShorts:$("showShorts").checked,tab,seen,fav});$("count").textContent=result.length.toLocaleString()+" 件";$("total").textContent=videos.length.toLocaleString();$("seenCount").textContent=videos.filter(v=>seen.has(v.id)).length.toLocaleString();$("favCount").textContent=videos.filter(v=>fav.has(v.id)).length.toLocaleString();$("list").replaceChildren(...result.slice(0,limit).map(makeVideo));$("more").hidden=limit>=result.length;$("more").textContent="さらに表示（"+Math.min(result.length-limit,36)+"件）";$("notice").hidden=result.length>0;$("notice").textContent="該当する動画がありません。検索条件を変更してください。";}
function resetRender(){limit=36;render();}
for(const id of ["query","era","type","channelSource","sort","showShorts"]){$(id).addEventListener(id==="query"?"input":"change",()=>{resetRender();});}
for(const button of document.querySelectorAll("[data-tab]"))button.onclick=()=>{tab=button.dataset.tab;for(const b of document.querySelectorAll("[data-tab]"))b.setAttribute("aria-pressed",String(b===button));resetRender();};
$("reset").onclick=()=>{$("query").value="";$("era").value="";$("type").value="";$("channelSource").value="";$("sort").value=DEFAULT_SORT;$("showShorts").checked=DEFAULT_SHOW_SHORTS;document.querySelector('[data-tab="all"]').click();persist();};
$("more").onclick=()=>{limit+=36;render();};
function options(id,values){const s=$(id),val=s.value;while(s.options.length>1)s.remove(1);for(const v of values){const o=el("option","",v);o.value=v;s.append(o);}if(values.includes(val))s.value=val;}
async function load(){ready=false;$("reload").disabled=true;$("count").textContent="読み込み中…";$("notice").hidden=true;try{const r=await fetch("videos.json",{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);const data=await r.json();if(!Array.isArray(data.videos)||!data.updatedAt)throw Error("not initialized");if(!fresh(data))throw Error("expired");videos=data.videos.filter(v=>/^[A-Za-z0-9_-]{11}$/.test(v.id)&&typeof v.title==="string");options("era",[...new Set(videos.map(v=>v.era).filter(Boolean))]);options("type",[...new Set(videos.map(v=>v.type).filter(Boolean))].sort());$("updated").textContent="更新: "+new Intl.DateTimeFormat("ja-JP",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Tokyo"}).format(new Date(data.updatedAt))+" JST ・日本語訳 "+videos.filter(v=>v.ja).length.toLocaleString()+"件 ・United CUBE "+videos.filter(v=>v.source==="cube").length.toLocaleString()+"件";ready=true;resetRender();}catch(e){videos=[];$("list").replaceChildren();$("total").textContent=$("seenCount").textContent=$("favCount").textContent="—";$("more").hidden=true;$("count").textContent="データ未取得";$("updated").textContent="";$("notice").hidden=false;$("notice").textContent=e.message==="expired"?"最終更新から30日が経過しました。「情報を更新」からGitHub Actionsを実行し、完了後に再読み込みしてください。":"初回データがまだ公開されていません。「情報を更新」からGitHub Actionsを実行し、完了後に再読み込みしてください。";}finally{$("reload").disabled=false;}}
async function loadCommentConfig(){try{const r=await fetch("comment-config.json",{cache:"no-store"});if(r.ok){const d=await r.json();commentWorker=d.workerUrl||"";if(ready)render();}}catch{}}
$("manualForm").addEventListener("submit",event=>{event.preventDefault();const id=parseYouTubeUrl($("manualUrl").value);if(!id){$("manualStatus").textContent="YouTube動画の正しいURLを貼り付けてください。";return;}const url=commentUrl(commentWorker,id,true);if(!url){$("manualStatus").textContent="コメントサービスの設定を読み込み中か、未設定です。再読み込みしてお試しください。";return;}$("manualStatus").textContent="動画情報とコメントを取得するページを開きます…";location.assign(url);});$("manualUrl").addEventListener("input",()=>{$("manualStatus").textContent="";});
$("reload").onclick=()=>{loadCommentConfig();load();};loadCommentConfig();load();

