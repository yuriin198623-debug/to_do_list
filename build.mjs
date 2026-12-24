import fs from 'node:fs'
const html=fs.readFileSync('index.html','utf8')
new Function(html.split('<script>')[1].split('</script>')[0])
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js',fs.readFileSync('server.mjs','utf8')+'\nconst page='+JSON.stringify(html))

// Restore the Sites migration layout from the portable repository.
fs.mkdirSync('drizzle/meta',{recursive:true})
fs.copyFileSync('0000_tasks.sql','drizzle/0000_tasks.sql')
fs.copyFileSync('_journal.json','drizzle/meta/_journal.json')
