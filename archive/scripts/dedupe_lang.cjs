const fs = require('fs');

const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

// I will write a script to deduplicate the keys in each block.
// Each language block starts with "lang": {
// Let's parse the file to find all blocks and deduplicate them.

// To make it easy, let's just parse the file and re-write the blocks.
// Actually, it's easier to use a regex to extract the keys and keep the LAST occurrence.
// Since it's a TSX file, we need to be careful.

// Let's match the `translations: Record<string, Record<string, string>> = { ... }` block
const startIdx = content.indexOf('const translations: Record<string, Record<string, string>> = {');
const endIdx = content.indexOf('};', startIdx);

if (startIdx !== -1 && endIdx !== -1) {
    const preamble = content.substring(0, startIdx);
    const postamble = content.substring(endIdx);
    
    // We can evaluate the translations object since it's just JS object syntax (if we convert it)
    // Actually, it's safer to just do simple string manipulation.
    let translationsString = content.substring(startIdx + 'const translations: Record<string, Record<string, string>> = '.length, endIdx);
    
    // Let's use eval to parse it. We need to be careful with trailing commas and newlines.
    // It's a standard JS object literal. 
    try {
        const translations = eval('(' + translationsString + ')');
        
        let newTranslationsString = '{\n';
        for (const [lang, keys] of Object.entries(translations)) {
            newTranslationsString += `  "${lang}": {\n`;
            for (const [key, val] of Object.entries(keys)) {
                // escape quotes in val
                const escapedVal = val.replace(/"/g, '\\"');
                newTranslationsString += `    "${key}": "${escapedVal}",\n`;
            }
            // remove last comma
            newTranslationsString = newTranslationsString.replace(/,\n$/, '\n');
            newTranslationsString += `  },\n`;
        }
        newTranslationsString = newTranslationsString.replace(/,\n$/, '\n');
        newTranslationsString += '}';
        
        fs.writeFileSync(file, preamble + 'const translations: Record<string, Record<string, string>> = ' + newTranslationsString + postamble);
        console.log("Deduplicated LanguageContext.tsx successfully via eval!");
    } catch (e) {
        console.error("Eval failed", e);
    }
}
