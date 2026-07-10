const fs = require('fs');

const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

// Parse the file to find duplicate keys in the dictionary.
// Since we accidentally inserted the keys twice in en-US, we need to remove the second occurrence of those keys.
// The block started around line 178 "settings.title" and goes to "help.res3Desc".
// Instead of complex parsing, let's just find the first instance of '    "settings.title": "Settings",',
// and find the first instance of '    "help.res3Desc": "View the source code and report issues."',
// and see if there are two such blocks in en-US.

const startMarker = '    "settings.title": "Settings",';
const endMarker = '    "help.res3Desc": "View the source code and report issues."';

let parts = content.split('  "en-GB": {');
if (parts.length === 2) {
    let enUS = parts[0];
    let enGB = '  "en-GB": {' + parts[1];
    
    // In en-US, remove the duplicated block
    let startIdx = enUS.indexOf(startMarker);
    if (startIdx !== -1) {
        let firstEndIdx = enUS.indexOf(endMarker, startIdx) + endMarker.length;
        // See if there's a second block
        let secondStartIdx = enUS.indexOf(startMarker, firstEndIdx);
        if (secondStartIdx !== -1) {
            let secondEndIdx = enUS.indexOf(endMarker, secondStartIdx) + endMarker.length;
            // Remove the second block completely
            let before = enUS.slice(0, secondStartIdx);
            let after = enUS.slice(secondEndIdx);
            
            // Clean up any trailing commas and newlines before 'after'
            before = before.trimEnd();
            if (before.endsWith(',')) {
                before = before.slice(0, -1);
            }
            // re-add newline
            enUS = before + '\n' + after;
        }
    }
    
    // In en-GB, do the same
    let gbStartIdx = enGB.indexOf(startMarker);
    if (gbStartIdx !== -1) {
        let firstEndIdx = enGB.indexOf(endMarker, gbStartIdx) + endMarker.length;
        // See if there's a second block
        let secondStartIdx = enGB.indexOf(startMarker, firstEndIdx);
        if (secondStartIdx !== -1) {
            let secondEndIdx = enGB.indexOf(endMarker, secondStartIdx) + endMarker.length;
            // Remove the second block completely
            let before = enGB.slice(0, secondStartIdx);
            let after = enGB.slice(secondEndIdx);
            
            // Clean up any trailing commas and newlines before 'after'
            before = before.trimEnd();
            if (before.endsWith(',')) {
                before = before.slice(0, -1);
            }
            // re-add newline
            enGB = before + '\n' + after;
        }
    }
    
    fs.writeFileSync(file, enUS + enGB);
    console.log("Deduped successfully.");
} else {
    console.log("Could not split on en-GB");
}
