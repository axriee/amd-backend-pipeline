const fs = require('fs');
const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

// The english translation is 'Last changed just now', I'll just change it in English to 'Securely stored'. 
// It was requested: "i dint change password can make it accurate"
content = content.replace(/"accountTab.passwordDesc": "Last changed just now"/g, '"accountTab.passwordDesc": "Securely stored"');

// also replace for en-GB
content = content.replace(/"accountTab.passwordDesc": "Last changed just now"/g, '"accountTab.passwordDesc": "Securely stored"');

fs.writeFileSync(file, content);
