'use client';

import { LoaderCircle, LogOutIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { logoutAction } from '@/action/auth';
import { DropdownMenuItem } from '../ui/dropdown-menu';

const LogOut = () => {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    setLoading(true);
    const response = await logoutAction();
    if (response.status) {
      toast.success('Logout successful', {
        description: 'You have been successfully logged out.',
      });
      router.push('/sign-in');
    } else {
      toast.error('Logout failed', {
        description: response.message,
      });
    }
    setLoading(false);
  };

  return (
    <DropdownMenuItem
      className="p-4 cursor-pointer focus:bg-white"
      disabled={loading}
      onClick={(e) => {
        e.preventDefault();
        handleLogout();
      }}
    >
      {loading ? (
        <LoaderCircle className="animate-spin" />
      ) : (
        <LogOutIcon className="rotate-180" />
      )}
      <span>Log out</span>
    </DropdownMenuItem>
  );
};

export { LogOut };
