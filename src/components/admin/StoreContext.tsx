"use client";

import { createContext, useContext, useEffect, useState } from "react";

const StoreContext = createContext<{
  storeId: string;
  setStoreId: (id: string) => void;
}>({ storeId: "", setStoreId: () => {} });

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [storeId, setStoreId] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("admin_selected_store");
    if (saved) setStoreId(saved);
  }, []);

  const updateStore = (id: string) => {
    setStoreId(id);
    localStorage.setItem("admin_selected_store", id);
  };

  return (
    <StoreContext.Provider value={{ storeId, setStoreId: updateStore }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useSelectedStore() {
  return useContext(StoreContext);
}
