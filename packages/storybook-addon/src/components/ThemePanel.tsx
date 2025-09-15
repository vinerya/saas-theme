import React, { useState } from 'react';
import { useTheme } from '../hooks/useTheme';
import { PanelProps, ThemeDefinition } from '../types';

export const ThemePanel: React.FC<PanelProps> = ({ api, active }) => {
  const {
    currentTheme,
    availableThemes,
    changeTheme,
    approveTheme,
    exportTheme,
    validateTheme,
    loading,
    error,
    approvalStatus
  } = useTheme();

  const [validationResults, setValidationResults] = useState<{
    [themeId: string]: { valid: boolean; errors: string[]; warnings: string[] };
  }>({});

  const handleValidateTheme = async (themeId: string) => {
    try {
      const result = await validateTheme(themeId);
      setValidationResults(prev => ({
        ...prev,
        [themeId]: result
      }));
    } catch (error) {
      console.error('Validation failed:', error);
    }
  };

  const handleExportTheme = async (themeId: string) => {
    try {
      await exportTheme(themeId);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  if (!active) return null;

  return (
    <div style={{ padding: '16px', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: 600 }}>
          SaaS Theme Manager
        </h3>
        <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
          Manage and preview themes for your SaaS application
        </p>
      </div>

      {error && (
        <div
          style={{
            padding: '8px 12px',
            backgroundColor: '#fee',
            border: '1px solid #fcc',
            borderRadius: '4px',
            marginBottom: '16px',
            fontSize: '12px',
            color: '#c33'
          }}
        >
          Error: {error}
        </div>
      )}

      <div style={{ marginBottom: '16px' }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: 600 }}>
          Current Theme
        </h4>
        <div
          style={{
            padding: '8px 12px',
            backgroundColor: '#f8f9fa',
            border: '1px solid #e9ecef',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        >
          {availableThemes.find(t => t.id === currentTheme)?.name || currentTheme}
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: 600 }}>
          Available Themes
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {availableThemes.map((theme: ThemeDefinition) => (
            <div
              key={theme.id}
              style={{
                padding: '12px',
                border: '1px solid #e9ecef',
                borderRadius: '4px',
                backgroundColor: theme.id === currentTheme ? '#e3f2fd' : '#fff'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '2px' }}>
                    {theme.name}
                    {theme.approved && (
                      <span style={{ marginLeft: '4px', color: '#4caf50' }}>✓</span>
                    )}
                  </div>
                  {theme.description && (
                    <div style={{ fontSize: '11px', color: '#666' }}>
                      {theme.description}
                    </div>
                  )}
                  {theme.tags && theme.tags.length > 0 && (
                    <div style={{ marginTop: '4px' }}>
                      {theme.tags.map(tag => (
                        <span
                          key={tag}
                          style={{
                            display: 'inline-block',
                            padding: '2px 6px',
                            backgroundColor: '#e9ecef',
                            borderRadius: '2px',
                            fontSize: '10px',
                            marginRight: '4px'
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {theme.id !== currentTheme && (
                    <button
                      onClick={() => changeTheme(theme.id)}
                      disabled={loading}
                      style={{
                        padding: '4px 8px',
                        fontSize: '10px',
                        border: '1px solid #007bff',
                        backgroundColor: '#007bff',
                        color: 'white',
                        borderRadius: '2px',
                        cursor: 'pointer'
                      }}
                    >
                      Apply
                    </button>
                  )}
                  <button
                    onClick={() => handleValidateTheme(theme.id)}
                    style={{
                      padding: '4px 8px',
                      fontSize: '10px',
                      border: '1px solid #6c757d',
                      backgroundColor: 'transparent',
                      color: '#6c757d',
                      borderRadius: '2px',
                      cursor: 'pointer'
                    }}
                  >
                    Validate
                  </button>
                  <button
                    onClick={() => handleExportTheme(theme.id)}
                    style={{
                      padding: '4px 8px',
                      fontSize: '10px',
                      border: '1px solid #28a745',
                      backgroundColor: 'transparent',
                      color: '#28a745',
                      borderRadius: '2px',
                      cursor: 'pointer'
                    }}
                  >
                    Export
                  </button>
                </div>
              </div>

              {validationResults[theme.id] && (
                <div style={{ marginTop: '8px', padding: '8px', backgroundColor: '#f8f9fa', borderRadius: '2px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 500, marginBottom: '4px' }}>
                    Validation Results:
                  </div>
                  {validationResults[theme.id].valid ? (
                    <div style={{ fontSize: '10px', color: '#28a745' }}>✓ Valid</div>
                  ) : (
                    <div>
                      {validationResults[theme.id].errors.map((error, index) => (
                        <div key={index} style={{ fontSize: '10px', color: '#dc3545' }}>
                          ✗ {error}
                        </div>
                      ))}
                    </div>
                  )}
                  {validationResults[theme.id].warnings.map((warning, index) => (
                    <div key={index} style={{ fontSize: '10px', color: '#ffc107' }}>
                      ⚠ {warning}
                    </div>
                  ))}
                </div>
              )}

              {approvalStatus && approvalStatus.themeId === theme.id && (
                <div style={{ marginTop: '8px', padding: '8px', backgroundColor: '#fff3cd', borderRadius: '2px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 500 }}>
                    Approval Status: {approvalStatus.status}
                  </div>
                  {approvalStatus.comments && (
                    <div style={{ fontSize: '10px', marginTop: '2px' }}>
                      {approvalStatus.comments}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {loading && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(255,255,255,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div
            style={{
              width: '20px',
              height: '20px',
              border: '2px solid #ccc',
              borderTop: '2px solid #007bff',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}
          />
        </div>
      )}
    </div>
  );
};
