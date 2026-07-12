import re

with open('src/components/views/LibraryView.tsx', 'r') as f:
    content = f.read()

content = content.replace("import { useAuth } from '../../hooks/useAuth';", "import { auth } from '../../lib/firebase';\nimport { User } from 'firebase/auth';")

content = content.replace("export function LibraryView({ showToast }: { showToast: (msg: string) => void }) {", "export function LibraryView({ showToast, user }: { showToast: (msg: string) => void; user: User | null }) {")
content = content.replace("const { user } = useAuth();", "")

with open('src/components/views/LibraryView.tsx', 'w') as f:
    f.write(content)
