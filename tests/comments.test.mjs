import test from "node:test";
import assert from "node:assert/strict";
import worker,{language} from "../worker/comments.js";
import {commentUrl} from "../site/core.js";
const origin="https://idle-comments.example.workers.dev";
const email="owner@example.test";
const ctx={access:{getIdentity:async()=>({email})}};
const env={OWNER_EMAIL:email,YOUTUBE_API_KEY:"test",AI:{run:async(model,args)=>({translated_text:args.source_lang==="ko"?"大好き":"素晴らしい"})}};
const request=(path,opts)=>new Request(origin+path,opts);
test("only validated Worker origin",()=>{
 assert.equal(commentUrl(origin,"abcdefghijk"),origin+"/?v=abcdefghijk");
 for(const bad of ["http://idle-comments.example.workers.dev","https://evil.example/","https://idle-comments.example.workers.dev.evil.test","https://idle-comments.example.workers.dev/path"])assert.equal(commentUrl(bad,"abcdefghijk"),"");
 assert.equal(commentUrl(origin,"bad"),"");
});
test("language heuristic",()=>{assert.equal(language("정말 좋아요"),"ko");assert.equal(language("Love this"),"en");assert.equal(language("こんにちは"),null);assert.equal(language("😍"),null);});
test("access fail closed",async()=>{
 assert.equal((await worker.fetch(request("/"),env,{})).status,401);
 assert.equal((await worker.fetch(request("/"),env,{access:{getIdentity:async()=>({email:"other@example.test"})}})).status,403);
 const r=await worker.fetch(request("/"),env,ctx);assert.equal(r.status,200);
 const html=await r.text();assert.match(html,/コメント翻訳/);assert.match(html,/id="withSummary"/);assert.doesNotMatch(html,/<input[^>]*id="withSummary"[^>]*checked/);
 const script=html.match(/<script>([\s\S]+)<\/script>/)[1];new Function(script);
});
test("comments channel check, pagination and plain text",async()=>{
 const real=globalThis.fetch;let allowed=true,calls=0;
 globalThis.fetch=async(url,opts)=>{calls++;assert.equal(opts.headers["X-Goog-Api-Key"],"test");assert.equal(url.searchParams.has("key"),false);
 if(url.pathname.endsWith("/videos"))return Response.json({items:[{snippet:{channelId:allowed?"UCritGVo7pLJLUS8wEu32vow":"other",title:"Video"},status:{privacyStatus:"public"}}]});
 assert.equal(url.searchParams.get("maxResults"),"20");assert.equal(url.searchParams.get("textFormat"),"plainText");assert.equal(url.searchParams.get("order"),"time");
 return Response.json({items:[{snippet:{topLevelComment:{id:"comment1",snippet:{textDisplay:"좋아요",authorDisplayName:"test",likeCount:2}}}}],nextPageToken:"next"});
 };
 try{const r=await worker.fetch(request("/api/comments?v=abcdefghijk&order=time"),env,ctx);assert.equal(r.status,200);assert.equal((await r.json()).items[0].lang,"ko");assert.equal(calls,2);
 allowed=false;assert.equal((await worker.fetch(request("/api/comments?v=abcdefghijk"),env,ctx)).status,404);assert.equal(calls,3);
 }finally{globalThis.fetch=real;}
});
test("translation requires same origin; partial success",async()=>{
 const body=JSON.stringify({items:[{id:"1",text:"좋아요"},{id:"2",text:"日本語です"}]});
 const opts={method:"POST",headers:{"Content-Type":"application/json",Origin:origin},body};
 let r=await worker.fetch(request("/api/translate",opts),env,ctx);assert.equal(r.status,200);const d=await r.json();assert.equal(d.results[0].text,"大好き");assert.ok(d.results[1].error);
 r=await worker.fetch(request("/api/translate",{...opts,headers:{"Content-Type":"application/json",Origin:"https://other.test"}}),env,ctx);assert.equal(r.status,403);
 r=await worker.fetch(request("/api/translate",{...opts,body:JSON.stringify({items:Array.from({length:21},()=>({id:"x",text:"hi"}))})}),env,ctx);assert.equal(r.status,400);
});

