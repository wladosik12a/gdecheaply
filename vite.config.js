import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const legacyVersion = createHash('sha256').update(readFileSync(fileURLToPath(new URL('./public/legacy.js', import.meta.url)))).digest('hex').slice(0, 16);
export default defineConfig({base:'./', define:{__LEGACY_VERSION__:JSON.stringify(legacyVersion)}, resolve:{alias:{'@':fileURLToPath(new URL('./src', import.meta.url))}}, plugins:[tailwindcss()]});
