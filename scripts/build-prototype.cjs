// Regenerates the prototype's JS copies of the shared lib modules.
// node scripts/build-prototype.cjs   (needs the typescript package available, globally is fine)
const { execSync } = require('child_process');
const fs = require('fs');
let ts;
try { ts = require('typescript'); } catch { ts = require(execSync('npm root -g').toString().trim() + '/typescript'); }
for (const name of ['story-timeline', 'story-elements', 'particles', 'scene-sketches', 'reveals', 'bridges']) {
  const src = fs.readFileSync(`lib/${name}.ts`, 'utf8');
  const out = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext } }).outputText;
  fs.writeFileSync(`prototype/js/${name}.js`, `// GENERATED from lib/${name}.ts — do not edit.\n` + out.replace(/from '\.\/([\w-]+)'/g, "from './$1.js'"));
}
console.log('prototype js updated');
