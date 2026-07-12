import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add showAuthModal state
content = content.replace("const [isEditingTitle, setIsEditingTitle] = useState(false);", "const [isEditingTitle, setIsEditingTitle] = useState(false);\n  const [showAuthModal, setShowAuthModal] = useState(false);")

# If auth modal is shown, it should clear when user is logged in
content = content.replace("setUser(currentUser);\n      setAuthLoading(false);", "setUser(currentUser);\n      setAuthLoading(false);\n      if (currentUser) setShowAuthModal(false);")

# Add onLoginClick to Sidebar
content = content.replace("<Sidebar \n        isGuest={isGuest} \n        currentView={currentView}\n        onNavigate={setCurrentView}\n        onNewProject={() => {\n          setCurrentView('dashboard');\n          resetPipeline();\n          setProjectTitle('New Project');\n          setIsEditingTitle(false);\n        }}\n        onLogout={handleLogout}\n      />", "<Sidebar \n        isGuest={isGuest} \n        currentView={currentView}\n        onNavigate={setCurrentView}\n        onNewProject={() => {\n          setCurrentView('dashboard');\n          resetPipeline();\n          setProjectTitle('New Project');\n          setIsEditingTitle(false);\n        }}\n        onLogout={handleLogout}\n        onLoginClick={() => setShowAuthModal(true)}\n      />")

# Add AuthScreen modal overlay
content = content.replace("    </div>\n  );\n}\n", "      {showAuthModal && (\n        <AuthScreen \n          onAuthSuccess={() => setShowAuthModal(false)} \n          onGuestLogin={() => setShowAuthModal(false)}\n          isModal={true}\n          onClose={() => setShowAuthModal(false)}\n        />\n      )}\n    </div>\n  );\n}\n")

with open('src/App.tsx', 'w') as f:
    f.write(content)
