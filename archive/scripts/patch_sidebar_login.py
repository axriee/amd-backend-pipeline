import re

with open('src/components/layout/Sidebar.tsx', 'r') as f:
    content = f.read()

# Add onLoginClick to interface
content = content.replace("onLogout: () => void;", "onLogout: () => void;\n  onLoginClick?: () => void;")
content = content.replace("onLogout, isGuest }: SidebarProps) {", "onLogout, onLoginClick, isGuest }: SidebarProps) {")

# Modify button onClick
content = content.replace("onClick={() => setShowLogoutModal(true)}", "onClick={() => isGuest ? (onLoginClick && onLoginClick()) : setShowLogoutModal(true)}")

# Modify button text
content = content.replace("Sign In / Sign Up</>", "Sign In</>")

with open('src/components/layout/Sidebar.tsx', 'w') as f:
    f.write(content)
