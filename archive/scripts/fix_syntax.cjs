const fs = require('fs');
const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

// The errors say "Property assignment expected" and "',' expected". This suggests things like "accountTab.currentDevice": "Current Device" without a trailing comma, or perhaps something else like a double quote issue.
// Let's just fix it automatically.
// The blocks I added didn't have a trailing comma?
// No, I added trailing commas in add_current_device.cjs: '"accountTab.currentDevice": "Current Device",'
// But for add_profile_view_lang it had:
// "profileView.tabHistory": "History",
// In update_tabs.cjs I added:
// "accountTab.deleteAccountTitle": ...
// "history.noLogs": "No activity logs found.",
// Wait, I appended to the end of blocks maybe?

// Let's do a regex to fix any missing commas before a string key:
content = content.replace(/"([^"]+)":/g, (match, p1, offset, string) => {
    // If the character before this (excluding whitespace) isn't a comma or opening brace, add a comma
    let i = offset - 1;
    while(i >= 0 && /\s/.test(string[i])) {
        i--;
    }
    if (string[i] !== ',' && string[i] !== '{') {
        return ',' + match;
    }
    return match;
});

// Also replace double commas
content = content.replace(/,,/g, ',');

fs.writeFileSync(file, content);
