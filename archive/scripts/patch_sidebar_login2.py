import re

with open('src/components/layout/Sidebar.tsx', 'r') as f:
    content = f.read()

content = content.replace("import { Command, Plus, LayoutDashboard, FolderOpen, Settings, Key, HelpCircle, LogOut } from 'lucide-react';", "import { Command, Plus, LayoutDashboard, FolderOpen, Settings, Key, HelpCircle, LogOut, LogIn } from 'lucide-react';")

content = content.replace("<><LogOut className=\"w-4 h-4\" /> Sign In</>", "<><LogIn className=\"w-4 h-4\" /> Sign In</>")

with open('src/components/layout/Sidebar.tsx', 'w') as f:
    f.write(content)
