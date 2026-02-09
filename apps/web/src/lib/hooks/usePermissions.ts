import { useContext } from 'react';
import { PermissionsContext } from '@/lib/providers/PermissionsProvider';
import type { PermissionsContextType } from '@/lib/types/permissions';

const usePermissions = () => {
  const context = useContext(PermissionsContext) as PermissionsContextType;

  if (!context) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }

  return context;
};

export default usePermissions;
