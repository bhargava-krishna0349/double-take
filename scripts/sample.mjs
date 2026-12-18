// Build a self-contained guest version for the source archive.
import {build} from 'esbuild'
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {Script} from 'node:vm'
import {extname} from 'node:path'
const login='https://double-take-cinema.goofygazelle128.chatgpt.site/login'
const types={'.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}
const data=src=>'data:'+types[extname(src)]+';base64,'+readFileSync('public'+src).toString('base64')
const files=['/cast1.webp','/cast2.webp','/icon.svg',...readdirSync('public/posters').map(name=>'/posters/'+name)]
const assets=Object.fromEntries(files.map(path=>[path,data(path)]))
const css=readFileSync('app/style.css','utf8').replace(/url\((\/[^)]+)\)/g,(_,file)=>'url('+data(file)+')')
const result=await build({
 stdin:{contents:`import {createRoot} from 'react-dom/client'
 import Cinema from './app/cinema'
 createRoot(document.getElementById('root')).render(<Cinema profileId="" signOut="" signIn="${login}"/>)`,
 resolveDir:process.cwd(),loader:'tsx'},
 bundle:true,format:'iife',jsx:'automatic',write:false,minify:true,
 define:{'process.env.NODE_ENV':'"production"'},
 plugins:[{name:'embed-art',setup(ctx){
    ctx.onLoad({filter:/\/app\/.*\.tsx$/}, args=>{
      const text=readFileSync(args.path,'utf8')
        .replaceAll('src="/icon.svg"', 'src={art["/icon.svg"]}')
        .replaceAll("src={'/cast'+sprite+'.webp'}","src={art['/cast'+sprite+'.webp']}")
        .replaceAll("src={'/posters/'+film+'.jpg'}","src={art['/posters/'+film+'.jpg']}")
      return {contents:text,loader:'tsx'}
    })
 }}]
})
const js=('const art='+JSON.stringify(assets)+';'+result.outputFiles[0].text).replaceAll('</script','<\\/script')
new Script(js)
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Double Take · Sample profiles</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js+'</script></body></html>'
mkdirSync('outputs',{recursive:true})
writeFileSync('outputs/Double Take Sample.html',html)
console.log('Guest sample includes',files.length,'embedded images.')
