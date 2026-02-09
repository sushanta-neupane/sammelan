'use client';

import type React from 'react';
import { createContext, useEffect, useState } from 'react';
import type {
  PermissionsContextType,
  PermissionsType,
} from '@/lib/types/permissions';

export const PermissionsContext = createContext<
  PermissionsContextType | undefined
>(undefined);

const PermissionsProvider = ({ children }: { children: React.ReactNode }) => {
  const [permissions, setPermissions] = useState<PermissionsType | undefined>(
    undefined,
  );

  useEffect(() => {
    const storedPermsissions = localStorage.getItem('permissions');

    if (
      storedPermsissions === null ||
      storedPermsissions === JSON.stringify([])
    ) {
      setPermissions(undefined);
    } else {
      const parsedPermission = JSON.parse(storedPermsissions);
      setPermissions(parsedPermission as PermissionsType);
    }
  }, []);

  useEffect(() => {
    if (!permissions) return;
    localStorage.setItem('permissions', JSON.stringify(permissions));
  }, [permissions]);

  return (
    <PermissionsContext.Provider value={{ permissions, setPermissions }}>
      {children}
    </PermissionsContext.Provider>
  );
};

export default PermissionsProvider;
