This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

Project Description:

Title : Event Management System

Description : A platform that allows user to surf for interested events and login to attend those event. Also a user after being authenticated can be able to create events as being assigned as creato role. The platform will have its dedicated portals, dashboards with proper insightful analytics with graphs and stats.

Views :

1. Guest view with no need of authentication. Contents are: navbar, landing page, event list, knowhow of platform section, testimonials, footer sequentially.

2. Authenticated user : Event lists (single event description page too) , my-event-section, create-event-section
   Inside create-event-section:
   I. event details (name, description, location, ticket price, etc…….)
   i. adding collaborator (thinking of keeping this feature for pro version) with custome roles assigned by event creator..
   ii. Allow event creator to create sub events like (fooding tokens, etc….) which has its own logic similar to main event.
   iv. event registration portal ( as a attendee). A user can sign up for the event or add it to the wishlist, and user gets emailed with his respective/unique QR.
   v. Dashboard section (with proper stats, graphs, analytics). It should have a portion differentiating the QR scanned users, and not scanned users. (logically, telling us if the respective user actually attended the event or not). Also the details about gate no/ scan-volunteer should be shown on the dashboard.

3. Event discussion portal/ room : Organizer/creator, host, performer, volunteer in order to maintain the real-time collaboration throughout the event.

4. Admin portal : can access every events, sub events, perform all crud operation (including timely ban on creator, attendee, volunteer etc…) on the events.

5. Bulk Qr generation/ scan portal : If the event organizer wants the physical qr, with id card, they can select the theme and generate the bulk QR and download it or they can send the QR through attendees on email.

Feature:
records for the event and subevents
generate QR in bulk amount (might be 1Lakh+)
pre register events during main gate entry
admin portal (edit, delete and create events)
creator portal (create events by event creator)
dashboard for the creator showing their post event statistics
user portal (event selection, form fill up, payment, download QR (download available for all the time)