test("summary is optional, bounded, and uses text only",async()=>{
 let calls=0;
 const e={...env,AI:{run:async(model,args)=>{calls++;assert.equal(model,"@cf/google/gemma-4-26b-a4b-it");assert.deepEqual(JSON.parse(args.messages[1].content),["좋아요","Great!"]);assert.equal(args.store,false);assert.equal(args.chat_template_kwargs.enable_thinking,false);return {choices:[{message:{content:"好意的なコメントです。"}}]};}}};
 const opts={method:"POST",headers:{"Content-Type":"application/json",Origin:origin},body:JSON.stringify({texts:["좋아요","Great!"],author:"not sent"})};
 let r=await worker.fetch(request("/api/summary",opts),e,ctx);assert.equal(r.status,200);assert.deepEqual(await r.json(),{summary:"好意的なコメントです。",count:2});assert.equal(calls,1);
 for(const texts of [[],Array(21).fill("hi"),["a".repeat(1201)],[null],[" "]]){r=await worker.fetch(request("/api/summary",{...opts,body:JSON.stringify({texts})}),e,ctx);assert.equal(r.status,400);}
 r=await worker.fetch(request("/api/summary",{...opts,headers:{...opts.headers,Origin:"https://other.test"}}),e,ctx);assert.equal(r.status,403);
 r=await worker.fetch(request("/api/summary",opts),e,{});assert.equal(r.status,401);
 r=await worker.fetch(request("/api/summary",opts),e,{access:{getIdentity:async()=>({email:"other@example.test"})}});assert.equal(r.status,403);assert.equal(calls,1);
 r=await worker.fetch(request("/api/summary",opts),{...env,AI:{run:async()=>{throw Error("quota")}}},ctx);assert.equal(r.status,502);
 r=await worker.fetch(request("/api/summary",opts),{...env,AI:{run:async()=>({choices:[{message:{content:""}}]})}},ctx);assert.equal(r.status,502);
});

test("manual public videos only, relevance order and metadata even when comments disabled",async()=>{
 const original=globalThis.fetch;let privacy="public",disabled=false,commentCalls=0;
 globalThis.fetch=async(url,opts)=>{
  assert.equal(opts.headers["X-Goog-Api-Key"],"test");
  if(url.pathname.endsWith("/videos")){assert.equal(url.searchParams.get("part"),"snippet,status,contentDetails,statistics");return Response.json({items:[{snippet:{channelId:"other",channelTitle:"External",title:"External video",publishedAt:"2025-01-01T00:00:00Z",thumbnails:{high:{url:"https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg"}}},status:{privacyStatus:privacy},statistics:{viewCount:"123"},contentDetails:{duration:"PT3M12S"}}]});}
  commentCalls++;assert.equal(url.searchParams.get("order"),"relevance");assert.equal(url.searchParams.get("maxResults"),"20");assert.equal(url.searchParams.has("pageToken"),false);
  if(disabled)return Response.json({error:{errors:[{reason:"commentsDisabled"}]}},{status:403});
  return Response.json({items:Array.from({length:22},(_,i)=>({snippet:{topLevelComment:{id:String(i),snippet:{textDisplay:"日本語です",likeCount:i}}}})),nextPageToken:"ignored"});
 };
 try{
  const path="/api/comments?v=abcdefghijk&external=1&order=time&page=ignored";
  let r=await worker.fetch(request(path),env,ctx),d=await r.json();assert.equal(r.status,200);assert.equal(d.video.channel,"External");assert.equal(d.video.views,"123");assert.equal(d.video.duration,"PT3M12S");assert.equal(d.items.length,20);assert.equal(d.next,"");
  disabled=true;r=await worker.fetch(request(path),env,ctx);d=await r.json();assert.equal(d.video.title,"External video");assert.equal(d.items.length,0);assert.match(d.commentError,/無効/);
  privacy="unlisted";assert.equal((await worker.fetch(request(path),env,ctx)).status,404);privacy="private";assert.equal((await worker.fetch(request(path),env,ctx)).status,404);assert.equal(commentCalls,2);
  assert.equal((await worker.fetch(request(path),env,{})).status,401);
 }finally{globalThis.fetch=original;}
});
test("manual multilingual translation only when requested",async()=>{
 const e={...env,AI:{run:async(model,args)=>{assert.equal(model,"@cf/google/gemma-4-26b-a4b-it");assert.equal(JSON.parse(args.messages[1].content),"你好");return {choices:[{message:{content:"こんにちは"}}]};}}};
 const opts={method:"POST",headers:{"Content-Type":"application/json",Origin:origin},body:JSON.stringify({items:[{id:"1",text:"你好"}],external:true})};
 let r=await worker.fetch(request("/api/translate",opts),e,ctx);assert.equal((await r.json()).results[0].text,"こんにちは");
 r=await worker.fetch(request("/api/translate",{...opts,body:JSON.stringify({items:[{id:"1",text:"你好"}]})}),e,ctx);assert.ok((await r.json()).results[0].error);
});

