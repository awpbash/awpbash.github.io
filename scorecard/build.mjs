import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';

await mkdir('public', {recursive: true});
for (const file of ['index.html', 'style.css']) await copyFile('site/' + file, 'public/' + file);
await copyFile('site/instrument-sans-latin.woff2', 'public/instrument.woff2');
await copyFile('site/instrumentsans-OFL.txt', 'public/instrumentsans-OFL.txt');
await build({ entryPoints: ['site/main.mjs'], bundle:true, minify:true, outfile:'public/main.js', format:'esm', target:'es2022' });
