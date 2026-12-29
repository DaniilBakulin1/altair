import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

await build({
  entryPoints: ['src/app.js'],
  outfile: 'dist/altair.js',
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  legalComments: 'eof'
})

if(process.argv.includes('--offline')){
  let html = await readFile('dist/index.html','utf8')
  let css = await readFile('dist/style.css','utf8')
  const js = await readFile('dist/altair.js','utf8')
  for(const subset of ['latin','cyrillic']){
    const file = 'assets/inter-' + subset + '-wght-normal.woff2'
    const bytes = await readFile('dist/' + file)
    css = css.replace(file,'data:font/woff2;base64,' + bytes.toString('base64'))
  }
  html = html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
             .replace('<script defer src="altair.js"></script>','')
             .replace('</body>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>\n</body>')
  for(const name of ['inter','three']){
    const notice=await readFile('dist/assets/'+name+'-license.txt','utf8')
    html+='\n<!--\n'+notice+'\n-->\n'
  }
  await writeFile('Altair.html',html)
}
