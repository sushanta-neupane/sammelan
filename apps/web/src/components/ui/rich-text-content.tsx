import { cn } from "@/lib/utils";

type RichTextContentProps = {
  content?: string | null;
  className?: string;
};

export function RichTextContent({ content, className }: RichTextContentProps) {
  if (!content?.trim()) {
    return null;
  }

  return (
    <div
      className={cn("rich-text-content", className)}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}
