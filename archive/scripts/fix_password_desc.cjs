const fs = require('fs');
const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

const replacements = [
  ['"accountTab.passwordDesc": "Last changed just now"', '"accountTab.passwordDesc": "Manage your password"'],
  ['"accountTab.passwordDesc": "अंतिम बार अभी-अभी बदला गया"', '"accountTab.passwordDesc": "अपना पासवर्ड प्रबंधित करें"'],
  ['"accountTab.passwordDesc": "Último cambio hace un momento"', '"accountTab.passwordDesc": "Gestiona tu contraseña"'],
  ['"accountTab.passwordDesc": "刚刚更改"', '"accountTab.passwordDesc": "管理您的密码"'],
  ['"accountTab.passwordDesc": "Dernière modification à l\'instant"', '"accountTab.passwordDesc": "Gérez votre mot de passe"'],
  ['"accountTab.passwordDesc": "Zuletzt gerade eben geändert"', '"accountTab.passwordDesc": "Verwalten Sie Ihr Passwort"'],
  ['"accountTab.passwordDesc": "たった今変更されました"', '"accountTab.passwordDesc": "パスワードを管理する"'],
  ['"accountTab.passwordDesc": "Kakahuli lang pinalitan"', '"accountTab.passwordDesc": "Pamahalaan ang iyong password"'],
  ['"accountTab.passwordDesc": "방금 변경됨"', '"accountTab.passwordDesc": "비밀번호 관리"']
];

for (const [oldStr, newStr] of replacements) {
    content = content.replaceAll(oldStr, newStr);
}

fs.writeFileSync(file, content);
console.log("Password description updated.");
