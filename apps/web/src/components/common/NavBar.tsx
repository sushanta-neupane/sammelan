'use client';

import { Bell, Expand } from 'lucide-react';
import { DiamondIcon } from '../icons/Icons';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

const NavBar = () => {
  return (
    <nav className=" py-4 px-6 w-full bg-white  flex justify-between items-center ">
      <div>Logo Here</div>

      <div className="flex items-center gap-5">
        <Button variant={'secondary'}>
          <DiamondIcon /> See Plans
        </Button>

        <Button variant={'ghost'} className="border">
          <Expand />
        </Button>

        <Button variant={'ghost'} className="border">
          <Bell />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="w-10 h-10 rounded-[8px] bg-red-300 cursor-pointer">
              {' '}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-41.75" align="start">
            <DropdownMenuGroup>
              <DropdownMenuLabel className=" px-4 py-2">
                <div className="flex flex-col w-full ">
                  <div className="text-sm font-medium">Yuna Collection</div>
                  <div className="text-placeholder_brand  font-normal text-sm">
                    demo@demo.com
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuItem>
                Profile
                <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem>
                Billing
                <DropdownMenuShortcut>⌘B</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem>
                Settings
                <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
};

export default NavBar;
