import { useContext } from 'react';
import { PermissionsContext } from '@/lib/providers/PermissionsProvider';
import type {
  PermissionsActionsType,
  PermissionsContextType,
} from '@/lib/types/permissions';

const useHasPermission = (model: string, action: PermissionsActionsType) => {
  const context = useContext(PermissionsContext) as PermissionsContextType;

  if (!context) {
    throw new Error(
      'useHasPermission must be used within a PermissionsProvider',
    );
  }

  const { permissions } = context;

  const hasPermission = () => {
    if (!permissions) return false;
    if (permissions.isAdmin) return true;
    const permission = permissions.actions.find((perm) => perm.model === model);
    return permission ? permission.allowed_actions.includes(action) : false;
  };

  return hasPermission();
};

export default useHasPermission;
