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
db.exec(fs.readFileSync('drizzle/0001_edith.sql','utf8'))
const chat={chat_id:'1234567',telegram_id:'1234567',chat_type:'private',day:task.day}
let secret=''
async function call(action,fields={},settings=false,owner=''){
 const headers={'Content-Type':'application/json','X-Planner':'1','X-Edith-Key':secret}
 if(owner)headers['oai-authenticated-user-id']=owner
 return worker.fetch(new Request('https://example.org/edith'+(settings?'/settings':''),{headers,method:'POST',body:JSON.stringify({...chat,action,...fields})}),{DB})
}
assert.equal((await call('connect',{},true)).status,401)
secret=(await (await call('connect',{},true,'a')).json()).key
assert.equal((await call('list',{chat_type:'group'})).status,401)
assert.equal((await call('list',{telegram_id:'888',chat_id:'888'})).status,403)
assert.equal((await call('list',{},false,'b')).status,403)
const id=crypto.randomUUID()
for(let n=0;n<2;n++)assert.equal((await call('add',{id,title:'Проверка',priority:2})).status,200)
assert.equal((await (await call('list')).json()).tasks.length,1)
assert.equal((await (await call('priority',{id,priority:0})).json()).priority,0)
assert.equal((await (await call('complete',{id})).json()).done,true)
assert.equal((await (await mac()).json()).tasks[0].done,true)
assert.equal((await (await device('b')).json()).tasks.length,0)
assert.equal((await call('delete',{id})).status,400)
assert.equal((await call('priority',{id,day:'2026-02-30',priority:2})).status,400)
await call('revoke',{},true,'a')
assert.equal((await call('list')).status,403)
console.log('Edith OK')
async function rpc(name,args={},user='m'){
 const headers={'Content-Type':'application/json'}
 if(user)headers['oai-authenticated-user-id']=user
 const msg={jsonrpc:'2.0',id:1,method:name?'tools/call':'tools/list',params:{name,arguments:args}}
 const r=await worker.fetch(new Request('https://example.org/mcp',{headers,method:'POST',body:JSON.stringify(msg)}),{DB})
 if(!r.ok)return r.status
 const obj=await r.json()
 return obj.error?.code??(name?JSON.parse(obj.result.content[0].text):obj.result)
}
assert.equal((await rpc()).tools.length,4)
assert.equal(await rpc('list_tasks',{},''),401)
assert.equal(await rpc('list_tasks',{owner:'a'}),-32602)
assert.equal(await rpc('delete_task'),-32602)
const added=await rpc('add_task',{title:'Тест',priority:2})
assert.equal((await rpc('list_tasks')).tasks.length,1)
assert.equal((await rpc('set_priority',{id:added.id,priority:0})).priority,0)
assert.equal((await rpc('complete_task',{id:added.id},'b')).error,'not_found')
assert.equal((await rpc('complete_task',{id:added.id})).done,true)
assert.equal((await (await device('m')).json()).tasks[0].done,true)
console.log('MCP OK')
