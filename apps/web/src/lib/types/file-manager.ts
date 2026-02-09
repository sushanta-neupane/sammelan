import { z } from 'zod';

export type FileManagerType =
  | {
      type: 'folder';
      id: number;
      name: string;
      parent: number | null;
      size: {
        folders: number;
        files: number;
        total: number;
      };
      owner: string | null;
    }
  | {
      type: 'file';
      id: number;
      file: string;
      name: string;
      owner: string | null;
      file_size: string;
      resolution: {
        width: number;
        height: number;
      };
    };

export type FileManagerFilter = {
  search: string;
  owner: string;
  sort: string;
  parent: string[];
  page: number;
  limit: number;
};

export type SelectedFileManagerItems = {
  folders: Extract<FileManagerType, { type: 'folder' }>[];
  files: Extract<FileManagerType, { type: 'file' }>[];
};

export const fileManagerForm = z.object({
  name: z.string({ message: 'Name is required.' }).min(2, {
    message: 'Name must be at least 2 characters.',
  }),
});
