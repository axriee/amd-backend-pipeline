import re

with open('src/components/auth/AuthScreen.tsx', 'r') as f:
    content = f.read()

content = content.replace("export function AuthScreen({ onAuthSuccess, onGuestLogin }: { onAuthSuccess: () => void, onGuestLogin: () => void }) {", "import { X } from 'lucide-react';\nexport function AuthScreen({ onAuthSuccess, onGuestLogin, isModal, onClose }: { onAuthSuccess: () => void, onGuestLogin: () => void, isModal?: boolean, onClose?: () => void }) {")

# We want to change the root div depending on isModal.
# The original is:
# return (
#     <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
#       <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-sm border border-zinc-200">

new_root = """  return (
    <div className={isModal ? "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" : "min-h-screen bg-zinc-50 flex items-center justify-center p-4"}>
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl border border-zinc-200 relative">
        {isModal && onClose && (
          <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        )}"""

content = content.replace("  return (\n    <div className=\"min-h-screen bg-zinc-50 flex items-center justify-center p-4\">\n      <div className=\"max-w-md w-full bg-white p-8 rounded-3xl shadow-sm border border-zinc-200\">", new_root)

# Hide "Continue without an account" if in modal mode
content = content.replace("<div className=\"mt-4 text-center\">\n          <button\n            onClick={handleGuestLogin}", "{!isModal && (\n        <div className=\"mt-4 text-center\">\n          <button\n            onClick={handleGuestLogin}")
content = content.replace("Continue without an account\n          </button>\n        </div>\n      </div>", "Continue without an account\n          </button>\n        </div>\n        )}\n      </div>")

with open('src/components/auth/AuthScreen.tsx', 'w') as f:
    f.write(content)
