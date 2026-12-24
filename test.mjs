import worker from './dist/server/index.js'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_tasks.sql','utf8'))
const DB={prepare:q=>({bind:(...v)=>({run:()=>db.prepare(q).run(...v),all:()=>({results:db.prepare(q).all(...v)})})})}
async function device(owner,op){
 const headers={'Content-Type':'application/json','X-Planner':'1'}
 if(owner)headers['oai-authenticated-user-id']=owner
 return worker.fetch(new Request('https://example.org/tasks',{headers,method:op?'POST':'GET',body:JSON.stringify(op)}),{DB})
}
const mac=op=>device('a',op),phone=op=>device('a',op)
const task={owner:'a',id:crypto.randomUUID(),day:'2026-12-24',priority:1,title:'Тест',type:'add'}
assert.equal((await device()).status,401)
assert.equal((await mac(task)).status,200)
assert.equal((await phone()).status,200)
assert.equal((await (await phone()).json()).tasks[0].title,task.title)
assert.equal((await device('b',task)).status,403)
assert.equal((await (await device('b')).json()).tasks.length,0)
await phone({...task,type:'check',done:true})
await mac({...task,type:'edit',priority:0})
const saved=(await (await mac()).json()).tasks[0]
assert.equal(saved.done,true)
assert.equal(saved.priority,0)
await mac({...task,type:'delete'})
assert.equal((await (await phone()).json()).tasks.length,0)
console.log('OK')
