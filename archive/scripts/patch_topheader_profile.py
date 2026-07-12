import re

with open('src/components/layout/TopHeader.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    "export function TopHeader({ showToast, user, isGuest }: { showToast: (msg: string) => void, user?: User | null, isGuest?: boolean }) {",
    "export function TopHeader({ showToast, user, isGuest, onProfileClick }: { showToast: (msg: string) => void, user?: User | null, isGuest?: boolean, onProfileClick?: () => void }) {"
)

content = content.replace(
    "onClick={() => showToast('Opening profile...')}",
    "onClick={() => onProfileClick ? onProfileClick() : showToast('Opening profile...')}"
)

with open('src/components/layout/TopHeader.tsx', 'w') as f:
    f.write(content)
