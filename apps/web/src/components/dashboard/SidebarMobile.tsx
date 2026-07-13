"use client";

import { Menu } from "lucide-react";
import { useState } from "react";
import SidebarContent from "@/components/dashboard/SidebarContent";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const SidebarMobile = ({ role }: { role?: string }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="bg-white shadow-sm">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Open sidebar menu</span>
          </Button>
        </SheetTrigger>

        <SheetContent side="left" className="w-72 p-0 sm:max-w-72">
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          <SidebarContent
            mobile
            onLinkClick={() => setIsMobileOpen(false)}
            role={role}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default SidebarMobile;
