const fs = require('fs');
const file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

const oldEffect = `  useEffect(() => {
    // Checking the Cache on Page Load
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
      try {
        const parsedUser = JSON.parse(userStr);
        // We cast it to any here to satisfy TypeScript since it's missing some Firebase properties,
        // but it satisfies the requirement of updating the React state
        setUser(parsedUser as any);
        setAuthLoading(false);
      } catch (err) {
        console.error('Failed to parse cached user', err);
      }
    }
  }, []);`;

content = content.replace(oldEffect, '');
fs.writeFileSync(file, content);
console.log("App cache loading effect removed.");
