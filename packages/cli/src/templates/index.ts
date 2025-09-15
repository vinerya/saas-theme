import { Theme } from '@saas-theme/core';

export interface ThemeTemplate {
  id: string;
  name: string;
  description: string;
  category: 'basic' | 'advanced' | 'industry' | 'modern';
  tags: string[];
  theme: Theme;
}

export const THEME_TEMPLATES: ThemeTemplate[] = [
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean and minimal theme with neutral colors',
    category: 'basic',
    tags: ['minimal', 'clean', 'neutral'],
    theme: {
      metadata: {
        name: 'Minimal Theme',
        version: '1.0.0',
        tenant: 'minimal',
        description: 'Clean and minimal theme with neutral colors'
      },
      tokens: {
        colors: {
          primary: '#2563eb',
          secondary: '#64748b',
          success: '#10b981',
          danger: '#ef4444',
          warning: '#f59e0b',
          info: '#06b6d4',
          background: '#ffffff',
          surface: '#f8fafc',
          text: '#1e293b',
          textMuted: '#64748b'
        },
        typography: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace']
          },
          fontSize: {
            xs: '0.75rem',
            sm: '0.875rem',
            base: '1rem',
            lg: '1.125rem',
            xl: '1.25rem',
            '2xl': '1.5rem',
            '3xl': '1.875rem',
            '4xl': '2.25rem'
          },
          fontWeight: {
            light: 300,
            normal: 400,
            medium: 500,
            semibold: 600,
            bold: 700
          }
        },
        spacing: {
          xs: '0.25rem',
          sm: '0.5rem',
          md: '1rem',
          lg: '1.5rem',
          xl: '2rem',
          '2xl': '3rem'
        },
        borderRadius: {
          sm: '0.125rem',
          md: '0.375rem',
          lg: '0.5rem',
          xl: '0.75rem',
          full: '9999px'
        }
      }
    }
  },
  {
    id: 'corporate',
    name: 'Corporate',
    description: 'Professional corporate theme with blue accents',
    category: 'industry',
    tags: ['corporate', 'professional', 'blue', 'business'],
    theme: {
      metadata: {
        name: 'Corporate Theme',
        version: '1.0.0',
        tenant: 'corporate',
        description: 'Professional corporate theme with blue accents'
      },
      tokens: {
        colors: {
          primary: '#1e40af',
          secondary: '#374151',
          success: '#059669',
          danger: '#dc2626',
          warning: '#d97706',
          info: '#0284c7',
          background: '#ffffff',
          surface: '#f9fafb',
          text: '#111827',
          textMuted: '#6b7280'
        },
        typography: {
          fontFamily: {
            sans: ['Roboto', 'system-ui', 'sans-serif'],
            serif: ['Georgia', 'serif'],
            mono: ['Monaco', 'monospace']
          },
          fontSize: {
            xs: '0.75rem',
            sm: '0.875rem',
            base: '1rem',
            lg: '1.125rem',
            xl: '1.25rem',
            '2xl': '1.5rem',
            '3xl': '1.875rem',
            '4xl': '2.25rem'
          }
        },
        spacing: {
          xs: '0.25rem',
          sm: '0.5rem',
          md: '1rem',
          lg: '1.5rem',
          xl: '2rem',
          '2xl': '3rem'
        },
        shadows: {
          sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
          md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
          xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
        }
      }
    }
  },
  {
    id: 'dark-mode',
    name: 'Dark Mode',
    description: 'Modern dark theme with purple accents',
    category: 'modern',
    tags: ['dark', 'modern', 'purple', 'night'],
    theme: {
      metadata: {
        name: 'Dark Mode Theme',
        version: '1.0.0',
        tenant: 'dark-mode',
        description: 'Modern dark theme with purple accents'
      },
      tokens: {
        colors: {
          primary: '#8b5cf6',
          secondary: '#6b7280',
          success: '#10b981',
          danger: '#f87171',
          warning: '#fbbf24',
          info: '#60a5fa',
          background: '#0f172a',
          surface: '#1e293b',
          text: '#f1f5f9',
          textMuted: '#94a3b8'
        },
        typography: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
            mono: ['Fira Code', 'monospace']
          },
          fontSize: {
            xs: '0.75rem',
            sm: '0.875rem',
            base: '1rem',
            lg: '1.125rem',
            xl: '1.25rem',
            '2xl': '1.5rem',
            '3xl': '1.875rem',
            '4xl': '2.25rem'
          }
        },
        spacing: {
          xs: '0.25rem',
          sm: '0.5rem',
          md: '1rem',
          lg: '1.5rem',
          xl: '2rem',
          '2xl': '3rem'
        },
        gradients: {
          primary: 'linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)',
          secondary: 'linear-gradient(135deg, #6b7280 0%, #374151 100%)',
          hero: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 50%, #f59e0b 100%)'
        },
        effects: {
          blur: {
            sm: '4px',
            md: '8px',
            lg: '16px'
          },
          opacity: {
            hover: 0.8,
            disabled: 0.5
          }
        }
      }
    }
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    description: 'Calming healthcare theme with green and blue tones',
    category: 'industry',
    tags: ['healthcare', 'medical', 'green', 'calming'],
    theme: {
      metadata: {
        name: 'Healthcare Theme',
        version: '1.0.0',
        tenant: 'healthcare',
        description: 'Calming healthcare theme with green and blue tones'
      },
      tokens: {
        colors: {
          primary: '#059669',
          secondary: '#0891b2',
          success: '#10b981',
          danger: '#ef4444',
          warning: '#f59e0b',
          info: '#06b6d4',
          background: '#f0fdf4',
          surface: '#ffffff',
          text: '#064e3b',
          textMuted: '#6b7280'
        },
        typography: {
          fontFamily: {
            sans: ['Source Sans Pro', 'system-ui', 'sans-serif'],
            serif: ['Source Serif Pro', 'serif']
          },
          fontSize: {
            xs: '0.75rem',
            sm: '0.875rem',
            base: '1rem',
            lg: '1.125rem',
            xl: '1.25rem',
            '2xl': '1.5rem'
          }
        },
        spacing: {
          xs: '0.25rem',
          sm: '0.5rem',
          md: '1rem',
          lg: '1.5rem',
          xl: '2rem'
        },
        borderRadius: {
          sm: '0.25rem',
          md: '0.5rem',
          lg: '0.75rem',
          xl: '1rem'
        }
      }
    }
  },
  {
    id: 'fintech',
    name: 'Fintech',
    description: 'Professional fintech theme with gold and navy colors',
    category: 'industry',
    tags: ['fintech', 'finance', 'gold', 'professional'],
    theme: {
      metadata: {
        name: 'Fintech Theme',
        version: '1.0.0',
        tenant: 'fintech',
        description: 'Professional fintech theme with gold and navy colors'
      },
      tokens: {
        colors: {
          primary: '#1e3a8a',
          secondary: '#d97706',
          success: '#059669',
          danger: '#dc2626',
          warning: '#f59e0b',
          info: '#0284c7',
          background: '#fefefe',
          surface: '#f8fafc',
          text: '#1e293b',
          textMuted: '#64748b'
        },
        typography: {
          fontFamily: {
            sans: ['Montserrat', 'system-ui', 'sans-serif'],
            serif: ['Playfair Display', 'serif'],
            mono: ['Source Code Pro', 'monospace']
          },
          fontSize: {
            xs: '0.75rem',
            sm: '0.875rem',
            base: '1rem',
            lg: '1.125rem',
            xl: '1.25rem',
            '2xl': '1.5rem',
            '3xl': '1.875rem'
          },
          fontWeight: {
            light: 300,
            normal: 400,
            medium: 500,
            semibold: 600,
            bold: 700,
            extrabold: 800
          }
        },
        spacing: {
          xs: '0.25rem',
          sm: '0.5rem',
          md: '1rem',
          lg: '1.5rem',
          xl: '2rem',
          '2xl': '3rem'
        },
        gradients: {
          primary: 'linear-gradient(135deg, #1e3a8a 0%, #3730a3 100%)',
          secondary: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)',
          hero: 'linear-gradient(135deg, #1e3a8a 0%, #d97706 100%)'
        }
      }
    }
  },
  {
    id: 'glassmorphism',
    name: 'Glassmorphism',
    description: 'Modern glassmorphism theme with blur effects',
    category: 'modern',
    tags: ['glassmorphism', 'modern', 'blur', 'transparent'],
    theme: {
      metadata: {
        name: 'Glassmorphism Theme',
        version: '1.0.0',
        tenant: 'glassmorphism',
        description: 'Modern glassmorphism theme with blur effects'
      },
      tokens: {
        colors: {
          primary: '#6366f1',
          secondary: '#8b5cf6',
          success: '#10b981',
          danger: '#ef4444',
          warning: '#f59e0b',
          info: '#06b6d4',
          background: '#f1f5f9',
          surface: 'rgba(255, 255, 255, 0.25)',
          text: '#1e293b',
          textMuted: '#64748b'
        },
        typography: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif']
          },
          fontSize: {
            xs: '0.75rem',
            sm: '0.875rem',
            base: '1rem',
            lg: '1.125rem',
            xl: '1.25rem',
            '2xl': '1.5rem'
          }
        },
        spacing: {
          xs: '0.25rem',
          sm: '0.5rem',
          md: '1rem',
          lg: '1.5rem',
          xl: '2rem'
        },
        borderRadius: {
          sm: '0.5rem',
          md: '0.75rem',
          lg: '1rem',
          xl: '1.5rem'
        },
        effects: {
          blur: {
            sm: '4px',
            md: '8px',
            lg: '16px',
            xl: '24px'
          },
          opacity: {
            glass: 0.25,
            hover: 0.35,
            disabled: 0.1
          }
        },
        gradients: {
          primary: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
          glass: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
          hero: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #ec4899 100%)'
        },
        components: {
          card: {
            variants: {
              glass: {
                background: 'rgba(255, 255, 255, 0.25)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                borderRadius: 'var(--border-radius-lg)',
                backdropFilter: 'blur(var(--blur-lg))',
                boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)'
              }
            }
          },
          button: {
            variants: {
              glass: {
                background: 'rgba(255, 255, 255, 0.25)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                borderRadius: 'var(--border-radius-md)',
                backdropFilter: 'blur(var(--blur-md))',
                color: 'var(--color-text)',
                transition: 'all 0.3s ease'
              }
            }
          }
        }
      }
    }
  }
];

export function getTemplateById(id: string): ThemeTemplate | undefined {
  return THEME_TEMPLATES.find(template => template.id === id);
}

export function getTemplatesByCategory(category: ThemeTemplate['category']): ThemeTemplate[] {
  return THEME_TEMPLATES.filter(template => template.category === category);
}

export function getTemplatesByTag(tag: string): ThemeTemplate[] {
  return THEME_TEMPLATES.filter(template => template.tags.includes(tag));
}

export function listTemplates(): void {
  console.log('\n📋 Available Theme Templates:\n');

  const categories = ['basic', 'modern', 'industry', 'advanced'] as const;

  categories.forEach(category => {
    const templates = getTemplatesByCategory(category);
    if (templates.length === 0) return;

    console.log(`\n${category.toUpperCase()}:`);
    templates.forEach(template => {
      console.log(`  ${template.id.padEnd(15)} - ${template.name}`);
      console.log(`  ${' '.repeat(15)}   ${template.description}`);
      console.log(`  ${' '.repeat(15)}   Tags: ${template.tags.join(', ')}`);
    });
  });

  console.log('\nUsage: saas-theme init --template <template-id>\n');
}
