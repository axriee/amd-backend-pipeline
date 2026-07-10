const fs = require('fs');

const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

const startIdx = content.indexOf('const translations: Record<string, Record<string, string>> = {');
const endIdx = content.indexOf('};', startIdx);

if (startIdx !== -1 && endIdx !== -1) {
    let before = content.substring(0, startIdx);
    let after = content.substring(endIdx);
    let middle = content.substring(startIdx, endIdx);

    // split by language block
    let newMiddle = '';
    const lines = middle.split('\n');
    let currentBlock = null;
    let blockKeys = new Set();
    
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];
        
        // Match language start: "en-US": {
        const langMatch = line.match(/^\s*["']?([\w-]+)["']?\s*:\s*\{\s*$/);
        if (langMatch) {
            currentBlock = langMatch[1];
            blockKeys = new Set();
            newMiddle += line + '\n';
            continue;
        }
        
        // Match block end: },
        if (currentBlock && line.match(/^\s*\},?\s*$/)) {
            currentBlock = null;
            newMiddle += line + '\n';
            continue;
        }
        
        // Match key-value: "key": "value",
        if (currentBlock) {
            const kvMatch = line.match(/^\s*"([^"]+)"\s*:/);
            if (kvMatch) {
                const key = kvMatch[1];
                if (blockKeys.has(key)) {
                    // Skip duplicate
                    continue;
                }
                blockKeys.add(key);
            }
        }
        
        newMiddle += line + '\n';
    }
    
    fs.writeFileSync(file, before + newMiddle + after);
    console.log("Deduplicated lines.");
}
