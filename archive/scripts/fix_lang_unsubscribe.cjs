const fs = require('fs');
const file = 'src/contexts/LanguageContext.tsx';
let content = fs.readFileSync(file, 'utf8');

const oldCode = `  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        onSnapshot(userRef, (doc) => {
          if (doc.exists() && doc.data().language) {
            setLanguageState(doc.data().language);
            document.documentElement.lang = doc.data().language;
          }
        });
      }
    });
    return () => unsubscribe();
  }, []);`;

const newCode = `  useEffect(() => {
    let unsubs = [];
    const unsubscribe = auth.onAuthStateChanged((user) => {
      // Clean up previous user snapshot if any
      unsubs.forEach(u => u());
      unsubs = [];
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        const us = onSnapshot(userRef, (doc) => {
          if (doc.exists() && doc.data().language) {
            setLanguageState(doc.data().language);
            document.documentElement.lang = doc.data().language;
          }
        });
        unsubs.push(us);
      }
    });
    return () => {
      unsubscribe();
      unsubs.forEach(u => u());
    };
  }, []);`;

content = content.replace(oldCode, newCode);
fs.writeFileSync(file, content);
console.log("Updated LanguageContext.tsx");
