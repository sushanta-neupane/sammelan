import type { FileStorageService } from "./file-storage.types";
import { AppwriteFileStorageService } from "./providers/appwrite-file-storage";

const createFileStorageService = (): FileStorageService => {
	// Change this file when switching storage providers later.
	return new AppwriteFileStorageService();
};

export const fileStorageService = createFileStorageService();
