import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const text=file('index.html'), rules=file('rules.json')
assert.equal(text.split('id="config">')[1].split('</script>')[0],rules)
const src=text.split('<script>')[1].split('// UI')[0]
const {initial,turn,plan,legal,evaluate,resolve,conf,outcome}=runInNewContext(src+';({initial,turn,plan,legal,evaluate,resolve,conf,outcome})',{document:{getElementById:()=>({textContent:rules})}})
const all=[[]];for(let i=0;i<5;i++){all.push([i]);for(let j=0;j<5;j++)if(i!==j)all.push([i,j])}
export {file,initial,turn,plan,legal,evaluate,resolve,conf,outcome,all}
