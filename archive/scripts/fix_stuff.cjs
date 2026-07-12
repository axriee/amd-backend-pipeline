const fs = require('fs');

// Fix the password description
const accFile = 'src/components/views/AccountTab.tsx';
let accContent = fs.readFileSync(accFile, 'utf8');
accContent = accContent.replace("{t('accountTab.passwordDesc')}</p>", "{t('accountTab.passwordDesc') || 'Secure password'}</p>");

fs.writeFileSync(accFile, accContent);

// Fix the useCredits logging
const creditsFile = 'src/hooks/useCredits.ts';
let creditsContent = fs.readFileSync(creditsFile, 'utf8');
creditsContent = creditsContent.replace('console.error("Failed to fetch credits", e);', '/* console.warn("Failed to fetch credits", e); */');
fs.writeFileSync(creditsFile, creditsContent);

