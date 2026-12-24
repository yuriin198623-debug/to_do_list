async function keyHash(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
async function edith(req,DB,owner,settings){
 if(req.method!=='POST'||req.headers.get('content-type')?.split(';')[0]!=='application/json'||req.headers.get('X-Planner')!=='1')return json({error:'invalid_request'},403)
 const body=await req.json().catch(()=>null)
 if(!body||typeof body!=='object')return json({error:'invalid_json'},400)
 const {action,telegram_id}=body
 const validSender=typeof telegram_id==='string'&&/^[1-9]\d{0,15}$/.test(telegram_id)
 if(settings){
  if(!owner)return json({error:'sign_in_required'},401)
  if(action==='status'){
   const {results}=await DB.prepare('SELECT telegram_id FROM edith_access WHERE owner=?').bind(owner).all()
   return json({telegram_id:results[0]?.telegram_id||null})
  }
  if(action==='revoke'){
   await DB.prepare('DELETE FROM edith_access WHERE owner=?').bind(owner).run()
   return json({revoked:true})
  }
  if(action!=='connect'||!validSender)return json({error:'invalid_telegram_id'},400)
  const key=crypto.randomUUID()+crypto.randomUUID()
  await DB.prepare('INSERT INTO edith_access(owner,telegram_id,key_hash) VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET telegram_id=excluded.telegram_id,key_hash=excluded.key_hash').bind(owner,telegram_id,await keyHash(key)).run()
  return json({key})
 }
 const key=req.headers.get('X-Edith-Key')
 if(!key||key.length!==72||!validSender||body.chat_type!=='private'||body.chat_id!==telegram_id)return json({error:'unauthorized'},401)
 const access=await DB.prepare('SELECT owner FROM edith_access WHERE telegram_id=? AND key_hash=?').bind(telegram_id,await keyHash(key)).all()
 const account=access.results[0]?.owner
 if(!account||(owner&&owner!==account))return json({error:'forbidden'},403)
 return plannerAction(DB,account,body)
}
async function plannerAction(DB,account,body){
 const {action}=body
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date())
 const {day=today,id,title,priority=1}=body
 const date=new Date(day+'T12:00:00Z')
 if(typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==day)return json({error:'invalid_day'},400)
 const read='SELECT id,day,title,priority,done FROM tasks WHERE owner=? AND day=?'
 const normalize=t=>({...t,done:!!t.done})
 if(action==='list'){
  const {results}=await DB.prepare(read+' ORDER BY done,priority,rowid').bind(account,day).all()
  return json({day,tasks:results.map(normalize)})
 }
 if(typeof id!=='string'||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))return json({error:'expected_uuid'},400)
 if(action==='add'&&typeof title==='string'&&title.trim()&&title.length<=300&&[0,1,2].includes(priority)){
  await DB.prepare('INSERT OR IGNORE INTO tasks(owner,id,day,title,priority) VALUES(?,?,?,?,?)').bind(account,id,day,title.trim(),priority).run()
 }else if(action==='priority'&&[0,1,2].includes(body.priority)){
  await DB.prepare('UPDATE tasks SET priority=? WHERE owner=? AND day=? AND id=?').bind(priority,account,day,id).run()
 }else if(action==='complete'){
  await DB.prepare('UPDATE tasks SET done=1 WHERE owner=? AND day=? AND id=?').bind(account,day,id).run()
 }else return json({error:'invalid_action_or_fields'},400)
 const {results}=await DB.prepare(read+' AND id=?').bind(account,day,id).all()
 if(!results.length)return json({error:'not_found'},404)
 if(action==='add'&&results[0].title!==title.trim())return json({error:'id_conflict'},409)
 return json(normalize(results[0]))
}
