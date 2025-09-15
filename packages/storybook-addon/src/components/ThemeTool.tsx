import React, { useState } from 'react';
import { IconButton, WithTooltip, TooltipLinkList } from '@storybook/components';
import { useTheme } from '../hooks/useTheme';
import { ToolProps } from '../types';

export const ThemeTool: React.FC<ToolProps> = ({ api, active }) => {
  const { currentTheme, availableThemes, changeTheme, loading } = useTheme();
  const [tooltipShown, setTooltipShown] = useState(false);

  const themeOptions = availableThemes.map(theme => ({
    id: theme.id,
    title: theme.name,
    onClick: () => {
      changeTheme(theme.id);
      setTooltipShown(false);
    },
    active: theme.id === currentTheme,
    right: theme.approved ? '✓' : undefined
  }));

  const currentThemeData = availableThemes.find(t => t.id === currentTheme);
  const displayName = currentThemeData?.name || currentTheme;

  return (
    <WithTooltip
      placement="top"
      trigger="click"
      tooltipShown={tooltipShown}
      onVisibilityChange={setTooltipShown}
      tooltip={
        <TooltipLinkList
          links={[
            {
              id: 'current',
              title: `Current: ${displayName}`,
              onClick: () => {},
              disabled: true
            },
            { id: 'divider', title: '---', onClick: () => {}, disabled: true },
            ...themeOptions,
            { id: 'divider2', title: '---', onClick: () => {}, disabled: true },
            {
              id: 'refresh',
              title: '🔄 Refresh Themes',
              onClick: () => {
                // Refresh themes logic would go here
                setTooltipShown(false);
              }
            }
          ]}
        />
      }
    >
      <IconButton
        key="theme-switcher"
        active={active}
        disabled={loading}
        title={`Switch Theme (Current: ${displayName})`}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M7 0C3.134 0 0 3.134 0 7s3.134 7 7 7 7-3.134 7-7-3.134-7-7-7zm0 12.6c-3.08 0-5.6-2.52-5.6-5.6S3.92 1.4 7 1.4s5.6 2.52 5.6 5.6-2.52 5.6-5.6 5.6z"
            fill="currentColor"
          />
          <path
            d="M7 2.8c-2.31 0-4.2 1.89-4.2 4.2s1.89 4.2 4.2 4.2V2.8z"
            fill="currentColor"
          />
        </svg>
        {loading && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.8)'
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                border: '1px solid #ccc',
                borderTop: '1px solid #333',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }}
            />
          </div>
        )}
      </IconButton>
    </WithTooltip>
  );
};
