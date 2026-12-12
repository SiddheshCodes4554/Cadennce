export function editorialLayout(text: string, ordinal: number, finalWord = false) {
  const length = Array.from(text.trim()).length;
  if (/\s/.test(text.trim()) || length > 10) return "layered";
  if (length < 3) return "isolated";
  if (/^(the|and|of|to|a|you)$/i.test(text)) return "connector";
  if (finalWord || length <= 5 && ordinal % 2 === 0) return "monument";
  if (ordinal % 3 === 0) return "assembly";
  return length <= 5 ? "split" : "horizontal";
}
