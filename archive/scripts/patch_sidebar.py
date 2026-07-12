import re

with open('src/components/layout/Sidebar.tsx', 'r') as f:
    content = f.read()

content = content.replace("interface SidebarProps {\n  currentView: ViewState;\n  onNavigate: (view: ViewState) => void;\n  onNewProject: () => void;\n  onLogout: () => void;\n}", "interface SidebarProps {\n  currentView: ViewState;\n  onNavigate: (view: ViewState) => void;\n  onNewProject: () => void;\n  onLogout: () => void;\n  isGuest?: boolean;\n}")

content = content.replace("export function Sidebar({ currentView, onNavigate, onNewProject, onLogout }: SidebarProps) {", "export function Sidebar({ currentView, onNavigate, onNewProject, onLogout, isGuest }: SidebarProps) {")

content = content.replace("<LogOut className=\"w-4 h-4\" /> Logout", "{isGuest ? <><LogOut className=\"w-4 h-4\" /> Sign In / Sign Up</> : <><LogOut className=\"w-4 h-4\" /> Logout</>}")
content = content.replace("<h3 className=\"text-lg font-semibold text-zinc-900 dark:text-white mb-2\">Confirm Logout</h3>", "<h3 className=\"text-lg font-semibold text-zinc-900 dark:text-white mb-2\">{isGuest ? 'Sign In / Sign Up' : 'Confirm Logout'}</h3>")
content = content.replace("<p className=\"text-zinc-500 dark:text-zinc-400 mb-6 text-sm\">Are you sure you want to log out of your account?</p>", "<p className=\"text-zinc-500 dark:text-zinc-400 mb-6 text-sm\">{isGuest ? 'You will need to create an account or sign in to save your progress.' : 'Are you sure you want to log out of your account?'}</p>")

with open('src/components/layout/Sidebar.tsx', 'w') as f:
    f.write(content)
