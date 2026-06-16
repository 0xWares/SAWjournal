export interface ThemeDef {
  id: string;
  label: string;
  description: string;
  category: "system" | "dark" | "light";
  group: string;
  color: string;
}

export const THEMES: ThemeDef[] = [
  { id: "system", label: "System / Auto", description: "Follows your operating system", category: "system", group: "System", color: "#6b7280" },
  { id: "dark", label: "Dark", description: "Default dark theme", category: "dark", group: "Core", color: "#0a0a0b" },
  { id: "light", label: "Light", description: "Clean light theme", category: "light", group: "Core", color: "#ffffff" },
  { id: "high-contrast", label: "High Contrast", description: "Maximum readability", category: "dark", group: "Accessibility", color: "#000000" },
  { id: "dim", label: "Dim", description: "Softer than dark, darker than light", category: "dark", group: "Comfort", color: "#1a1a2e" },
  { id: "amoled", label: "AMOLED / Pure Black", description: "True blacks for OLED displays", category: "dark", group: "Display", color: "#000000" },
  { id: "sepia", label: "Sepia", description: "Warm brown tones", category: "light", group: "Reading", color: "#f4ecd8" },
  { id: "solarized-light", label: "Solarized Light", description: "Reduced eye strain light", category: "light", group: "Developer", color: "#fdf6e3" },
  { id: "solarized-dark", label: "Solarized Dark", description: "Reduced eye strain dark", category: "dark", group: "Developer", color: "#002b36" },
  { id: "blue", label: "Blue", description: "Blue accent theme", category: "dark", group: "Colored", color: "#1e3a5f" },
  { id: "green", label: "Green", description: "Green accent theme", category: "dark", group: "Colored", color: "#0f3d1e" },
  { id: "purple", label: "Purple", description: "Purple accent theme", category: "dark", group: "Colored", color: "#2d1b4e" },
  { id: "red", label: "Red", description: "Red accent theme", category: "dark", group: "Colored", color: "#4a1a1a" },
  { id: "material-you", label: "Material You", description: "Dynamic color palette", category: "dark", group: "Modern", color: "#1c1b1f" },
  { id: "classic", label: "Classic", description: "Traditional interface", category: "dark", group: "Traditional", color: "#1a1d23" },
  { id: "minimal", label: "Minimalist", description: "Clean, reduced UI", category: "light", group: "Minimal", color: "#f8f9fa" },
  { id: "cyberpunk", label: "Cyberpunk / Neon", description: "Bright neon on dark", category: "dark", group: "Aesthetic", color: "#0d0221" },
  { id: "retro", label: "Retro / Vintage", description: "Old-school aesthetics", category: "dark", group: "Aesthetic", color: "#1a1a0e" },
  { id: "terminal", label: "Terminal / Hacker", description: "Green text on black", category: "dark", group: "Aesthetic", color: "#0d0d0d" },
  { id: "glassmorphism", label: "Glassmorphism", description: "Frosted-glass effect", category: "dark", group: "Modern", color: "#1a1a2e" },
  { id: "forest", label: "Forest", description: "Earthy green tones", category: "dark", group: "Nature", color: "#0d1f12" },
  { id: "ocean", label: "Ocean", description: "Deep blue waters", category: "dark", group: "Nature", color: "#0a1628" },
  { id: "sunset", label: "Sunset", description: "Warm evening tones", category: "dark", group: "Nature", color: "#1f1412" },
  { id: "winter", label: "Winter", description: "Cool icy blues", category: "dark", group: "Seasonal", color: "#0f1729" },
  { id: "halloween", label: "Halloween", description: "Orange and black", category: "dark", group: "Seasonal", color: "#1a0f0a" },
  { id: "christmas", label: "Christmas", description: "Red and green", category: "dark", group: "Seasonal", color: "#1a0f0f" },
];

export const THEME_GROUPS = [
  { name: "System", ids: ["system"] },
  { name: "Core", ids: ["dark", "light"] },
  { name: "Accessibility", ids: ["high-contrast"] },
  { name: "Comfort", ids: ["dim"] },
  { name: "Reading", ids: ["sepia"] },
  { name: "Display", ids: ["amoled"] },
  { name: "Developer", ids: ["solarized-light", "solarized-dark"] },
  { name: "Colored", ids: ["blue", "green", "purple", "red"] },
  { name: "Modern", ids: ["material-you", "glassmorphism"] },
  { name: "Minimal", ids: ["minimal"] },
  { name: "Traditional", ids: ["classic"] },
  { name: "Aesthetic", ids: ["cyberpunk", "retro", "terminal"] },
  { name: "Nature", ids: ["forest", "ocean", "sunset"] },
  { name: "Seasonal", ids: ["winter", "halloween", "christmas"] },
];

export function isDarkTheme(themeId: string): boolean {
  const theme = THEMES.find((t) => t.id === themeId);
  if (!theme) return true;
  if (theme.category === "system") {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  return theme.category === "dark";
}

export function getThemeLabel(themeId: string): string {
  return THEMES.find((t) => t.id === themeId)?.label || themeId;
}
