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
 const html=await r.text();assert.match(html,/コメント翻訳/);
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
