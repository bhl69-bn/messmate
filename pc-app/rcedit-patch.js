const path = require('path');
const mod = require(path.join(__dirname, 'tools', 'node_modules', 'rcedit', 'lib', 'index.js'));
const rcedit = mod.rcedit || mod;
const [exe, ico] = process.argv.slice(2);
rcedit(exe, {
  icon: ico,
  'version-string': {
    CompanyName: 'MessMate',
    FileDescription: 'MessMate — মেসের হিসাব',
    ProductName: 'MessMate',
    OriginalFilename: 'MessMate.exe',
    InternalName: 'MessMate'
  },
  'file-version': '2.0.0.0',
  'product-version': '2.0.0.0',
  'requested-execution-level': 'asInvoker'
}).then(() => {
  console.log('rcedit ok');
}).catch(err => {
  console.error('rcedit failed:', err);
  process.exit(1);
});
