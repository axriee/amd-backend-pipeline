const fs = require('fs');
const file = 'src/components/views/AccountTab.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("import { User, deleteUser } from 'firebase/auth';", "import { User, deleteUser } from 'firebase/auth';\nimport { useLanguage } from '../../contexts/LanguageContext';");

fs.writeFileSync(file, content);
