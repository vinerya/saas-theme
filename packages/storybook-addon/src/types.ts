import type { Theme, ResolvedTheme } from '@saas-theme/core';

export interface ThemeConfig {
  themesPath: string;
  defaultTheme: string;
  enableApprovalWorkflow: boolean;
  enableExport: boolean;
  enablePreview: boolean;
  customThemes?: ThemeDefinition[];
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description?: string;
  path: string;
  preview?: string;
  author?: string;
  tags?: string[];
  approved?: boolean;
  version?: string;
}

export interface ThemeState {
  currentTheme: string;
  availableThemes: ThemeDefinition[];
  loading: boolean;
  error?: string;
  approvalStatus?: ApprovalStatus;
}

export interface ApprovalStatus {
  themeId: string;
  status: 'pending' | 'approved' | 'rejected';
  approver?: string;
  timestamp: number;
  comments?: string;
}

export interface ThemeExport {
  theme: Theme;
  css: string;
  metadata: {
    exportedAt: number;
    exportedBy?: string;
    version: string;
  };
}

export interface StorybookThemeAddonConfig {
  themes?: ThemeDefinition[];
  defaultTheme?: string;
  themesPath?: string;
  enableApprovalWorkflow?: boolean;
  enableExport?: boolean;
  enablePreview?: boolean;
  customCSS?: string;
  onThemeChange?: (themeId: string) => void;
  onThemeApprove?: (themeId: string, approved: boolean) => void;
  onThemeExport?: (themeExport: ThemeExport) => void;
}

// Storybook-specific types
export interface StorybookAPI {
  emit: (event: string, data?: any) => void;
  on: (event: string, callback: (data: any) => void) => void;
  off: (event: string, callback: (data: any) => void) => void;
  getParameters: () => any;
  getCurrentStoryData: () => any;
}

export interface ToolProps {
  api: StorybookAPI;
  active: boolean;
}

export interface PanelProps {
  api: StorybookAPI;
  active: boolean;
  key: string;
}
