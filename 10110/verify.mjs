import assert from 'node:assert/strict'
import {file,initial,turn,legal,all,plan,evaluate,resolve,outcome,conf} from './engine-check.mjs'
const eq=(v,target)=>assert.deepEqual(JSON.parse(JSON.stringify(v)),target)
const order=a=>[...a].sort().join(',')
const deck=order(conf.deck)
const first=initial(0)
eq(first.me.hand,['wall','star','beam','oar','rain'])
assert.equal(evaluate(['wall','star'],0).a,5)
assert.equal(evaluate(['star','wall'],0).a,3)
assert.equal(evaluate(['bell','sail'],0).a,7)
assert.equal(evaluate(['bell','star'],0).a,8)
assert.equal(evaluate(['reef'],2).b,3)
assert.equal(evaluate(['reef'],1).b,1)
const rain=evaluate(['rain'],0),beam=evaluate(['beam'],0)
eq(resolve(17,18,rain,beam,1),{hitM:5,hitO:0,left:13,right:18,end:''})
assert.equal(outcome(10,3,3),'平局');assert.equal(outcome(10,5,3),'你赢了');assert.equal(outcome(10,2,3),'赤岸获胜')
for(const m of [[1,1],[-1],[5],[0,1,2],[0,2],[NaN]]){
 const raw=JSON.stringify(first);assert.equal(turn(first,m),false);assert.equal(JSON.stringify(first),raw)
}
for(const [name,result,score] of [['win','你赢了',[1,0]],['draw','平局',[0,0]],['loss','赤岸获胜',[0,9]]]){
 const record=JSON.parse(file('evidence/'+name+'.json'))
 const g=initial(record.scene);assert.equal(record.seed,conf.scenes[g.index].seed)
 for(const row of record.rounds){
  assert.equal(turn(g,row.moves),true);eq(g.log.at(-1),row)
 }
 assert.equal(g.over,result);eq([g.me.hp,g.ai.hp],score)
 const end=JSON.stringify(g);assert.equal(turn(g,[]),false);assert.equal(JSON.stringify(g),end)
}
// Rule table independently re-expressed as conditional action totals.
function points(hand,slots,tidal){
 const pair=slots.map(i=>hand[i])
 let a=0,b=0,heal=0,extra=0,cost=0
 for(let j=0;j<pair.length;j++){
  const id=pair[j],prev=pair[j-1]
  if(prev==='bell')a+=3
  switch(id){
   case 'sail':a+=j?4:2;cost++;break
   case 'wall':b+=3;cost++;break
   case 'beam':a+=6;cost+=3;break
   case 'bell':b++;cost++;break
   case 'rain':b++;heal+=3;cost+=2;break
   case 'oar':a+=3;b+=2;cost+=2;break
   case 'kite':a++;extra++;break
   case 'fog':b+=5;cost+=2;break
   case 'star':a+=['wall','bell','rain','oar','fog','reef'].includes(prev)?5:3;cost+=2;break
   case 'reef':a++;b+=tidal===2?3:1;cost++;break
   default:throw Error('Unknown card')
  }
 }
 return {a,b,cost,heal,extra}
}
let n=0,reshuffles=0,rng=1183,energyBonus=0
for(let scene=0;scene<3;scene++)for(let test=0;test<120;test++){
 const g=initial(scene)
 while(!g.over){
  const opts=all.filter(m=>legal(g.me,m))
  rng=(Math.imul(1103515245,rng)+12345)>>>0
  const m=opts[rng%opts.length],op=plan(g)
  assert.ok(legal(g.ai,op))
  const M=points(g.me.hand,m,g.tide),O=points(g.ai.hand,op,g.tide)
  const hp=(h,A,B)=>Math.max(0,Math.min(18,h+A.heal)-Math.max(0,B.a-A.b))
  const expected=[hp(g.me.hp,M,O),hp(g.ai.hp,O,M)]
  if(g.me.deck.length<m.length||g.ai.deck.length<op.length)reshuffles++
  if(M.extra||O.extra)energyBonus++
  assert.ok(turn(g,m));n++
  eq([g.me.hp,g.ai.hp],expected);eq(g.log.at(-1).M,M);eq(g.log.at(-1).O,O)
  eq([g.me.energy,g.ai.energy],[3+M.extra,3+O.extra])
  for(const s of [g.me,g.ai]){
   assert.equal(s.hand.length,5);assert.equal(order([...s.deck,...s.hand,...s.used]),deck)
  }
  assert.ok(g.log.length<=10)
 }
}
assert.ok(energyBonus>0&&reshuffles>0)
console.log('PASS 3 browser replays, 360 simulated matches,',n,'turns,',reshuffles,'turns with reshuffle,',energyBonus,'turns with energy bonus')
