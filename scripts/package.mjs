import { cp, access, readFile, writeFile } from 'node:fs/promises'
const config = JSON.parse(await readFile('dist/double_take/wrangler.json','utf8').catch(()=>readFile('dist/server/wrangler.json','utf8')))
const dir = await access('dist/double_take').then(()=>'dist/double_take').catch(()=>'dist/server')
if(dir!=='dist/server') {
  const {rename} = await import('node:fs/promises')
  await rename(dir,'dist/server')
}
if(config.main !== 'index.js' && config.main !== './index.js') {
  await writeFile('dist/server/index.js', "export { default } from './"+config.main+"'\n")
}
await access('dist/server/index.js')
await cp('.openai/hosting.json','dist/.openai/hosting.json')
await cp('drizzle','dist/drizzle',{recursive:true})

