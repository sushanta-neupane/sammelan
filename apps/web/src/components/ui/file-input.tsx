// biome-ignore-all lint: <paila eslint ko>
'use client';

import {
  ArrowLeft,
  Check,
  CircleX,
  CloudUpload,
  CornerDownLeft,
  LoaderCircle,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import Image from 'next/image';
import * as React from 'react';
import { toast } from 'sonner';
import { getFolderAction } from '@/action/file-manager';
import AddFolderAndFile from '@/app/(dashboard)/dashboard/file-manager/_components/AddFolderAndFile';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  sanitizeAndCompressImages,
  uploadFiles,
  validateFiles,
} from '@/lib/file-upload';
import type { FileManagerType } from '@/lib/types/file-manager';
import type { Image as ImageType } from '@/lib/types/user';
import { cn } from '@/lib/utils';
import InfinitePagination from '../InfinitePagination';
import { Button } from './button';
import { Input } from './input';
import { ScrollArea } from './scroll-area';

export interface DragDetail {
  icon: React.JSX.Element;
  message: string;
}

const FileInput = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<'div'> & {
    images: ImageType[] | ImageType | undefined;
    onImageSelect: (v: ImageType[]) => void;
    onDelete: (index?: number) => void;
    maxFiles: number;
    hidden?: boolean;
  }
