// The dashboard wears the identity it edits, so a change is seen where it is made. The one
// thing it will not wear is a look that cannot be read: text the colour of the page would
// leave nothing to press to put it right.

import { contrast, theme as builtIn, type Palette, type Theme } from "@/content/theme";

/** Text that cannot be told from the page, or a main button whose words cannot be told from it. */
export const unreadable = (palette: Palette) =>
  contrast(palette.fg, palette.bg) < 3 || contrast(palette.buttonText, palette.button) < 2;

/** The theme for the dashboard itself: as edited, with the built-in colours in place of an unreadable look. */
export const readable = (theme: Theme): Theme => ({
  ...theme,
  light: unreadable(theme.light) ? builtIn.light : theme.light,
  dark: unreadable(theme.dark) ? builtIn.dark : theme.dark,
});
