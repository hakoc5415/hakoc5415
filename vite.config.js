import { defineConfig } from 'vite'
import fs from 'fs'
const v = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url))).version
export default defineConfig({ base: './', define: { __VERSION__: JSON.stringify(v) }, build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 } })
