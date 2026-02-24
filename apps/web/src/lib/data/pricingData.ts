import { CheckIcon } from 'lucide-react';

export const pricingData = [
  {
    title: 'Starter',
    price: 0,
    features: [
      {
        name: 'Up to 3 Events',
        icon: CheckIcon,
      },
      {
        name: '100 Attendee Limit',
        icon: CheckIcon,
      },
      {
        name: 'Basic QR Ticketing',
        icon: CheckIcon,
      },
      {
        name: 'Email Support',
        icon: CheckIcon,
      },
      {
        name: 'Public Event Pages',
        icon: CheckIcon,
      },
    ],
    buttonText: 'Start for Free',
  },
  {
    title: 'Professional',
    price: 49,
    mostPopular: true,
    features: [
      {
        name: 'Unlimited Events',
        icon: CheckIcon,
      },
      {
        name: 'Unlimited Attendees',
        icon: CheckIcon,
      },
      {
        name: 'Bulk QR Generation',
        icon: CheckIcon,
      },
      {
        name: 'Real-time Dashboards',
        icon: CheckIcon,
      },
      {
        name: 'Sub-event Management',
        icon: CheckIcon,
      },
      {
        name: 'Collaborator Roles',
        icon: CheckIcon,
      },
    ],
    buttonText: 'Go Pro',
  },
  {
    title: 'Enterprise',
    price: 199,
    features: [
      {
        name: 'Everything in Pro',
        icon: CheckIcon,
      },
      {
        name: 'Custom QR Themes',
        icon: CheckIcon,
      },
      {
        name: 'Priority 24/7 Support',
        icon: CheckIcon,
      },
      {
        name: 'API Access',
        icon: CheckIcon,
      },
      {
        name: 'Dedicated Account Manager',
        icon: CheckIcon,
      },
    ],
    buttonText: 'Contact Us',
  },
];
