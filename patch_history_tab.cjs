const fs = require('fs');
const file = 'src/components/views/HistoryTab.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace "Usage Metrics"
content = content.replace(/>\s*Usage Metrics\s*<\/h3>/g, ">\n          {t('history.usageMetrics') || 'Usage Metrics'}\n        </h3>");

fs.writeFileSync(file, content);
