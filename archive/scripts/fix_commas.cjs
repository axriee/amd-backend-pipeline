const fs = require('fs');
const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

// replace ",," with ","
content = content.replace(/",,/g, '",');
// ensure "settings.cacheCleared": ".*" has exactly one comma if there's a following line in the block
content = content.replace(/"settings.cacheCleared": "([^"]*)",?/g, '"settings.cacheCleared": "$1",');

fs.writeFileSync(file, content);
