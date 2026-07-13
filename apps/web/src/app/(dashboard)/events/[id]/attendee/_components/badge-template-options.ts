export const BADGE_TEMPLATE_OPTIONS = [
  {
    id: "classic",
    name: "Classic Pass",
    description:
      "Balanced badge with a large ticket QR and sub-event access strip.",
  },
  {
    id: "lanyard",
    name: "Lanyard Card",
    description: "Vertical staff-style card that feels like an event ID badge.",
  },
  {
    id: "compact",
    name: "Compact Grid",
    description:
      "Space-efficient card for bulk print runs and desk distribution.",
  },
] as const;

export type BadgeTemplateId = (typeof BADGE_TEMPLATE_OPTIONS)[number]["id"];

export const isBadgeTemplateId = (value: string): value is BadgeTemplateId =>
  BADGE_TEMPLATE_OPTIONS.some((template) => template.id === value);