>(
  (
    {
      className,
      images,
      onImageSelect,
      onDelete,
      maxFiles = 1,
      hidden = false,
      ...props
    },
    ref,
  ) => {
    const [data, setData] = React.useState<{
      items: FileManagerType[];
      count: number;
    }>({
      items: [],
      count: 0,
    });
    const [tempSearch, setTempSearch] = React.useState('');
    const [filters, setFilters] = React.useState<{
      search: string;
      parent: string[];
    }>({
      search: '',
      parent: [],
    });
    const [selectedImage, setSelectedImage] = React.useState<ImageType[]>(
      images ? (Array.isArray(images) ? images : [images]) : [],
    );
    const [loading, setLoading] = React.useState(true);
    const [pagination, setPagination] = React.useState({
      loading: false,
      page: 1,
      hasNext: false,
    });
    const [dragActive, setDragActive] = React.useState(false);
    const [dragDetail, setDragDetail] = React.useState<DragDetail>({
      icon: <Upload size={30} />,
      message: 'Drop files to upload',
    });

    const isFile = (image: ImageType): boolean => {
      return !!/\.(pdf)$/i.test(image.file_name);
    };

    React.useEffect(() => {
      setSelectedImage(
        images ? (Array.isArray(images) ? images : [images]) : [],
      );
    }, [images]);

    React.useEffect(() => {
      const getInitialFolders = async () => {
        const response = await getFolderAction({});
        if (response.status) {
          setData({
            items: response.data.results,
            count: response.data.count,
          });
          setPagination((p) => ({
            ...p,
            hasNext: !!response.data.next,
          }));
        } else {
          toast.error('Failed to get folders', {
            description: response.message,
          });
        }
        setLoading(false);
      };
      getInitialFolders();
    }, []);

    React.useEffect(() => {
      const getData = async (data: typeof filters) => {
        const response = await getFolderAction({
          search: data.search,
          parent: data.parent.length > 0 ? data.parent.at(-1) : '',
        });

        if (response.status) {
          setData({
            items: response.data.results,
            count: response.data.count,
          });
          setPagination({
            page: 1,
            loading: false,
            hasNext: !!response.data.next,
          });
        } else {
          toast.error('Failed to get new page', {
            description: response.message,
          });
        }
        setLoading(false);
      };

      getData(filters);
    }, [filters]);

    const handleLoadMoreData = async () => {
      if (pagination.loading || !pagination.hasNext) return;

      const response = await getFolderAction({
        search: filters.search,
        parent: filters.parent.length > 0 ? filters.parent.at(-1) : '',
        page: (pagination.page + 1).toString(),
      });

      if (!response.status) {
        setPagination((p) => ({
          ...p,
          loading: false,
        }));
        return;
      }

      setData((p) => ({
        items: [...p.items, ...response.data.results],
        count: p.count + response.data.results.length,
      }));

      setPagination((p) => ({
        page: p.page + 1,
        hasNext: response.data.next !== null,
        loading: false,
      }));
    };

    return (
      <React.Fragment>
        <Dialog>
          <DialogTrigger asChild className={cn(hidden && 'hidden')}>
            <div
              aria-label="Image uploader"
              className={cn(
                'dashed-border rounded-md flex flex-col items-center justify-center py-8 gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 focus:outline-hidden focus:ring-2 focus:ring-primary-green focus:ring-offset-2 relative bg-orange_white border border-outline border-dashed',
                className,
              )}
              role="button"
              ref={ref}
              {...props}
            >
              <div className="flex flex-col items-center justify-center">
                <CloudUpload stroke="#2B2B2B" />
                <span className="text-primary_brand font-semibold text-base">
                  Upload file or folder
                </span>
                <span className="text-disabled">
                  Supported files: png, jpeg, jpg and pdf
                </span>
              </div>
            </div>
          </DialogTrigger>
          <DialogContent
            className="max-w-2xl"
            onOpenAutoFocus={(e) => e.preventDefault()}
            onPointerDownOutside={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>Select upto {`${maxFiles} files`}</DialogTitle>
              <DialogDescription>
                Drag files here or use the &quot;Upload&quot; button
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  {filters.parent.length > 0 && (
                    <Button
                      variant={'ghost'}
                      size={'icon'}
                      onClick={() => {
                        setLoading(true);
                        setFilters((p) => ({
                          ...p,
                          parent: p.parent.slice(0, -1),
                        }));
                      }}
                    >
                      <ArrowLeft />
                    </Button>
                  )}
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-icon" />
                    <Input
                      className="w-fit px-[50px] border-outline bg-white placeholder:text-disabled"
                      placeholder="Search ..."
                      value={tempSearch}
                      onChange={(e) => {
                        setTempSearch(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setLoading(true);
                          setFilters((p) => ({ ...p, search: tempSearch }));
                        }
                      }}
                      disabled={loading}
                    />
                    <CornerDownLeft className="absolute right-4 top-1/2 -translate-y-1/2 text-icon size-4 opacity-50" />
                  </div>
                </div>
                <AddFolderAndFile
                  data={data}
                  setData={setData}
                  parent={
                    filters.parent.length === 0
                      ? null
                      : filters.parent[filters.parent.length - 1]
                  }
                  setDragActive={setDragActive}
                  setDragDetail={setDragDetail}
                />
              </div>
              <div>
                <FileInputGrid
                  data={data.items}
                  setData={setData}
                  loading={loading}
                  selectedImages={selectedImage.map((si) => si.id)}
                  onFolderSelect={(id) => {
                    setFilters((p) => ({
                      ...p,
                      search: '',
                      parent: [...p.parent, id.toString()],
                    }));
                    setLoading(true);
                  }}
                  onFileSelect={(id) => {
                    const selectedIndex = selectedImage.findIndex(
                      (si) => si.id === id,
                    );
                    const tempSelectedImage = [...selectedImage];

                    if (selectedIndex === -1) {
                      if (maxFiles < selectedImage.length) return;
                      const selectedFile = data.items.find(
                        (d) => d.id === id && d.type === 'file',
                      );
                      if (selectedFile && selectedFile.type === 'file') {
                        const imageType = {
                          id: selectedFile.id,
                          file: selectedFile.file,
                          file_name: selectedFile.name,
                          file_size: selectedFile.file_size,
                        };
                        if (selectedImage.length >= maxFiles) {
                          setSelectedImage([imageType]);
                          return;
                        }
                        tempSelectedImage.push(imageType);
                      }
                    } else {
                      tempSelectedImage.splice(selectedIndex, 1);
                    }
                    setSelectedImage(tempSelectedImage);
                  }}
                  maxFiles={maxFiles}
                  parents={filters.parent}
                  handleLoadMoreData={handleLoadMoreData}
                  hasNext={pagination.hasNext}
                  dragActive={dragActive}
                  setDragActive={setDragActive}
                  dragDetail={dragDetail}
                  setDragDetail={setDragDetail}
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button
                  disabled={selectedImage.length === 0}
                  onClick={() => {
                    onImageSelect(selectedImage);
                  }}
                >
                  Submit ({selectedImage.length})
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {images && (
          <div className={cn('pt-6 space-y-4', hidden && 'hidden')}>
            <p className="text-[#393939] text-base font-semibold">
              {Array.isArray(images) ? images.length : 1} files
            </p>
            {Array.isArray(images) ? (
              images.map((image, index) => (
                <FileImage
                  image={image}
                  key={index}
                  onDelete={() => {
                    onDelete(index);
                  }}
                  isFile={isFile(image)}
                />
              ))
            ) : (
              <FileImage
                image={images}
                onDelete={() => {
                  onDelete();
                }}
                isFile={isFile(images)}
              />
            )}
          </div>
        )}
      </React.Fragment>
    );
  },
);

const FileImage = ({
  image,
  onDelete,
  isFile = false,
}: {
  image: ImageType;
  onDelete: () => void;
  isFile?: boolean;
}) => (
  <div className="flex flex-col lg:flex-row items-center justify-between p-4 border border-gray-300 rounded-md max-w-[702px] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-green focus-visible:ring-offset-2 focus:outline-hidden focus:ring-2 focus:ring-primary-green focus:ring-offset-2">
    <div className="flex flex-col lg:flex-row gap-4 w-full">
      {isFile ? (
        <div className="flex items-center justify-center size-16 bg-gray-200 rounded-sm">
          <p className="text-gray-500">{image.file_name.split('.').pop()}</p>
        </div>
      ) : (
        <div className="flex items-center justify-center size-16 bg-gray-200 rounded-sm">
          <Image
            src={image.file}
            alt={image.file_name}
            height={100}
            width={100}
            className="size-16 object-contain rounded-sm"
          />
        </div>
      )}

      <div className="flex flex-col lg:flex-row items-center gap-10 w-full">
        <p className="font-medium w-40 break-all line-clamp-1 text-davys_grey">
          {image.file_name}
        </p>
        <p className="text-sm text-davys_grey">Size: {image.file_size} kb</p>
      </div>
    </div>
    <Dialog>
      <DialogTrigger asChild>
        <Button variant={'ghost'} size={'icon'}>
          <Trash2 />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Remove Image</DialogTitle>
          <DialogDescription>
            You&apos;re going to remove &quot;
            {image.file_name}
            &quot;. Are you sure?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant={'outline'}>No, Keep it.</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant={'destructive'} onClick={onDelete}>
              Yes, Remove!
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
);

FileInput.displayName = 'FileInput';

interface FileInputGridProps {
  data: FileManagerType[];
  setData: React.Dispatch<
    React.SetStateAction<{
      items: FileManagerType[];
      count: number;
    }>
  >;
  loading: boolean;
  onFolderSelect: (id: number) => void;
  onFileSelect: (id: number) => void;
  handleLoadMoreData: () => void;
  selectedImages: number[];
  maxFiles: number;
  parents: string[];
  hasNext: boolean;
  dragActive: boolean;
  setDragActive: React.Dispatch<React.SetStateAction<boolean>>;
  dragDetail: DragDetail;
  setDragDetail: React.Dispatch<React.SetStateAction<DragDetail>>;
}
const FileInputGrid = ({
  data,
  setData,
  loading,
  onFolderSelect,
  onFileSelect,
  handleLoadMoreData,
  selectedImages,
  maxFiles,
  parents,
  hasNext,
  dragActive,
  setDragActive,
  dragDetail,
  setDragDetail,
}: FileInputGridProps) => {
  const handleDrag = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.type === 'dragenter' || event.type === 'dragover') {
      setDragActive(true);
    } else if (event.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(true);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      const files = Array.from(event.dataTransfer.files);
      processFile(files);
      event.dataTransfer.clearData();
    }
  };

  const processFile = async (uploadedFiles: File[]) => {
    if (uploadedFiles.length > maxFiles) {
      toast.warning(`Max ${maxFiles} files are supported`, {
        description: `First ${maxFiles} files will be uploaded`,
      });
    }
    const files = uploadedFiles.slice(0, maxFiles);

    const valid = validateFiles(files);

    if (valid) {
      const sanitizedFiles = await sanitizeAndCompressImages(
        files,
        (progress) => {
          setDragDetail({
            icon: <LoaderCircle size={30} className="animate-spin" />,
            message: `Compressing file: ${progress}%`,
          });
        },
      );
      setDragDetail({
        icon: <LoaderCircle size={30} className="animate-spin" />,
        message: `Uploading ${sanitizedFiles.length} files`,
      });

      const formData = new FormData();
      formData.set(
        'folder',
        parents.length === 0 ? '' : parents[parents.length - 1],
      );
      sanitizedFiles.forEach((file) =>
        formData.append('files', file, file.name),
      );

      const response = await uploadFiles(formData);

      if (response.status) {
        setData((d) => ({
          count: d.count + sanitizedFiles.length,
          items: [
            ...d.items,
            ...response.data.map((f) => ({ type: 'file' as const, ...f })),
          ],
        }));
        setDragDetail({
          icon: <Check size={30} />,
          message: 'Files uploaded successfully',
        });
      } else {
        setDragDetail({
          icon: <CircleX size={30} />,
          message: response.message,
        });
      }
    } else {
      setDragDetail({
        icon: <CircleX size={30} />,
        message: 'Only images and pdf are accepted.',
      });
    }
    setTimeout(() => {
      setDragDetail({
        icon: <Upload size={30} />,
        message: 'Drop files to upload',
      });
      setDragActive(false);
    }, 2000);
  };

  return (
    <ScrollArea className="w-full h-[40vh] relative">
      <InfinitePagination
        onReachBottomAction={handleLoadMoreData}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
      >
        {dragActive && (
          <div className="absolute size-full backdrop-blur-xs bg-white/50 rounded-lg flex items-center justify-center flex-col gap-4">
            {dragDetail.icon}
            <p className="font-bold">{dragDetail.message}</p>
          </div>
        )}
        {loading ? (
          <div className="grid grid-cols-5 gap-1">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className={'h-full min-h-[114px] w-full shimmer rounded-lg'}
              />
            ))}
          </div>
        ) : data.length === 0 ? (
          <p className="text-center"> No results.</p>
        ) : (
          <div className="grid grid-cols-5 gap-1">
            {data.map((d) => (
              <div
                key={d.id}
                className={cn(
                  'cursor-pointer p-4 hover:bg-gray-500/10 rounded-md',
                  selectedImages.includes(d.id) &&
                    'bg-primary_brand/20 hover:bg-primary_brand/20',
                )}
              >
                {d.type === 'folder' ? (
                  <div
                    className="flex gap-2 flex-col"
                    onClick={() => {
                      onFolderSelect(d.id);
                    }}
                  >
                    <svg
                      width="50"
                      height="50"
                      viewBox="0 0 50 50"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="min-w-[50px] min-h-[50px]"
                    >
                      <path
                        d="M45.8337 39.5833C45.8337 40.6884 45.3947 41.7482 44.6133 42.5296C43.8319 43.311 42.7721 43.75 41.667 43.75H8.33366C7.22859 43.75 6.16878 43.311 5.38738 42.5296C4.60598 41.7482 4.16699 40.6884 4.16699 39.5833V10.4167C4.16699 9.3116 4.60598 8.25179 5.38738 7.47039C6.16878 6.68899 7.22859 6.25 8.33366 6.25H18.7503L22.917 12.5H41.667C42.7721 12.5 43.8319 12.939 44.6133 13.7204C45.3947 14.5018 45.8337 15.5616 45.8337 16.6667V39.5833Z"
                        fill="#707070"
                        stroke="#707070"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <p className="line-clamp-1 wrap-break-word">{d.name}</p>
                  </div>
                ) : (
                  <div
                    className="flex gap-2 flex-col"
                    onClick={() => {
                      onFileSelect(d.id);
                    }}
                  >
                    <Image
                      src={d.file}
                      alt={d.name}
                      width={500}
                      height={500}
                      className="w-[50px] h-[45px] object-cover"
                    />
                    <p className="line-clamp-1 wrap-break-word">{d.name}</p>
                  </div>
                )}
              </div>
            ))}
            {!loading &&
              data.length !== 0 &&
              hasNext &&
              Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className={'h-full min-h-[114px] w-full shimmer rounded-lg'}
                />
              ))}
          </div>
        )}
      </InfinitePagination>
    </ScrollArea>
  );
};

export { FileInput };
