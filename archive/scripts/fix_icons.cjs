const fs = require('fs');
const file = 'src/components/views/AccountTab.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/<Download className="w-4 h-4" \/>\s*<Download className="w-4 h-4" \/>/g, '<Download className="w-4 h-4" />');
content = content.replace(/<Trash2 className="w-4 h-4" \/>\s*<Trash2 className="w-4 h-4" \/>/g, '<Trash2 className="w-4 h-4" />');

fs.writeFileSync(file, content);
