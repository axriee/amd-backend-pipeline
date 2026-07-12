import re

with open('src/hooks/usePipeline.ts', 'r') as f:
    content = f.read()

content = content.replace("console.error('Failed to create project record', e);", "console.error('Failed to create project record', e);\n      alert('Failed to create project record: ' + e.message);")

with open('src/hooks/usePipeline.ts', 'w') as f:
    f.write(content)
