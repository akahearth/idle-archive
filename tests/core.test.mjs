import test from 'node:test';
import assert from 'node:assert/strict';
import {filtered,duration,braveUrl,watchUrl,fresh} from '../site/core.js';
const a={id:'aaaaaaaaaaa',title:'YUQI dance',ja:'ウギ ダンス',date:'2023-01-01',views:2,short:true,era:'A',type:'ダンス',seconds:23};
const b={id:'bbbbbbbbbbb',title:'MINNIE MV',date:'2024-01-01',views:9,short:false,era:'B',type:'MV',seconds:240};
test('filters and search',()=>{assert.deepEqual(filtered([a,b],{q:'ウギ dance'}),[a]);assert.deepEqual(filtered([a,b],{showShorts:false}),[b]);assert.deepEqual(filtered([a,b],{tab:'fav',fav:new Set([a.id])}),[a]);assert.deepEqual(filtered([a,b],{tab:'unseen',seen:new Set([a.id])}),[b]);assert.deepEqual(filtered([a,b],{era:'A',type:'ダンス'}),[a]);});
test('sort and duration',()=>{assert.deepEqual(filtered([a,b],{sort:'popular'}),[b,a]);assert.deepEqual(filtered([a,b],{sort:'old'}),[a,b]);assert.equal(duration(3723),'1:02:03')});
test('links and expiry',()=>{assert.equal(decodeURIComponent(braveUrl(a.id).split('url=')[1]),watchUrl(a.id));assert.equal(fresh({updatedAt:new Date().toISOString()}),true);assert.equal(fresh({updatedAt:'2000-01-01'}),false)});
