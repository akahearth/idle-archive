import test from 'node:test';
import assert from 'node:assert/strict';
import {filtered,duration,braveUrl,watchUrl,fresh,needsKoreanTranslation,translateTitleUrl,DEFAULT_SORT,DEFAULT_SHOW_SHORTS} from '../site/core.js';
const a={id:'aaaaaaaaaaa',title:'YUQI dance',ja:'ウギ ダンス',date:'2023-01-01',views:2,short:true,era:'A',type:'ダンス',seconds:23};
const b={id:'bbbbbbbbbbb',title:'MINNIE MV',date:'2024-01-01',views:9,short:false,era:'B',type:'MV',seconds:240};
test('filters and search',()=>{assert.deepEqual(filtered([a,b],{q:'ウギ dance',showShorts:true}),[a]);assert.deepEqual(filtered([a,b],{showShorts:false}),[b]);assert.deepEqual(filtered([a,b],{tab:'fav',showShorts:true,fav:new Set([a.id])}),[a]);assert.deepEqual(filtered([a,b],{tab:'unseen',seen:new Set([a.id])}),[b]);assert.deepEqual(filtered([a,b],{era:'A',type:'ダンス',showShorts:true}),[a]);});
test('sort and duration',()=>{assert.deepEqual(filtered([a,b],{sort:'popular',showShorts:true}),[b,a]);assert.deepEqual(filtered([a,b],{sort:'old',showShorts:true}),[a,b]);assert.equal(duration(3723),'1:02:03')});
test('links and expiry',()=>{assert.equal(decodeURIComponent(braveUrl(a.id).split('url=')[1]),watchUrl(a.id));assert.equal(fresh({updatedAt:new Date().toISOString()}),true);assert.equal(fresh({updatedAt:'2000-01-01'}),false)});

test("optional Korean title translation",()=>{const title="[#HASHTALK] EP.1 우기가 주문하는 방법 & 슈화";assert.equal(needsKoreanTranslation({title}),true);assert.equal(needsKoreanTranslation({title,ja:"ウギの注文方法"}),false);assert.equal(needsKoreanTranslation({title:"Music Video"}),false);assert.equal(needsKoreanTranslation({title:"ㄱ"}),true);const link=new URL(translateTitleUrl(title));assert.equal(link.origin,"https://translate.google.com");assert.equal(link.searchParams.get("sl"),"ko");assert.equal(link.searchParams.get("tl"),"ja");assert.equal(link.searchParams.get("text"),title);assert.equal(link.searchParams.get("op"),"translate");});

test('default view is oldest first with Shorts hidden',()=>{const c={...b,id:"ccccccccccc",date:"2022-01-01"};assert.equal(DEFAULT_SORT,"old");assert.equal(DEFAULT_SHOW_SHORTS,false);assert.deepEqual(filtered([b,a,c]),[c,b]);assert.deepEqual(filtered([b,a,c],{showShorts:true}),[c,a,b]);});

test("manual YouTube URL validation",async()=>{
 const {parseYouTubeUrl,commentUrl}=await import("../site/core.js"),id="abcdefghijk";
 for(const url of ["https://www.youtube.com/watch?v="+id+"&t=20","https://youtu.be/"+id+"?si=abc","https://youtube.com/shorts/"+id,"https://m.youtube.com/live/"+id,"https://youtube.com/embed/"+id,"https://music.youtube.com/watch?v="+id])assert.equal(parseYouTubeUrl(url),id);
 for(const url of ["https://youtube.com.evil.test/watch?v="+id,"https://evil.test/youtu.be/"+id,"https://www.youtube.com/playlist?list="+id,"https://youtu.be/short","javascript:alert(1)","https://user:password@youtu.be/"+id,"https://youtu.be/"+id+"/extra"])assert.equal(parseYouTubeUrl(url),"");
 const base="https://idle-comments.example.workers.dev";
 assert.equal(commentUrl(base,id,true),base+"/?v="+id+"&external=1");assert.equal(commentUrl(base,id),base+"/?v="+id);
});

test("source filter includes legacy official records; combines with other filters",()=>{
 const cube={...b,id:"ccccccccccc",source:"cube",date:"2018-05-10"},official={...a,source:"idle"};
 assert.deepEqual(filtered([official,b,cube],{showShorts:true}),[cube,official,b]);
 assert.deepEqual(filtered([official,b,cube],{source:"cube",showShorts:true}),[cube]);
 assert.deepEqual(filtered([official,b,cube],{source:"idle",showShorts:true}),[official,b]);
 assert.deepEqual(filtered([official,b,cube],{source:"cube",tab:"fav",fav:new Set([cube.id])}),[cube]);
});
