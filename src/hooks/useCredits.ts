import { useState, useEffect, useCallback } from 'react';
import { db } from '../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

export function useCredits(user: any) {
  const [credits, setCredits] = useState({ max: 50, used: 0, resetTime: 0 });

  const fetchCredits = useCallback(async () => {
    try {
      if (!user || !user.uid) {
        const res = await fetch('/api/credits');
        if (res.ok) {
          const data = await res.json();
          setCredits(data);
        }
      } else {
        // Logged in users: fetch directly from Firestore to avoid backend cache
        const { getDoc } = await import('firebase/firestore');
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
      fetchCredits(); // Initial fetch while snapshot connects
      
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
      fetchCredits();
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user, fetchCredits]);

  return { credits, fetchCredits };
}
