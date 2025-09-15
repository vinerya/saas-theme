import { useState, useEffect, useCallback } from 'react';
import { useAddonState, useChannel } from '@storybook/api';
import { EVENTS } from '../constants';
import { ThemeDefinition, ThemeState, ApprovalStatus } from '../types';
import { themeLoader } from '../utils/themeLoader';

export function useTheme() {
  const [themeState, setThemeState] = useAddonState<ThemeState>('saas-theme-state', {
    currentTheme: 'base',
    availableThemes: [],
    loading: false,
    error: undefined,
    approvalStatus: undefined
  });

  const emit = useChannel({
    [EVENTS.THEME_CHANGED]: (data: { themeId: string }) => {
      setThemeState(prev => ({
        ...prev,
        currentTheme: data.themeId,
        loading: false,
        error: undefined
      }));
    },
    [EVENTS.THEME_ERROR]: (data: { themeId: string; error: string }) => {
      setThemeState(prev => ({
        ...prev,
        loading: false,
        error: data.error
      }));
    },
    [EVENTS.THEMES_RECEIVED]: (data: { themes: ThemeDefinition[] }) => {
      setThemeState(prev => ({
        ...prev,
        availableThemes: data.themes,
        loading: false
      }));
    }
  });

  // Load available themes on mount
  useEffect(() => {
    const loadThemes = async () => {
      setThemeState(prev => ({ ...prev, loading: true }));
      try {
        const themes = await themeLoader.discoverThemes('./themes');
        emit(EVENTS.THEMES_RECEIVED, { themes });
      } catch (error) {
        emit(EVENTS.THEME_ERROR, {
          themeId: 'discovery',
          error: (error as Error).message
        });
      }
    };

    loadThemes();
  }, [emit]);

  // Change theme
  const changeTheme = useCallback(async (themeId: string) => {
    const theme = themeState.availableThemes.find(t => t.id === themeId);
    if (!theme) {
      emit(EVENTS.THEME_ERROR, {
        themeId,
        error: `Theme ${themeId} not found`
      });
      return;
    }

    setThemeState(prev => ({ ...prev, loading: true }));

    try {
      await themeLoader.loadTheme(theme);
      emit(EVENTS.THEME_CHANGED, { themeId });
    } catch (error) {
      emit(EVENTS.THEME_ERROR, {
        themeId,
        error: (error as Error).message
      });
    }
  }, [themeState.availableThemes, emit]);

  // Approve theme
  const approveTheme = useCallback((themeId: string, approved: boolean, comments?: string) => {
    const approvalStatus: ApprovalStatus = {
      themeId,
      status: approved ? 'approved' : 'rejected',
      timestamp: Date.now(),
      comments
    };

    setThemeState(prev => ({ ...prev, approvalStatus }));
    emit(approved ? EVENTS.APPROVE_THEME : EVENTS.REJECT_THEME, {
      themeId,
      approved,
      comments
    });
  }, [emit]);

  // Export theme
  const exportTheme = useCallback(async (themeId: string) => {
    const theme = themeState.availableThemes.find(t => t.id === themeId);
    if (!theme) {
      throw new Error(`Theme ${themeId} not found`);
    }

    try {
      const themeExport = await themeLoader.exportTheme(theme);
      emit(EVENTS.EXPORT_THEME, { themeId, export: themeExport });

      // Trigger download
      const blob = new Blob([JSON.stringify(themeExport, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${themeId}-theme-export.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      return themeExport;
    } catch (error) {
      emit(EVENTS.THEME_ERROR, {
        themeId,
        error: (error as Error).message
      });
      throw error;
    }
  }, [themeState.availableThemes, emit]);

  // Validate theme
  const validateTheme = useCallback(async (themeId: string) => {
    const theme = themeState.availableThemes.find(t => t.id === themeId);
    if (!theme) {
      throw new Error(`Theme ${themeId} not found`);
    }

    try {
      return await themeLoader.validateTheme(theme);
    } catch (error) {
      emit(EVENTS.THEME_ERROR, {
        themeId,
        error: (error as Error).message
      });
      throw error;
    }
  }, [themeState.availableThemes, emit]);

  // Refresh themes
  const refreshThemes = useCallback(async () => {
    setThemeState(prev => ({ ...prev, loading: true }));
    try {
      const themes = await themeLoader.discoverThemes('./themes');
      emit(EVENTS.THEMES_RECEIVED, { themes });
    } catch (error) {
      emit(EVENTS.THEME_ERROR, {
        themeId: 'refresh',
        error: (error as Error).message
      });
    }
  }, [emit]);

  return {
    // State
    currentTheme: themeState.currentTheme,
    availableThemes: themeState.availableThemes,
    loading: themeState.loading,
    error: themeState.error,
    approvalStatus: themeState.approvalStatus,

    // Actions
    changeTheme,
    approveTheme,
    exportTheme,
    validateTheme,
    refreshThemes,

    // Utilities
    getCurrentTheme: () => themeState.availableThemes.find(t => t.id === themeState.currentTheme),
    isThemeApproved: (themeId: string) => {
      const theme = themeState.availableThemes.find(t => t.id === themeId);
      return theme?.approved || false;
    },
    getThemesByTag: (tag: string) => {
      return themeState.availableThemes.filter(t => t.tags?.includes(tag));
    }
  };
}

// Hook for theme configuration
export function useThemeConfig() {
  const [config, setConfig] = useState({
    themesPath: './themes',
    defaultTheme: 'base',
    enableApprovalWorkflow: false,
    enableExport: true,
    enablePreview: true
  });

  const updateConfig = useCallback((updates: Partial<typeof config>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  }, []);

  return {
    config,
    updateConfig
  };
}
