import { addons, types } from '@storybook/addons';
import { ADDON_ID, PANEL_ID, TOOL_ID } from './constants';
import { ThemePanel } from './components/ThemePanel';
import { ThemeTool } from './components/ThemeTool';

// Register the addon
addons.register(ADDON_ID, () => {
  // Add the theme switcher tool to the toolbar
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: 'SaaS Theme Switcher',
    match: ({ viewMode }) => !!(viewMode && viewMode.match(/^(story|docs)$/)),
    render: ThemeTool,
  });

  // Add the theme management panel
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: 'Theme Manager',
    match: ({ viewMode }) => viewMode === 'story',
    render: ThemePanel,
  });
});

// Export types and utilities for consumers
export * from './types';
export * from './hooks/useTheme';
export * from './utils/themeLoader';
