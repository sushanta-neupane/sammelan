export type UploadableFile = {
	buffer: Buffer;
	filename: string;
	mimeType?: string;
};

export type UploadedFileResult = {
	url: string;
	providerFileId: string;
};

export interface FileStorageService {
	uploadFile(input: {
		file: UploadableFile;
		folder?: string;
	}): Promise<UploadedFileResult>;
}
