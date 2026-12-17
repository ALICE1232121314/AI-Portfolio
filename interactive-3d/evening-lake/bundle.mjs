import esbuild from 'esbuild';
import fs from 'node:fs';
const bundle = await esbuild.build({
  entryPoints: ['live.mjs'],
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  legalComments: 'none',
});
const b64 = (name) => fs.readFileSync(name).toString('base64');
let view = fs
  .readFileSync('view.html', 'utf8')
  .replace('__SCRIPT__', () => bundle.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace('__DATA__', () => b64('flat.gz'))
  .replace('__COAST__', () => b64('coast.webp'));
view = view.replace(
  '</head>',
  () => `<!-- Three.js r174
${fs.readFileSync('node_modules/three/LICENSE', 'utf8')}-->
</head>`,
);
fs.writeFileSync('夕凪-实时漫游.html', view);
console.log('live viewer', view.length);
