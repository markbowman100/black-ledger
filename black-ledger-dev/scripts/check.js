// Syntax-check the game's inline script. Usage: node check.js index.html
const s = require('fs').readFileSync(process.argv[2], 'utf8');
const js = s.split('<script>')[1].split('</script>')[0];
try { new Function(js); console.log('OK: syntax valid,', js.split('\n').length, 'lines'); }
catch (e) { console.error('SYNTAX ERROR:', e.message); process.exit(1); }
