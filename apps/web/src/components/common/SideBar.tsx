'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@radix-ui/react-accordion';
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  ClipboardList,
  FileText,
  Folder,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Package,
  Palette,
  PlugIcon,
  Repeat,
  Settings,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';
import { cn } from '@/lib/utils';
import { buttonVariants } from '../ui/button';
import { Separator } from '../ui/separator';

export function AppSidebar() {
  const SIDEBAR_DATA = [
    {
      title: 'Store Overview',
      items: [
        {
          label: 'Dashboard',
          href: '/dashboard',
          icon: LayoutDashboard,
          active: true,
        },
        {
          label: 'Product',
          href: '/products',
          icon: Package,
          children: [
            { label: 'All Products', href: '/products/all' },
            { label: 'Add Product', href: '/products/add' },
          ],
        },
        { label: 'POS', href: '/pos', icon: ShoppingCart },
        { label: 'Orders', href: '/orders', icon: ClipboardList },
        { label: 'Customers', href: '/customers', icon: Users },
        { label: 'Shipping', href: '/shipping', icon: Truck },
        { label: 'Analytics', href: '/analytics', icon: BarChart3 },
        { label: 'File Manager', href: '/files', icon: Folder },
        { label: 'Transactions', href: '/transactions', icon: Repeat },
        { label: 'Marketing', href: '/marketing', icon: Megaphone },
      ],
    },
    {
      title: 'Customizations',
      items: [
        { label: 'Pages', href: '/pages', icon: FileText },
        { label: 'Theme', href: '/theme', icon: Palette },
        { label: 'Apps', href: '/apps', icon: PlugIcon },
      ],
    },
    {
      title: 'Support',
      items: [
        { label: 'Support', href: '/support', icon: LifeBuoy },
        { label: 'Setting', href: '/settings', icon: Settings },
      ],
    },
    {
      title: 'Chat',
      items: [
        {
          label: 'Messenger',
          href: '/chat/messenger',
          icon: '/icons/messenger.png',
          isPng: true,
          badge: 3,
        },
        {
          label: 'Instagram',
          href: '/chat/instagram',
          icon: '/icons/instagram.png',
          isPng: true,
          badge: 4,
        },
      ],
    },
  ];

  return (
    <aside className=" bg-white p-4 ">
      <div className="flex flex-col">
        <Link
          href="#"
          className="flex items-center justify-center gap-2 text-sm text-primary_brand bg-primary_light_brand py-2 rounded"
        >
          Visit Yuna Store
          <ArrowRight strokeWidth={2} className="w-3.5 h-3.5" />
        </Link>

        <div className="py-4 space-y-4">
          {SIDEBAR_DATA.map((section, idx) => (
            <React.Fragment key={section.title}>
              <div className="space-y-2">
                <div className="text-placeholder_brand font-medium text-xs/normal">
                  {section.title}
                </div>

                {section.items.map((item) => {
                  const hasChildren = 'children' in item;
                  const isPng = 'isPng' in item && item.isPng;
                  const isActive = 'active' in item && item.active;
                  const hasBadge = 'badge' in item;
                  const Icon = typeof item.icon === 'string' ? null : item.icon;

                  return (
                    <React.Fragment key={item.label}>
                      {hasChildren ? (
                        <Accordion type="single" collapsible>
                          <AccordionItem
                            value={item.label}
                            className="space-y-1"
                          >
                            <AccordionTrigger asChild>
                              <Link
                                href="#"
                                className={cn(
                                  buttonVariants({
                                    variant: 'ghost',
                                    size: 'md',
                                  }),
                                  'group w-full justify-start',
                                  isActive && 'bg-primary_light_brand',
                                )}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <div className="flex items-center gap-2">
                                    {Icon && <Icon />}
                                    {item.label}
                                  </div>
                                  <ChevronDown className="h-4 w-4 transition-transform group-aria-expanded:rotate-180" />
                                </div>
                              </Link>
                            </AccordionTrigger>

                            <AccordionContent asChild>
                              <div>
                                {Array.isArray(item.children) &&
                                  item.children.map((child) => (
                                    <Link
                                      key={child.label}
                                      href={child.href}
                                      className={cn(
                                        buttonVariants({
                                          variant: 'ghost',
                                          size: 'md',
                                        }),
                                        'w-full justify-start pl-11.25',
                                      )}
                                    >
                                      {child.label}
                                    </Link>
                                  ))}
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      ) : (
                        <Link
                          href={item.href}
                          className={cn(
                            buttonVariants({ variant: 'ghost', size: 'md' }),
                            'w-full justify-start items-center flex relative',
                            isActive && 'bg-primary_light_brand',
                          )}
                        >
                          {hasBadge && (
                            <span className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 bg-primary_light_brand rounded-full text-xs flex items-center justify-center">
                              {item.badge}
                            </span>
                          )}

                          {isPng ? (
                            <Image
                              src={item.icon}
                              alt={item.label}
                              width={16}
                              height={16}
                              className="h-4 w-4"
                            />
                          ) : (
                            Icon && <Icon />
                          )}

                          {item.label}
                        </Link>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {idx !== SIDEBAR_DATA.length - 1 && <Separator />}
            </React.Fragment>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default AppSidebar;
