const fs = require('fs');
const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

const blocks = {
    'en-US': `"accountTab.currentDevice": "Current Device",`,
    'en-GB': `"accountTab.currentDevice": "Current Device",`,
    'hi': `"accountTab.currentDevice": "वर्तमान उपकरण",`,
    'es': `"accountTab.currentDevice": "Dispositivo actual",`,
    'zh': `"accountTab.currentDevice": "当前设备",`,
    'fr': `"accountTab.currentDevice": "Appareil actuel",`,
    'de': `"accountTab.currentDevice": "Aktuelles Gerät",`,
    'ja': `"accountTab.currentDevice": "現在のデバイス",`,
    'fil': `"accountTab.currentDevice": "Kasalukuyang Device",`,
    'ko': `"accountTab.currentDevice": "현재 기기",`
};

for (const [lang, appendText] of Object.entries(blocks)) {
    let blockStart = content.indexOf(`  "${lang}": {`);
    if (blockStart === -1) blockStart = content.indexOf(`  '${lang}': {`);
    if (blockStart !== -1) {
        const nextTarget = content.indexOf('"accountTab.currentSession":', blockStart);
        if (nextTarget !== -1) {
            const endOfLine = content.indexOf('\n', nextTarget);
            const before = content.slice(0, endOfLine + 1);
            const after = content.slice(endOfLine + 1);
            content = before + '    ' + appendText + '\n' + after;
        }
    }
}

fs.writeFileSync(file, content);
console.log("Current Device Translations added.");
