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

// Ready-made colour themes for the Theme page. Picking one fills every colour box (and the fonts, if the admin ticks that box); everything can still be changed after.
export const THEMES: { name: string; about: string; fonts: { heading: string; body: string; mono: string }; colors: Record<string, string> }[] = [
  { name: "Theme 1: Royal Emerald", about: "Deep emerald with warm gold", fonts: { heading: "Cormorant", body: "Lato", mono: "Lato" }, colors: {"forest-green": "#03241A", "cream": "#FBF6EA", "gold": "#E2B65A", "amber": "#9A5B16", "soft-botanical-green": "#6FA088", "hero-glow": "#1A7A55", "light-primary": "#0A4A34", "light-on-primary": "#FBF6EA", "light-secondary": "#E2B65A", "light-on-secondary": "#0B2219", "light-tertiary": "#8A5412", "light-on-tertiary": "#FFFFFF", "light-surface": "#FBF6EA", "light-on-surface": "#0B2219", "light-on-surface-variant": "#3E4A42", "light-surface-container-lowest": "#FFFFFF", "light-surface-container-low": "#FFFCF4", "light-surface-container": "#F0E6CF", "light-surface-container-high": "#E2D4B4", "light-outline": "#6E7A70", "light-outline-variant": "#E4D8BC", "light-error": "#B3261E", "light-on-error": "#FFFFFF"} },
  { name: "Theme 2: Velvet Plum", about: "Rich plum with saffron gold", fonts: { heading: "Playfair Display", body: "Lato", mono: "Lato" }, colors: {"forest-green": "#1C0A1C", "cream": "#FBF3F0", "gold": "#E8BA62", "amber": "#9A3A5E", "soft-botanical-green": "#A07A98", "hero-glow": "#8E3E7E", "light-primary": "#3F1640", "light-on-primary": "#FBF3F0", "light-secondary": "#E8BA62", "light-on-secondary": "#2A0E29", "light-tertiary": "#8A2D57", "light-on-tertiary": "#FFFFFF", "light-surface": "#FBF3F0", "light-on-surface": "#2A1028", "light-on-surface-variant": "#54404F", "light-surface-container-lowest": "#FFFFFF", "light-surface-container-low": "#FFF9F7", "light-surface-container": "#F2E2E4", "light-surface-container-high": "#E4CDD3", "light-outline": "#857182", "light-outline-variant": "#EAD8DC", "light-error": "#B3261E", "light-on-error": "#FFFFFF"} },
  { name: "Theme 3: Midnight Champagne", about: "Midnight navy with champagne", fonts: { heading: "Cinzel", body: "Montserrat", mono: "Montserrat" }, colors: {"forest-green": "#060D1C", "cream": "#F8F4EC", "gold": "#E6CC9C", "amber": "#7C5B2C", "soft-botanical-green": "#7F92B0", "hero-glow": "#34558C", "light-primary": "#12223F", "light-on-primary": "#F8F4EC", "light-secondary": "#E6CC9C", "light-on-secondary": "#111C33", "light-tertiary": "#7A5726", "light-on-tertiary": "#FFFFFF", "light-surface": "#F8F4EC", "light-on-surface": "#101A2E", "light-on-surface-variant": "#434A58", "light-surface-container-lowest": "#FFFFFF", "light-surface-container-low": "#FFFCF6", "light-surface-container": "#ECE4D4", "light-surface-container-high": "#DDD2BC", "light-outline": "#717886", "light-outline-variant": "#E2DACA", "light-error": "#B3261E", "light-on-error": "#FFFFFF"} },
  { name: "Theme 4: Terracotta Sandalwood", about: "Earthy terracotta with honey gold", fonts: { heading: "Lora", body: "Nunito Sans", mono: "Nunito Sans" }, colors: {"forest-green": "#2A1109", "cream": "#FBF1E5", "gold": "#EBB866", "amber": "#A63F1E", "soft-botanical-green": "#C49378", "hero-glow": "#B0552F", "light-primary": "#6E2814", "light-on-primary": "#FBF1E5", "light-secondary": "#EBB866", "light-on-secondary": "#2A1109", "light-tertiary": "#9C3A1A", "light-on-tertiary": "#FFFFFF", "light-surface": "#FBF1E5", "light-on-surface": "#2C1810", "light-on-surface-variant": "#5A4334", "light-surface-container-lowest": "#FFFFFF", "light-surface-container-low": "#FFF9F1", "light-surface-container": "#F3E0CB", "light-surface-container-high": "#E6CCB0", "light-outline": "#85705F", "light-outline-variant": "#EBD9C4", "light-error": "#B3261E", "light-on-error": "#FFFFFF"} },
  { name: "Theme 5: Onyx Gold", about: "Black onyx with classic gold", fonts: { heading: "DM Serif Display", body: "Inter", mono: "Inter" }, colors: {"forest-green": "#050505", "cream": "#FAF7F0", "gold": "#D4AF37", "amber": "#8A6A1F", "soft-botanical-green": "#7C7058", "hero-glow": "#4A3B1C", "light-primary": "#151311", "light-on-primary": "#FAF7F0", "light-secondary": "#D4AF37", "light-on-secondary": "#151311", "light-tertiary": "#7D5F16", "light-on-tertiary": "#FFFFFF", "light-surface": "#FAF7F0", "light-on-surface": "#151311", "light-on-surface-variant": "#47443E", "light-surface-container-lowest": "#FFFFFF", "light-surface-container-low": "#FFFDF8", "light-surface-container": "#EEE8DA", "light-surface-container-high": "#DED6C4", "light-outline": "#78736A", "light-outline-variant": "#E4DDCC", "light-error": "#B3261E", "light-on-error": "#FFFFFF"} },
];
