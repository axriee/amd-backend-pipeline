import { useState, useEffect, useCallback } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

let pendingCreditsRequest: Promise<any> | null = null;

export function useCredits(user: any) {
  const [credits, setCredits] = useState({ max: 50, used: 0, resetTime: 0 });

  const fetchCredits = useCallback(async () => {
    try {
      if (!user || !user.uid) {
        if (!pendingCreditsRequest) {
          pendingCreditsRequest = fetch('/api/credits')
            .then(res => res.ok ? res.json() : null)
            .finally(() => { pendingCreditsRequest = null; });
        }
        const data = await pendingCreditsRequest;
        if (data) {
          setCredits(data);
        }
      } else {
        // Logged in users: fetch directly from Firestore to avoid backend cache
        const userRef = doc(db, 'user_credits', user.uid);
        const docSnap = await getDoc(userRef);
        let balance = 50;
        if (docSnap.exists()) {
          balance = docSnap.data().balance;
        }
        setCredits({ max: 50, used: 50 - balance, balance, resetTime: 0 } as any);
      }
    } catch (e) {
      /* console.warn("Failed to fetch credits", e); */
    }
  }, [user]);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    if (user && user.uid) {
      const userRef = doc(db, 'user_credits', user.uid);
      unsubscribe = onSnapshot(userRef, (docSnap) => {
        let balance = 50;
        if (docSnap.exists()) {
          balance = docSnap.data().balance;
        }
        setCredits({
          max: 50,
          used: 50 - balance,
          balance: balance,
          resetTime: 0
        } as any);
      }, (error) => {
        console.warn("Firestore listener denied. Falling back to polling...", error);
        // Fallback polling if firestore rules block the frontend
        const intervalId = setInterval(fetchCredits, 10000);
        unsubscribe = () => clearInterval(intervalId);
      });
    } else {
      const timer = setTimeout(() => fetchCredits(), 0);
      unsubscribe = () => clearTimeout(timer);
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user, fetchCredits]);

  return { credits, fetchCredits };
}
