/* The website theme picked in Admin > Site settings (see app/Support/Theme.php), as <html data-theme="...">.
   The 3D laptop and robot read it when they are built, to pick their look. */
export const siteTheme = () => document.documentElement.dataset.theme || 'basic';
export const isDoomsday = () => siteTheme() === 'doomsday';
