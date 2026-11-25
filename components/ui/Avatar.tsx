import { initials } from "@/lib/format";
import { cn } from "./cn";

const palette = [
  "bg-[#E4E8FB] text-[#1F2A7A]", "bg-[#F1E6FD] text-[#6A1FB5]", "bg-[#FDE4E8] text-[#C8102E]",
  "bg-[#DFF4EA] text-[#0F7A4A]", "bg-[#FFF0D6] text-[#B26A00]",
];

export function Avatar({ name, size = 40, solid, className }: { name: string; size?: number; solid?: boolean; className?: string }) {
  const tone = palette[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % palette.length];
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.34 }}
      className={cn("grid shrink-0 place-items-center rounded-full font-bold", solid ? "bg-primary text-white" : tone, className)}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
