// Default values come from the Stitch design system. Admin can override all of them.
export const COLORS: { key: string; label: string; value: string; help: string }[] = [
  { key: "forest-green", label: "Forest green", value: "#0A2A1F", help: "Signature colour" },
  { key: "cream", label: "Warm ivory", value: "#FAF4E8", help: "Signature colour" },
  { key: "gold", label: "Antique gold", value: "#D9A548", help: "Signature colour" },
  { key: "amber", label: "Amber brown", value: "#A64B22", help: "Signature colour" },
  { key: "soft-botanical-green", label: "Soft botanical green", value: "#849477", help: "Bullets and thin lines on dark bands" },
  { key: "hero-glow", label: "Glow on the first screen", value: "#1F6A4C", help: "Light behind the bottle on the home page" },
  { key: "light-primary", label: "Primary", value: "#0E3A2A", help: "Main buttons, dark bands, footer" },
  { key: "light-on-primary", label: "Text on primary", value: "#FAF4E8", help: "Text on dark bands and buttons" },
  { key: "light-secondary", label: "Secondary", value: "#D9A548", help: "Gold icons, labels, accent buttons" },
  { key: "light-on-secondary", label: "Text on secondary", value: "#10291F", help: "Text on accent buttons" },
  { key: "light-tertiary", label: "Tertiary", value: "#A64B22", help: "Small headings, hover colour" },
  { key: "light-on-tertiary", label: "Text on tertiary", value: "#FAF4E8", help: "Text on hovered buttons" },
  { key: "light-surface", label: "Page background", value: "#FAF4E8", help: "Main page colour" },
  { key: "light-on-surface", label: "Main text", value: "#10291F", help: "Headings and text" },
  { key: "light-on-surface-variant", label: "Softer text", value: "#4B4639", help: "Paragraphs" },
  { key: "light-surface-container-lowest", label: "Lightest panel", value: "#FFFBFF", help: "Admin inputs" },
  { key: "light-surface-container-low", label: "Cards", value: "#FFFBF3", help: "Card background" },
  { key: "light-surface-container", label: "Deeper panel", value: "#F3E9D3", help: "Image backing, closing bands" },
  { key: "light-surface-container-high", label: "Deepest panel", value: "#E3D7BF", help: "Strong panel" },
  { key: "light-outline", label: "Outline", value: "#7D7768", help: "Input hints, dark-band lines" },
  { key: "light-outline-variant", label: "Soft outline", value: "#E3D7BF", help: "Card borders, dividers" },
  { key: "light-error", label: "Error", value: "#BA1A1A", help: "Error messages" },
  { key: "light-on-error", label: "Text on error", value: "#FFFFFF", help: "Text on error colour" },
];
export const DEFAULT_FONTS = { heading: "Cormorant", body: "Lato", mono: "Lato" };
export const DEFAULT_SCALE = 100;
export const HEX = /^#[0-9a-fA-F]{6}$/;
export const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(" ");
