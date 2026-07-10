export const saveVideoLocal = async (projectId: string, file: File): Promise<void> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("videoDB", 1);
    
    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("videos")) {
        db.createObjectStore("videos", { keyPath: "id" });
      }
    };
    
    request.onsuccess = (e: any) => {
      const db = e.target.result;
      const tx = db.transaction("videos", "readwrite");
      const store = tx.objectStore("videos");
      store.put({ id: projectId, file: file, type: file.type });
      tx.oncomplete = () => resolve();
      tx.onerror = (err: any) => reject(err);
    };
    
    request.onerror = (err) => reject(err);
  });
};

export const getVideoLocal = async (projectId: string): Promise<Blob | null> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("videoDB", 1);
    
    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("videos")) {
        db.createObjectStore("videos", { keyPath: "id" });
      }
    };
    
    request.onsuccess = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("videos")) {
        resolve(null);
        return;
      }
      const tx = db.transaction("videos", "readonly");
      const store = tx.objectStore("videos");
      const getRequest = store.get(projectId);
      
      getRequest.onsuccess = () => {
        if (getRequest.result) {
          resolve(getRequest.result.file);
        } else {
          resolve(null);
        }
      };
      
      getRequest.onerror = (err: any) => reject(err);
    };
    
    request.onerror = (err) => reject(err);
  });
};

export const deleteVideoLocal = async (projectId: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("videoDB", 1);
    
    request.onsuccess = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("videos")) {
        resolve();
        return;
      }
      const tx = db.transaction("videos", "readwrite");
      const store = tx.objectStore("videos");
      store.delete(projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = (err: any) => reject(err);
    };
    
    request.onerror = (err) => reject(err);
  });
};
