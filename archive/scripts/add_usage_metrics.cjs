const fs = require('fs');
const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

const blocks = {
    'en-US': `"history.usageMetrics": "Usage Metrics",`,
    'en-GB': `"history.usageMetrics": "Usage Metrics",`,
    'hi': `"history.usageMetrics": "उपयोग मीट्रिक्स",`,
    'es': `"history.usageMetrics": "Métricas de uso",`,
    'zh': `"history.usageMetrics": "使用指标",`,
    'fr': `"history.usageMetrics": "Métriques d'utilisation",`,
    'de': `"history.usageMetrics": "Nutzungsmetriken",`,
    'ja': `"history.usageMetrics": "使用指標",`,
    'fil': `"history.usageMetrics": "Mga Sukatan ng Paggamit",`,
    'ko': `"history.usageMetrics": "사용 지표",`
};

for (const [lang, appendText] of Object.entries(blocks)) {
    let blockStart = content.indexOf(`  "${lang}": {`);
    if (blockStart === -1) blockStart = content.indexOf(`  '${lang}': {`);
    if (blockStart !== -1) {
        const nextTarget = content.indexOf('"history.realTimeCredits":', blockStart);
        if (nextTarget !== -1) {
            const endOfLine = content.indexOf('\n', nextTarget);
            const before = content.slice(0, endOfLine + 1);
            const after = content.slice(endOfLine + 1);
            content = before + '    ' + appendText + '\n' + after;
        }
    }
}

fs.writeFileSync(file, content);
console.log("Usage Metrics Translations added.");
