import re

with open('src/components/layout/Sidebar.tsx', 'r') as f:
    content = f.read()

content = content.replace("Confirm Logout", "Confirm Logout")
