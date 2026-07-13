// utils/sendEmail.ts
import nodemailer from "nodemailer";
import { env } from "./envConfig";

const transporter = nodemailer.createTransport({
	host: env.EMAIL_HOST,
	port: env.EMAIL_PORT,
	secure: true,
	auth: {
		user: env.EMAIL_USER,
		pass: env.EMAIL_PASS,
	},
});

export const sendEmail = async ({
	to,
	subject,
	html,
	attachments,
}: {
	to: string;
	subject: string;
	html: string;
	attachments?: {
		filename: string;
		content: Buffer | string;
		cid?: string;
	}[];
}) => {
	await transporter.sendMail({
		from: `"Event System" <${env.EMAIL_FROM}>`,
		to,
		subject,
		html,
		attachments,
	});
};
