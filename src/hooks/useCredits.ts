import { useState, useEffect, useCallback } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';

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
      }
    } catch (e) {
      /* console.warn("Failed to fetch credits", e); */
    }
  }, [user]);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    if (user && user.uid) {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const projectsRef = collection(db, 'projects');
      const q = query(
        projectsRef, 
        where('userId', '==', user.uid)
      );
      
      unsubscribe = onSnapshot(q, (snapshot) => {
        let countToday = 0;
        snapshot.forEach(doc => {
          const data = doc.data();
          if (data.createdAt) {
            const date = data.createdAt.toDate();
            if (date.getTime() >= startOfDay.getTime()) {
              countToday++;
            }
          }
        });
        
        setCredits({
          max: 50,
          used: countToday,
          resetTime: startOfDay.getTime() + 24 * 60 * 60 * 1000
        });
      }, () => {});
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
