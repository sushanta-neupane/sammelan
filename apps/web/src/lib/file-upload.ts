import imageCompression from 'browser-image-compression';
import type { FileManagerType } from '@/lib/types/file-manager';
import type { ApiResponse } from './api';

export function validateFiles(files: File[]) {
  return files.every(
    (file) => file.type.startsWith('image/') || file.type === 'application/pdf',
  );
}

export async function sanitizeAndCompressImages(
  files: File[],
  onProgress: (progress: number) => void,
) {
  const regex = /^[A-Za-z0-9]+$/;

  const sanitizedFiles: File[] = [];

  files.forEach((file) => {
    const fileName = file.name.split('.').slice(0, -1).join('.');
    if (regex.test(fileName)) {
      sanitizedFiles.push(file);
    } else {
      const [originalName, ...extParts] = file.name.split('.');
      const extension = extParts.join('.') || '';

      let sanitized = originalName
        .replace(/[^A-Za-z0-9]/g, '')
        .replace(/^[0-9]+/, '');

      if (!sanitized || /^[0-9]+$/.test(sanitized)) {
        sanitized = crypto.randomUUID();
      }

      const newName = extension ? `${sanitized}.${extension}` : sanitized;

      sanitizedFiles.push(new File([file], newName, { type: file.type }));
    }
  });

  const progresses = new Array(sanitizedFiles.length).fill(0);
  const compressedFiles = await Promise.all(
    sanitizedFiles.map(async (sf, i) => {
      return await imageCompression(sf, {
        maxSizeMB: 0.6836, // around 700kb
        useWebWorker: true,
        maxIteration: files[0].size > 500000 ? 20 : 10,
        alwaysKeepResolution: true,
        onProgress: (progress) => {
          progresses[i] = progress;
          const overallProgress =
            progresses.reduce((a, b) => a + b, 0) / sanitizedFiles.length;
          onProgress(Math.ceil(overallProgress));
        },
      });
    }),
  );

  return compressedFiles;
}

export const uploadFiles = async (data: FormData) => {
  const responsePromise = await fetch('/api/upload-image', {
    method: 'POST',
    body: data,
  });
  const response = (await responsePromise.json()) as ApiResponse<
    Omit<Extract<FileManagerType, { type: 'file' }>, 'type'>[]
  >;

  return response;
};
