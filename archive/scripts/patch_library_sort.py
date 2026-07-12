import re

with open('src/components/views/LibraryView.tsx', 'r') as f:
    content = f.read()

old_sort = """      // Sort in memory by time (descending)
      projs.sort((a, b) => {
        return new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime();
      });"""

new_sort = """      // Sort in memory by time (descending)
      projs.sort((a, b) => {
        const timeA = a.dateCreated === 'Just now' ? Date.now() : new Date(a.dateCreated).getTime();
        const timeB = b.dateCreated === 'Just now' ? Date.now() : new Date(b.dateCreated).getTime();
        return timeB - timeA;
      });"""

content = content.replace(old_sort, new_sort)

with open('src/components/views/LibraryView.tsx', 'w') as f:
    f.write(content)
