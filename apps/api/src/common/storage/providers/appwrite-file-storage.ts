import path from "node:path";
import { Client, ID, Permission, Role, Storage } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { env } from "@/common/utils/envConfig";
import type {
	FileStorageService,
	UploadableFile,
	UploadedFileResult,
} from "../file-storage.types";

const sanitizeSegment = (value: string) =>
	value
		.toLowerCase()
		.replace(/[^a-z0-9-_]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 40);

export class AppwriteFileStorageService implements FileStorageService {
	private readonly storage: Storage;

	constructor() {
		const client = new Client()
			.setEndpoint(env.APPWRITE_ENDPOINT)
			.setProject(env.PROJECT_ID)
			.setKey(env.APPWRITE_KEY);

		this.storage = new Storage(client);
	}

	async uploadFile(input: {
		file: UploadableFile;
		folder?: string;
	}): Promise<UploadedFileResult> {
		const fileId = ID.unique();
		const extension = path.extname(input.file.filename);
		const baseName = path.basename(input.file.filename, extension);
		const safeBaseName = sanitizeSegment(baseName || "upload");
		const safeFolder = input.folder ? sanitizeSegment(input.folder) : "";
		const uploadName =
			`${safeFolder ? `${safeFolder}-` : ""}${fileId}-${safeBaseName}${extension}`.slice(
				0,
				120,
			);

		const appwriteFile = InputFile.fromBuffer(input.file.buffer, uploadName);
		const uploadedFile = await this.storage.createFile({
			bucketId: env.BUCKET_ID,
			fileId,
			file: appwriteFile,
			permissions: [Permission.read(Role.any())],
		});

		return {
			providerFileId: uploadedFile.$id,
			url: this.buildFileViewUrl(uploadedFile.$id),
		};
	}

	private buildFileViewUrl(fileId: string) {
		const endpoint = env.APPWRITE_ENDPOINT.replace(/\/+$/, "");
		return `${endpoint}/storage/buckets/${env.BUCKET_ID}/files/${fileId}/view?project=${env.PROJECT_ID}`;
	}
}
