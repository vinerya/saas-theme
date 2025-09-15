export const ADDON_ID = '@saas-theme/storybook-addon';
export const PANEL_ID = `${ADDON_ID}/panel`;
export const TOOL_ID = `${ADDON_ID}/tool`;

// Event names for communication between addon components
export const EVENTS = {
  THEME_CHANGED: `${ADDON_ID}/theme-changed`,
  THEME_LOADED: `${ADDON_ID}/theme-loaded`,
  THEME_ERROR: `${ADDON_ID}/theme-error`,
  REQUEST_THEMES: `${ADDON_ID}/request-themes`,
  THEMES_RECEIVED: `${ADDON_ID}/themes-received`,
  APPROVE_THEME: `${ADDON_ID}/approve-theme`,
  REJECT_THEME: `${ADDON_ID}/reject-theme`,
  EXPORT_THEME: `${ADDON_ID}/export-theme`,
} as const;

// Default theme configuration
export const DEFAULT_CONFIG = {
  themesPath: './themes',
  defaultTheme: 'base',
  enableApprovalWorkflow: false,
  enableExport: true,
  enablePreview: true,
} as const;
