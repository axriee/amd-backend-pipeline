import re

file_path = "src/contexts/LanguageContext.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

translations = {
    "en-US": """
    "profile.changeLangConfirm": "You selected {lang}. Do you want to change the whole system language into {lang}?",
""",
    "en-GB": """
    "profile.changeLangConfirm": "You selected {lang}. Do you want to change the whole system language into {lang}?",
""",
    "hi": """
    "profile.changeLangConfirm": "आपने {lang} चुना है। क्या आप पूरे सिस्टम की भाषा को {lang} में बदलना चाहते हैं?",
""",
    "es": """
    "profile.changeLangConfirm": "Ha seleccionado {lang}. ¿Desea cambiar el idioma de todo el sistema a {lang}?",
""",
    "zh": """
    "profile.changeLangConfirm": "您选择了 {lang}。您想将整个系统语言更改为 {lang} 吗？",
""",
    "fr": """
    "profile.changeLangConfirm": "Vous avez sélectionné {lang}. Voulez-vous changer la langue de tout le système en {lang} ?",
""",
    "de": """
    "profile.changeLangConfirm": "Sie haben {lang} ausgewählt. Möchten Sie die gesamte Systemsprache auf {lang} umstellen?",
""",
    "ja": """
    "profile.changeLangConfirm": "{lang} を選択しました。システム全体の言語を {lang} に変更しますか？",
""",
    "fil": """
    "profile.changeLangConfirm": "Pinili mo ang {lang}. Gusto mo bang baguhin ang buong wika ng system sa {lang}?",
""",
    "ko": """
    "profile.changeLangConfirm": "{lang}을(를) 선택하셨습니다. 전체 시스템 언어를 {lang}(으)로 변경하시겠습니까?",
"""
}

for lang, trans in translations.items():
    pattern = rf'("{lang}":\s*{{)'
    replacement = rf'\1{trans}'
    content = re.sub(pattern, replacement, content)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
