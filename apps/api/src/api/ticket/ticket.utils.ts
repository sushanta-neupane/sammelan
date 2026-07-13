import * as jwt from "jsonwebtoken";
import QRCode from "qrcode";
import { env } from "@/common/utils/envConfig";
import { sendEmail } from "@/common/utils/nodemailer";

const JWT_SECRET = env.JWT_SECRET;

type MainTicketTokenPayload = {
	type?: "event_ticket";
	registrationId: string;
	eventId: string;
	userId: number;
};

type SubEventPassTokenPayload = {
	type: "sub_event_pass";
	passId: string;
	registrationId: string;
	eventId: string;
	subEventId: string;
};

export type QrTokenPayload = MainTicketTokenPayload | SubEventPassTokenPayload;

export const generateTicketCode = (prefix = "EMS"): string => {
	const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
	let result = `${prefix}-`;
	for (let i = 0; i < 6; i++) {
		result += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return result;
};

export const generateQrToken = (data: QrTokenPayload): string => {
	return jwt.sign(data, JWT_SECRET, {
		expiresIn: "30d",
	});
};

export const verifyQrToken = (token: string) =>
	jwt.verify(token, JWT_SECRET) as QrTokenPayload;

export const generateQrImage = async (qrToken: string): Promise<Buffer> => {
	return await QRCode.toBuffer(qrToken, {
		type: "png",
		width: 300,
		margin: 2,
	});
};

export const generateQrSvg = async (qrToken: string): Promise<string> => {
	return await QRCode.toString(qrToken, {
		type: "svg",
		width: 300,
		margin: 1,
	});
};

export const sendTicketEmail = async (
	to: string,
	eventTitle: string,
	qrImageBuffer: Buffer,
) => {
	await sendEmail({
		to,
		subject: `Your Ticket for ${eventTitle}`,
		html: `
      <h2>🎉 Registration Successful</h2>
      <p>Your QR ticket is below:</p>
      <img src="cid:qrcode@ticket" alt="QR Code" style="max-width:300px;" />
      <p>Show this at entry.</p>
    `,
		attachments: [
			{
				filename: "ticket-qr.png",
				content: qrImageBuffer,
				cid: "qrcode@ticket",
			},
		],
	});
};

const escapeHtml = (value: string) =>
	value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");

export const sendMeetingLinkEmail = async (params: {
	to: string;
	eventTitle: string;
	startAt: Date;
	endAt?: Date | null;
	meetingUrl: string;
	platform?: string | null;
	meetingPasscode?: string | null;
	meetingNotes?: string | null;
}) => {
	const {
		to,
		eventTitle,
		startAt,
		endAt,
		meetingUrl,
		platform,
		meetingPasscode,
		meetingNotes,
	} = params;

	const formatter = new Intl.DateTimeFormat("en-GB", {
		dateStyle: "full",
		timeStyle: "short",
		timeZone: "Asia/Kathmandu",
	});

	const startLabel = formatter.format(startAt);
	const endLabel = endAt ? formatter.format(endAt) : null;
	const safeTitle = escapeHtml(eventTitle);
	const safeUrl = escapeHtml(meetingUrl);
	const safePlatform = platform ? escapeHtml(platform) : null;
	const safePasscode = meetingPasscode ? escapeHtml(meetingPasscode) : null;
	const safeNotes = meetingNotes ? escapeHtml(meetingNotes) : null;

	await sendEmail({
		to,
		subject: `Joining details for ${eventTitle}`,
		html: `
      <h2>🎉 You're in for ${safeTitle}</h2>
      <p>Here are your joining details. Keep this email handy.</p>
      <p><strong>Starts:</strong> ${escapeHtml(startLabel)}${
				endLabel ? `<br/><strong>Ends:</strong> ${escapeHtml(endLabel)}` : ""
			}</p>
      ${safePlatform ? `<p><strong>Platform:</strong> ${safePlatform}</p>` : ""}
      <p><strong>Join link:</strong><br/>
        <a href="${safeUrl}" style="color:#1d4ed8;">${safeUrl}</a>
      </p>
      ${
				safePasscode
					? `<p><strong>Passcode:</strong> <code>${safePasscode}</code></p>`
					: ""
			}
      ${
				safeNotes
					? `<p><strong>Notes from the organizer:</strong><br/>${safeNotes.replace(/\n/g, "<br/>")}</p>`
					: ""
			}
      <p style="color:#475569;font-size:12px;margin-top:24px;">
        Please don't share this link publicly. It is reserved for registered attendees.
      </p>
    `,
	});
};
