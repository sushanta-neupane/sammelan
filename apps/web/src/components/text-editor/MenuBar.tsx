import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  Heading3,
  ImageDown,
  Italic,
  List,
  ListOrdered,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import {
  sanitizeAndCompressImages,
  uploadFiles,
  validateFiles,
} from '@/lib/file-upload';

export default function MenuBar({ editor }: { editor: Editor | null }) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  if (!editor) {
    return null;
  }

  const getCurrentHeading = () => {
    if (editor.isActive('heading', { level: 1 })) return 'h1';
    if (editor.isActive('heading', { level: 2 })) return 'h2';
    if (editor.isActive('heading', { level: 3 })) return 'h3';
    return 'paragraph';
  };

  const handleHeadingChange = (value: string) => {
    switch (value) {
      case 'h1':
        editor.chain().focus().toggleHeading({ level: 1 }).run();
        break;
      case 'h2':
        editor.chain().focus().toggleHeading({ level: 2 }).run();
        break;
      case 'h3':
        editor.chain().focus().toggleHeading({ level: 3 }).run();
        break;
      case 'paragraph':
        editor.chain().focus().setParagraph().run();
        break;
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!file) return;

    setIsUploadingImage(true);
    let toastId: string | number | undefined;

    try {
      const valid = validateFiles([file]);
      if (!valid) {
        toast.error('Invalid file type.', {
          description: 'Please upload a JPG, JPEG, or PNG file.',
        });
        setIsUploadingImage(false);
        return;
      }

      const sanitizedImages = await sanitizeAndCompressImages(
        [file],
        (progress) => {
          toastId = toast.loading('Compressing image', {
            description: `${progress}%`,
            id: toastId,
          });
        },
      );

      toast.loading('Uploading image', {
        description: 'Please wait...',
        id: toastId,
      });

      const formData = new FormData();
      formData.append('files', sanitizedImages[0]);
      const uploadResult = await uploadFiles(formData);

      if (!uploadResult.status) {
        toast.error('Failed to upload image', {
          description: uploadResult.message,
          id: toastId,
        });
        setIsUploadingImage(false);
        return;
      }

      if (uploadResult.data[0]?.file) {
        editor
          .chain()
          .focus()
          .setImage({
            src: uploadResult.data[0].file,
            alt: 'Uploaded Image',
          })
          .run();

        toast.success('Image uploaded successfully', {
          id: toastId,
          description: 'Your image has been uploaded and inserted.',
        });
      }
    } catch (error) {
      console.error('Image upload error:', error);
      toast.error('An error occurred while uploading the image', {
        id: toastId,
        description: 'Please try again later.',
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const formatOptions = [
    {
      icon: <Bold className="size-4" />,
      onClick: () => editor.chain().focus().toggleBold().run(),
      pressed: editor.isActive('bold'),
    },
    {
      icon: <Italic className="size-4" />,
      onClick: () => editor.chain().focus().toggleItalic().run(),
      pressed: editor.isActive('italic'),
    },
    {
      icon: <AlignLeft className="size-4" />,
      onClick: () => editor.chain().focus().setTextAlign('left').run(),
      pressed: editor.isActive({ textAlign: 'left' }),
    },
    {
      icon: <AlignCenter className="size-4" />,
      onClick: () => editor.chain().focus().setTextAlign('center').run(),
      pressed: editor.isActive({ textAlign: 'center' }),
    },
    {
      icon: <AlignRight className="size-4" />,
      onClick: () => editor.chain().focus().setTextAlign('right').run(),
      pressed: editor.isActive({ textAlign: 'right' }),
    },
    {
      icon: <List className="size-4" />,
      onClick: () => editor.chain().focus().toggleBulletList().run(),
      pressed: editor.isActive('bulletList'),
    },
    {
      icon: <ListOrdered className="size-4" />,
      onClick: () => editor.chain().focus().toggleOrderedList().run(),
      pressed: editor.isActive('orderedList'),
    },
    {
      icon: <ImageDown className="size-4" />,
      onClick: () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/jpeg,image/png,image/jpg';
        input.onchange = (event) => {
          const file = (event.target as HTMLInputElement).files?.[0];
          if (file) {
            handleImageUpload(file);
          }
        };
        input.click();
      },
      pressed: editor.isActive('image'),
      disabled: isUploadingImage,
    },
  ];

  return (
    <div className="p-1 mb-1 flex items-center gap-2 z-100">
      <Select value={getCurrentHeading()} onValueChange={handleHeadingChange}>
        <SelectTrigger className="w-36 h-8 bg-[#FBFCFE]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-[#FBFCFE]">
          <SelectItem value="paragraph">
            <div className="flex items-center gap-2 text-sm">
              <span>Paragraph</span>
            </div>
          </SelectItem>
          <SelectItem value="h1">
            <div className="flex items-center gap-2 text-lg">
              <Heading1 className="size-[18px]" />
              <span>Heading 1</span>
            </div>
          </SelectItem>
          <SelectItem value="h2">
            <div className="flex items-center gap-2 text-base">
              <Heading2 className="size-[16px]" />
              <span>Heading 2</span>
            </div>
          </SelectItem>
          <SelectItem value="h3">
            <div className="flex items-center gap-2 text-sm">
              <Heading3 className="size-[14px]" />
              <span>Heading 3</span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      <div className="w-px h-6 bg-gray-300" />

      {formatOptions.map((option, index) => (
        <Toggle
          key={index}
          pressed={option.pressed}
          onPressedChange={option.onClick}
          className="gap-1"
          disabled={option.disabled}
        >
          {option.icon}
        </Toggle>
      ))}
    </div>
  );
}
