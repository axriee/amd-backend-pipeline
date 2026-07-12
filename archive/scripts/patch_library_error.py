import re

with open('src/components/views/LibraryView.tsx', 'r') as f:
    content = f.read()

content = content.replace("setProjects(projs);\n    });", "setProjects(projs);\n    }, (err) => {\n      console.error('Library onSnapshot error:', err);\n    });")

with open('src/components/views/LibraryView.tsx', 'w') as f:
    f.write(content)
