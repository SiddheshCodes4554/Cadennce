import type { LyricAlignment, LyricFontFamily } from "@/types";

export function getFontFamilyClass(family: LyricFontFamily): string {
  switch (family) {
    case "editorial":
      return "font-editorial";
    case "mono":
      return "font-mono";
    default:
      return "font-display";
  }
}

export function getAlignmentClasses(alignment: LyricAlignment): {
  container: string;
  flexJustify: string;
} {
  switch (alignment) {
    case "left":
      return { container: "items-start text-left", flexJustify: "justify-start" };
    case "right":
      return { container: "items-end text-right", flexJustify: "justify-end" };
    default:
      return { container: "items-center text-center", flexJustify: "justify-center" };
  }
}
