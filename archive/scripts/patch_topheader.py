import re

with open('src/components/layout/TopHeader.tsx', 'r') as f:
    content = f.read()

# Add User icon import
content = content.replace("import { Search, Bell, History } from 'lucide-react';", "import { Search, Bell, History, User as UserIcon } from 'lucide-react';")

content = content.replace("export function TopHeader({ showToast, user }: { showToast: (msg: string) => void, user?: User | null }) {", "export function TopHeader({ showToast, user, isGuest }: { showToast: (msg: string) => void, user?: User | null, isGuest?: boolean }) {")

img_tag = "<img src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.email || 'User'}&background=random`} alt=\"Profile\" className=\"w-full h-full object-cover\" />"
new_avatar = "{isGuest ? <div className=\"w-full h-full flex items-center justify-center bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400\"><UserIcon className=\"w-4 h-4\" /></div> : <img src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.email || 'User'}&background=random`} alt=\"Profile\" className=\"w-full h-full object-cover\" />}"

content = content.replace(img_tag, new_avatar)

with open('src/components/layout/TopHeader.tsx', 'w') as f:
    f.write(content)
