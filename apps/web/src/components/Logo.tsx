import Image from "next/image";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: { glyph: "w-7 h-7", text: "text-lg" },
  md: { glyph: "w-9 h-9", text: "text-[22px]" },
  lg: { glyph: "w-12 h-12", text: "text-2xl" },
};

export function Logo({ size = "md", className = "" }: LogoProps) {
  const s = sizes[size];
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`}>
      <Image
        height={100}
        width={100}
        src="/logo.png"
        alt="Logo"
        className={`object-contain ${s.glyph}`}
      />
      <span
        className={`font-display font-bold text-primary tracking-tight ${s.text}`}
      >
        sammelan.
      </span>
    </span>
  );
}
