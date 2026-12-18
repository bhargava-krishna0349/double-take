import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const service=read('db/service.ts').replace('../app/domain','./domain.ts')
 .replaceAll('D1Database','any')
 .replace(/INSERT OR IGNORE INTO ([^"]+)/g,'INSERT INTO $1 ON CONFLICT DO NOTHING')
 .replace(/INSERT OR REPLACE INTO ([^"]+)/g,'INSERT INTO $1 ON CONFLICT(sender,recipient) DO UPDATE SET decision=excluded.decision,contact=null')
const domain=read('app/domain.ts').replace('../ml/predict','./predict.ts').replace("import catalog from '../films.json'","import catalog from './films.json' with {type:'json'}")
const predict=read('ml/predict.ts').replace('../app/domain','./domain.ts').replace("import model from './model.json'","import model from './model.json' with {type:'json'}")
const files={'index.ts':read('supabase/index.ts'),'domain.ts':domain,'predict.ts':predict,'service.ts':service,'films.json':read('films.json'),'model.json':read('ml/model.json')}
console.log(JSON.stringify(Object.entries(files).map(([name,content])=>({name,content}))))