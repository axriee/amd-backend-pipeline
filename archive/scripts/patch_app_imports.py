import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

if "import { ProfileView }" not in content:
    content = content.replace("import { HelpView } from './components/views/HelpView';", "import { HelpView } from './components/views/HelpView';\nimport { ProfileView } from './components/views/ProfileView';")

render_content_switch_old = """      case 'settings':
        return <SettingsView />;"""
        
render_content_switch_new = """      case 'settings':
        return <SettingsView />;
      case 'profile':
        return <ProfileView user={user} isGuest={isGuest} />;"""

if "case 'profile':" not in content:
    content = content.replace(render_content_switch_old, render_content_switch_new)

with open('src/App.tsx', 'w') as f:
    f.write(content)
