export const normalize = value => String(value??"").normalize("NFKC").toLowerCase().trim();
const aliases = [
  [/miyeon|미연|ミヨン/iu,"ミヨン miyeon 미연"],
  [/minnie|민니|ミンニ/iu,"ミンニ minnie 민니"],
  [/soyeon|소연|ソヨン/iu,"ソヨン soyeon 소연"],
  [/yuqi|우기|ウギ/iu,"ウギ yuqi 우기"],
  [/shuhua|슈화|シュファ/iu,"シュファ shuhua 슈화"],
  [/soojin|수진|スジン/iu,"スジン soojin 수진"]
];
export function searchText(v){const title=[v.title,v.ja,v.era,v.type].join(" ");return normalize(title+" "+aliases.filter(([re])=>re.test(title)).map(([,a])=>a).join(" "));}
export const DEFAULT_SORT="old", DEFAULT_SHOW_SHORTS=false;
export function filtered(videos, {q="",era="",type="",source="",sort=DEFAULT_SORT,tab="all",showShorts=DEFAULT_SHOW_SHORTS,seen=new Set(),fav=new Set()}={}){
 const terms=normalize(q).split(/\s+/).filter(Boolean);
 const result=videos.filter(v=>(!source||(v.source||"idle")===source)&&(!era||v.era===era)&&(!type||v.type===type)&&(showShorts||!v.short)&&(tab!=="seen"||seen.has(v.id))&&(tab!=="unseen"||!seen.has(v.id))&&(tab!=="fav"||fav.has(v.id))&&terms.every(t=>searchText(v).includes(t)));
 const newest=(a,b)=>String(b.date).localeCompare(String(a.date));
 return result.sort((a,b)=>sort==="old"?-newest(a,b):sort==="popular"?(b.views??-1)-(a.views??-1)||newest(a,b):sort==="long"?(b.seconds??-1)-(a.seconds??-1)||newest(a,b):sort==="short"?(a.seconds??Infinity)-(b.seconds??Infinity)||newest(a,b):newest(a,b));
}
export function duration(n){if(n==null)return "—";const h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=String(n%60).padStart(2,"0");return h?h+":"+String(m).padStart(2,"0")+":"+s:m+":"+s;}
export const watchUrl=id=>"https://www.youtube.com/watch?v="+encodeURIComponent(id);
export const braveUrl=id=>"brave://open-url?url="+encodeURIComponent(watchUrl(id));
export function fresh(data,now=Date.now()){const age=now-Date.parse(data.updatedAt);return Number.isFinite(age)&&age>=-300000&&age<30*86400000;}

// Only send the selected public video title when the visitor opens Google Translate.
export const needsKoreanTranslation = v => /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u.test(String(v.ja||v.title||""));
export function translateTitleUrl(title){const url=new URL("https://translate.google.com/");url.search=new URLSearchParams({sl:"ko",tl:"ja",text:String(title??""),op:"translate"}).toString();return url.href;}


export function commentUrl(base,id,external=false){
 if(!/^[A-Za-z0-9_-]{11}$/.test(id)||typeof base!=="string"||!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/?$/i.test(base))return "";
 const u=new URL(base);u.searchParams.set("v",id);if(external)u.searchParams.set("external","1");return u.href;
}

export function parseYouTubeUrl(input){
 try{
  const u=new URL(String(input??"").trim());
  if(!["https:","http:"].includes(u.protocol)||u.username||u.password||u.port)return "";
  const host=u.hostname.toLowerCase(),parts=u.pathname.split("/").filter(Boolean);
  let id="";
  if(host==="youtu.be"&&parts.length===1)id=parts[0];
  else if(["youtube.com","www.youtube.com","m.youtube.com","music.youtube.com"].includes(host)){
   if(u.pathname==="/watch")id=u.searchParams.get("v")||"";
   else if(parts.length===2&&["shorts","live","embed"].includes(parts[0]))id=parts[1];
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id)?id:"";
 }catch{return "";}
}