test("manual page automatically translates and summarizes all fetched originals",async()=>{
 const {runInNewContext}=await import("node:vm");
 const html=await (await worker.fetch(request("/?v=abcdefghijk&external=1"),env,ctx)).text();
 const script=html.match(/<script>([\s\S]+)<\/script>/)[1];
 class Element{constructor(){this.children=[];this.value="relevance";this.hidden=false;this.textContent="";}append(...n){this.children.push(...n);}prepend(...n){this.children.unshift(...n);}replaceChildren(...n){this.children=n;}get lastChild(){return this.children.at(-1);}}
 const nodes=new Map(),document={getElementById(id){if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);},createElement(){return new Element();}};
 const calls=[];
 const fakeFetch=async(path,opts)=>{
  calls.push([path,opts?.body?JSON.parse(opts.body):null]);
  if(path.startsWith("/api/comments?"))return Response.json({title:"External",video:{title:"External",channel:"Other",views:"12",duration:"PT2M",date:"2025-01-01"},items:[{id:"1",text:"좋아요",lang:"ko",author:"a"},{id:"2",text:"こんにちは",lang:null,author:"b"},{id:"3",text:"你好",lang:null,author:"c"}],next:""});
  if(path==="/api/translate")return Response.json({results:[{id:"1",text:"好き"},{id:"3",text:"こんにちは"}]});
  if(path==="/api/summary")return Response.json({summary:"好意的な意見です。",count:3});
  throw Error(path);
 };
 runInNewContext(script,{document,location:{search:"?v=abcdefghijk&external=1"},fetch:fakeFetch,URLSearchParams,Date,Number,encodeURIComponent});
 for(let i=0;i<50&&calls.length<3;i++)await new Promise(r=>setTimeout(r,5));
 await new Promise(r=>setTimeout(r,5));
 assert.equal(calls.length,3);assert.match(calls[0][0],/external=1/);assert.deepEqual(calls[1][1],{items:[{id:"1",text:"좋아요"},{id:"3",text:"你好"}],external:true});assert.deepEqual(calls[2][1],{texts:["좋아요","こんにちは","你好"]});assert.equal(nodes.get("list").children.length,3);assert.equal(nodes.get("summaries").children.length,1);assert.equal(nodes.get("videoInfo").hidden,false);assert.equal(nodes.get("more").hidden,true);
});

test("United CUBE public videos use normal comment mode, other channels still restricted",async()=>{
 const real=globalThis.fetch;let channel="UC3lz95UPhKJW1aS3_za6SuQ",privacy="public",calls=0;
 globalThis.fetch=async(url)=>{if(url.pathname.endsWith("/videos"))return Response.json({items:[{snippet:{channelId:channel,title:"Group Video"},status:{privacyStatus:privacy}}]});calls++;return Response.json({items:[],nextPageToken:"next"});};
 try{
  const path="/api/comments?v=abcdefghijk";
  let r=await worker.fetch(request(path),env,ctx);assert.equal(r.status,200);assert.equal((await r.json()).next,"next");assert.equal(calls,1);
  privacy="unlisted";assert.equal((await worker.fetch(request(path),env,ctx)).status,404);privacy="public";channel="other";assert.equal((await worker.fetch(request(path),env,ctx)).status,404);assert.equal(calls,1);
  assert.equal((await worker.fetch(request(path),env,{})).status,401);
 }finally{globalThis.fetch=real;}
});
