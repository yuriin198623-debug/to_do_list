import fs from 'node:fs'
const html=fs.readFileSync('index.html','utf8')
new Function(html.split('<script>')[1].split('</script>')[0])
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js',fs.readFileSync('mcp.mjs','utf8')+'\n'+fs.readFileSync('edith.mjs','utf8')+'\n'+fs.readFileSync('server.mjs','utf8')+'\nconst page='+JSON.stringify(html))

// Recreate the migration layout used by Sites.
fs.mkdirSync('drizzle/meta',{recursive:true})
for (const {tag} of JSON.parse(fs.readFileSync('_journal.json','utf8')).entries) {
  if (!/^\d{4}_[a-z0-9_]+$/.test(tag)) throw Error('Invalid migration name')
  fs.copyFileSync(tag+'.sql','drizzle/'+tag+'.sql')
}
fs.copyFileSync('_journal.json','drizzle/meta/_journal.json')
