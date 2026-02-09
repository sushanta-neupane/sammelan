export type PermissionsActionsType = 'delete' | 'view' | 'add' | 'change';

export type PermissionsType = {
  isAdmin: boolean;
  actions: {
    model: string;
    allowed_actions: PermissionsActionsType[];
  }[];
};

export type PermissionsContextType = {
  permissions: PermissionsType | undefined;
  setPermissions: React.Dispatch<
    React.SetStateAction<PermissionsType | undefined>
  >;
};
