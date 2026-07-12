import re

with open('src/components/views/LibraryView.tsx', 'r') as f:
    content = f.read()

# Add createdAtRaw to Project interface
content = content.replace("captions?: any;", "captions?: any;\n  createdAtRaw?: number;")

# Set it during parse
content = content.replace("dateCreated: data.createdAt ? new Date(data.createdAt.toMillis()).toLocaleDateString() : 'Just now',", "dateCreated: data.createdAt ? new Date(data.createdAt.toMillis()).toLocaleDateString() : 'Just now',\n          createdAtRaw: data.createdAt ? data.createdAt.toMillis() : Date.now(),")

# Sort by it
old_sort = """      // Sort in memory by time (descending)
      projs.sort((a, b) => {
        const timeA = a.dateCreated === 'Just now' ? Date.now() : new Date(a.dateCreated).getTime();
        const timeB = b.dateCreated === 'Just now' ? Date.now() : new Date(b.dateCreated).getTime();
        return timeB - timeA;
      });"""

new_sort = """      // Sort in memory by time (descending)
      projs.sort((a, b) => {
        return (b.createdAtRaw || 0) - (a.createdAtRaw || 0);
      });"""

content = content.replace(old_sort, new_sort)

with open('src/components/views/LibraryView.tsx', 'w') as f:
    f.write(content)
