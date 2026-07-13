import type { CollaboratorType } from "./collaborator.types";

export type SubEventTypeValue =
  | "food"
  | "parking"
  | "session"
  | "addon"
  | "other";

export type SubEventScanMode = "single_use" | "multi_use";

export type RegistrationSubEventStatus =
  | "selected"
  | "confirmed"
  | "cancelled"
  | "used";

export type SubEventPassStatus = "active" | "used" | "cancelled" | "expired";
export type PaymentMethod = "esewa" | "pay_at_event";
export type PaymentStatus =
  | "initiated"
  | "pending"
  | "completed"
  | "failed"
  | "cancelled";

export type SubEventType = {
  id?: string;
  eventId?: string;
  title: string;
  description?: string | null;
  type: SubEventTypeValue;
  scanMode: SubEventScanMode;
  price: number;
  capacity?: number | null;
  maxPerRegistration: number;
  startsAt?: string | null;
  endsAt?: string | null;
  isRequired: boolean;
  isActive: boolean;
  assignedCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type SubEventPass = {
  id: string;
  registrationSubEventId: string;
  registrationId: string;
  eventId: string;
  subEventId: string;
  code: string;
  qrToken: string;
  status: SubEventPassStatus;
  scanCount: number;
  usedAt?: string | null;
  lastScannedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RegistrationSubEvent = {
  id: string;
  registrationId: string;
  subEventId: string;
  quantity: number;
  status: RegistrationSubEventStatus;
  assignedAt: string;
  createdAt: string;
  updatedAt: string;
  subEvent: SubEventType;
  pass?: SubEventPass | null;
};

export type CurrentUserRegistration = {
  id: string;
  status: string;
  qrCode?: string | null;
  registeredAt: string;
  ticket?: {
    id?: string | null;
    ticketCode?: string | null;
    ticketType?: string | null;
    status?: string | null;
    checkInStatus?: string | null;
    checkedInAt?: string | null;
    qrToken?: string | null;
  } | null;
  payment?: {
    id: string;
    method: PaymentMethod;
    status: PaymentStatus;
    amount: number;
    transactionUuid: string;
    transactionCode?: string | null;
    paidAt?: string | null;
  } | null;
  subEvents: RegistrationSubEvent[];
};

export type EventType = {
  id: string;
  organizerId: number;
  organizer?: {
    id: number;
    name: string | null;
    email: string;
    avatarUrl?: string | null;
  } | null;
  title: string;
  slug: string;
  description: string;
  location?: string | null;
  startAt: string;
  endAt: string;
  registrationStartsAt?: string | null;
  registrationEndsAt?: string | null;
  maxAttendees?: number | null;
  isPaid: boolean;
  price: number;
  thumbnail?: string | null;
  coverImage?: string | null;
  meta: {
    tags?: string[];
    seoTitle?: string;
    seoDescription?: string;
    eventType?: "online" | "offline";
    platform?: string;
    meetingUrl?: string;
    meetingPasscode?: string;
    meetingNotes?: string;
    latitude?: number;
    longitude?: number;
    locationLabel?: string;
  };
  createdAt: string;
  updatedAt: string;
  status?: string; // Assuming status is part of the event
  questions?: Questions[];
  subEvents?: SubEventType[];
  attendees: {
    total: number;
    firstThree: { name: string; avatarUrl: string }[];
  };
  interestedCount?: number;
  collaborator?: CollaboratorType;
  currentUserRegistration?: CurrentUserRegistration | null;
};

export type WishlistType = {
  id: string;
  eventId: string;
  userId: number;
  event: EventType;
};

export type EventRegistrationType = {
  id: string;
  eventId: string;
  userId: number;
  status: string;
  registeredAt: string;
  qrCode?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Questions = {
  question: string;
  type: string; // e.g., 'text', 'multiple-choice', etc.
  options?: string[]; // Only for multiple-choice questions
  id: string;
  eventId: string;
  description: string;
  isRequired: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateEventRequest = Omit<
  EventType,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "status"
  | "questions"
  | "attendees"
  | "currentUserRegistration"
> & {
  questions?: CreateQuestionRequest[];
  subEvents?: SubEventType[];
};

export type UpdateEventRequest = Partial<CreateEventRequest>;

export type UpdateEventStatusRequest = {
  status: string;
};

export type EventPaymentType = {
  id: string;
  eventId: string;
  registrationId?: string | null;
  userId: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  platformCommissionRate?: number;
  platformCommission?: number;
  netAmount?: number;
  currency: string;
  transactionUuid: string;
  transactionCode?: string | null;
  providerReference?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
  userName?: string | null;
  userEmail?: string;
  registrationStatus?: string;
  meta?: {
    eventAmount?: number;
    subEventAmount?: number;
    selectedSubEventIds?: string[];
  } | null;
};

export type CreateQuestionRequest = {
  question: string;
  description?: string;
  type: "text" | "textarea" | "radio" | "checkbox" | "select";
  options?: string[];
  isRequired?: boolean;
  sortOrder?: number;
};

export type AttendeeType = {
  id: string;
  userId: 1;
  userName: string;
  userEmail: string;
  status: string;
  registeredAt: string;
  avatarUrl: string;
  subEventCount: number;
  subEventScanCount?: number;
  subEventLastScannedAt?: string | null;
  ticket: {
    id: string;
    ticketCode: string;
    ticketType: string;
    status: string;
    checkInStatus: string;
    checkedInAt: string;
  };
};

export type BadgeExportPassType = {
  id: string;
  title: string;
  type: string;
  scanMode: "single_use" | "multi_use";
  code: string;
  status: string;
  qrToken: string;
  qrSvg: string;
};

export type BadgeExportAttendeeType = {
  registrationId: string;
  registrationStatus: string;
  registeredAt: string;
  attendeeName: string;
  attendeeEmail: string;
  avatarUrl?: string | null;
  ticket: {
    id: string;
    ticketCode: string;
    ticketType: string;
    status: string;
    checkInStatus: string;
    qrToken: string;
    qrSvg: string;
  };
  subEventPasses: BadgeExportPassType[];
};

export type EventBadgeExportType = {
  event: Pick<
    EventType,
    | "id"
    | "title"
    | "startAt"
    | "endAt"
    | "location"
    | "coverImage"
    | "thumbnail"
    | "meta"
  >;
  attendees: BadgeExportAttendeeType[];
};

export type AssignRegistrationSubEventsRequest = {
  items: Array<{
    subEventId: string;
    quantity: number;
    status?: RegistrationSubEventStatus;
  }>;
};

export type ScanSubEventPassResponse = {
  status: "success" | "duplicate" | "invalid" | "used" | "expired";
  pass: SubEventPass;
  subEvent: SubEventType;
  registration: {
    id: string;
    userId: number;
    status: string;
    userName?: string | null;
    userEmail: string;
  };
};

export type UpdateQuestionRequest = Partial<CreateQuestionRequest>;
