import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import vinext from 'vinext'
import manifest from './.openai/hosting.json'

function sites(){
  return cloudflare({
    viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
    inspectorPort: false,
    config: {
      name: 'double-take', main: './worker/index.ts',
      compatibility_date: '2026-04-01', compatibility_flags: ['nodejs_compat'],
      d1_databases: [{ binding: manifest.d1, database_name:'local', database_id:'00000000-0000-4000-8000-000000000000' }]
    }
  })
}
export default defineConfig({ plugins:[vinext(),sites()], build:{ sourcemap:false } })
