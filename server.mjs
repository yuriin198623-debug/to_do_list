const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
export default {
 async fetch(req,{DB}){
  const url=new URL(req.url)
  const owner=req.headers.get('oai-authenticated-user-id')
  if(url.pathname==='/mcp')return mcp(req,DB,owner)
  if(url.pathname==='/edith'||url.pathname==='/edith/settings')return edith(req,DB,owner,url.pathname==='/edith/settings')
  if(!owner) return json('Требуется вход',401)
  if(url.pathname==='/') return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'private, no-store'}})
  if(url.pathname!=='/tasks') return json(null,404)
  if(req.method==='GET'){
   const {results}=await DB.prepare('SELECT id,day,title,priority,done FROM tasks WHERE owner=? ORDER BY rowid').bind(owner).all()
   return json({owner,tasks:results.map(t=>({...t,done:!!t.done}))})
  }
  if(req.method!=='POST'||req.headers.get('Content-Type')!=='application/json'||req.headers.get('X-Planner')!=='1')return json(null,403)
  const op=await req.json()
  if(op.owner!==owner||!/^[-a-f0-9]{36}$/.test(op.id))return json(null,403)
  const {type,id,day,title,priority,done}=op
  let query
  if(type==='delete')query=DB.prepare('DELETE FROM tasks WHERE owner=? AND id=?').bind(owner,id)
  else if(type==='check'&&typeof done==='boolean')query=DB.prepare('UPDATE tasks SET done=? WHERE owner=? AND id=?').bind(+done,owner,id)
  else if(['add','edit'].includes(type)&&typeof title==='string'&&title.trim()&&title.length<=300&&/^\d{4}-\d\d-\d\d$/.test(day)&&[0,1,2].includes(priority)){
   query=DB.prepare(type==='add'?'INSERT OR IGNORE INTO tasks(day,title,priority,owner,id) VALUES(?,?,?,?,?)':'UPDATE tasks SET day=?,title=?,priority=? WHERE owner=? AND id=?').bind(day,title,priority,owner,id)
  }else return json(null,400)
  await query.run()
  return json(true)
 }
}
