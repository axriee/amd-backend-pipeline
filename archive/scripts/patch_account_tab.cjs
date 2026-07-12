const fs = require('fs');
const file = 'src/components/views/AccountTab.tsx';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('useLanguage')) {
    content = content.replace("import { User } from 'firebase/auth';", "import { User } from 'firebase/auth';\nimport { useLanguage } from '../../contexts/LanguageContext';");
}

content = content.replace(/export function AccountTab\(\{ showToast, user \}: \{ showToast: \(msg: string\) => void, user\?: User \| null \}\) \{/g, "export function AccountTab({ showToast, user }: { showToast: (msg: string) => void, user?: User | null }) {\n  const { t } = useLanguage();");

// Replacements
content = content.replace(/>Delete Account<\/h3>/g, ">{t('accountTab.deleteAccountTitle')}</h3>");
content = content.replace(/>\s*Are you sure you want to delete your account\? This action is permanent and cannot be undone\. All your data will be lost\.\s*<\/p>/g, ">\n              {t('accountTab.deleteAccountDesc')}\n            </p>");
content = content.replace(/>\s*Cancel\s*<\/button>/g, ">\n                {t('accountTab.cancel')}\n              </button>");
content = content.replace(/>\s*Yes, Delete Account\s*<\/button>/g, ">\n                {t('accountTab.yesDelete')}\n              </button>");
content = content.replace(/>This feature is not available yet\.<\/p>/g, ">{t('accountTab.featureLocked')}</p>");
content = content.replace(/>\s*Subscription & Billing\s*<\/h3>/g, ">\n                {t('accountTab.subscriptionTitle')}\n              </h3>");
content = content.replace(/>Manage your plan and payment methods<\/p>/g, ">{t('accountTab.subscriptionDesc')}</p>");
content = content.replace(/>Payment Methods<\/p>/g, ">{t('accountTab.paymentMethods')}</p>");
content = content.replace(/>No active payment methods<\/p>/g, ">{t('accountTab.noPaymentMethods')}</p>");
content = content.replace(/>\s*Security\s*<\/h3>/g, ">\n          {t('accountTab.securityTitle')}\n        </h3>");
content = content.replace(/>Password<\/p>/g, ">{t('accountTab.password')}</p>");
content = content.replace(/>Last changed just now<\/p>/g, ">{t('accountTab.passwordDesc')}</p>");
content = content.replace(/>\s*Update\s*<\/button>/g, ">\n              {t('accountTab.updateBtn')}\n            </button>");
content = content.replace(/>Two-Factor Authentication \(2FA\)<\/p>/g, ">{t('accountTab.twoFactor')}</p>");
content = content.replace(/>Add an extra layer of security<\/p>/g, ">{t('accountTab.twoFactorDesc')}</p>");
content = content.replace(/>Active Sessions<\/h4>/g, ">{t('accountTab.activeSessions')}</h4>");
content = content.replace(/>Current Session<\/p>/g, ">{t('accountTab.currentSession')}</p>");
content = content.replace(/>Data Control<\/h3>/g, ">{t('accountTab.dataControlTitle')}</h3>");
content = content.replace(/>\s*Export My Data\s*<\/button>/g, ">\n            <Download className=\"w-4 h-4\" />\n            {t('accountTab.exportData')}\n          </button>");
content = content.replace(/>\s*Delete Account\s*<\/button>/g, ">\n            <Trash2 className=\"w-4 h-4\" />\n            {t('accountTab.deleteAccountBtn')}\n          </button>");

fs.writeFileSync(file, content);
console.log("AccountTab.tsx updated.");
