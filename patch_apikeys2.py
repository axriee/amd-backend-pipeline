import re

file_path = "src/contexts/LanguageContext.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

translations = {
    "en-US": """
    "apikeys.featureLockedTitle": "Feature Locked",
    "apikeys.featureLockedDesc": "The ability to add custom API keys for external providers is currently under development. This feature will be available in a future update.",
""",
    "en-GB": """
    "apikeys.featureLockedTitle": "Feature Locked",
    "apikeys.featureLockedDesc": "The ability to add custom API keys for external providers is currently under development. This feature will be available in a future update.",
""",
    "hi-IN": """
    "apikeys.featureLockedTitle": "सुविधा लॉक की गई (Feature Locked)",
    "apikeys.featureLockedDesc": "बाहरी प्रदाताओं के लिए कस्टम API कुंजियाँ जोड़ने की क्षमता वर्तमान में विकास के अधीन है। यह सुविधा भविष्य के अपडेट में उपलब्ध होगी।",
""",
    "es-ES": """
    "apikeys.featureLockedTitle": "Función Bloqueada",
    "apikeys.featureLockedDesc": "La capacidad de agregar claves API personalizadas para proveedores externos se encuentra actualmente en desarrollo. Esta función estará disponible en una futura actualización.",
""",
    "zh-CN": """
    "apikeys.featureLockedTitle": "功能已锁定",
    "apikeys.featureLockedDesc": "为外部提供商添加自定义 API 密钥的功能目前正在开发中。此功能将在未来的更新中提供。",
""",
    "fr-FR": """
    "apikeys.featureLockedTitle": "Fonctionnalité Verrouillée",
    "apikeys.featureLockedDesc": "La possibilité d'ajouter des clés API personnalisées pour des fournisseurs externes est actuellement en cours de développement. Cette fonctionnalité sera disponible dans une prochaine mise à jour.",
""",
    "de-DE": """
    "apikeys.featureLockedTitle": "Funktion Gesperrt",
    "apikeys.featureLockedDesc": "Die Möglichkeit, benutzerdefinierte API-Schlüssel für externe Anbieter hinzuzufügen, befindet sich derzeit in der Entwicklung. Diese Funktion wird in einem zukünftigen Update verfügbar sein.",
""",
    "ja-JP": """
    "apikeys.featureLockedTitle": "機能ロック",
    "apikeys.featureLockedDesc": "外部プロバイダーのカスタムAPIキーを追加する機能は現在開発中です。この機能は将来のアップデートで利用可能になります。",
""",
    "tl-PH": """
    "apikeys.featureLockedTitle": "Naka-lock ang Feature",
    "apikeys.featureLockedDesc": "Ang kakayahang magdagdag ng mga custom na API key para sa mga panlabas na provider ay kasalukuyang ginagawa pa. Ang feature na ito ay magiging available sa isang update sa hinaharap.",
""",
    "ko-KR": """
    "apikeys.featureLockedTitle": "기능 잠금",
    "apikeys.featureLockedDesc": "외부 제공업체의 맞춤형 API 키를 추가하는 기능은 현재 개발 중입니다. 이 기능은 향후 업데이트에서 제공될 예정입니다.",
"""
}

for lang, trans in translations.items():
    pattern = rf'("{lang}":\s*{{)'
    replacement = rf'\1{trans}'
    content = re.sub(pattern, replacement, content)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
