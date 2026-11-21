export const PRIMITIVE_COLORS = {
  blue: {
    900: '#17243a',
    800: '#1a2f52',
    700: '#203a78',
    600: '#28458b',
    500: '#3254a0',
    100: '#e8edf8',
    50: '#f1f5fb',
  },
  amber: {
    600: '#e58d0b',
    500: '#f9a21a',
    100: '#fef3dc',
  },
  gray: {
    900: '#1f2937',
    700: '#475569',
    500: '#64748b',
    400: '#94a3b8',
    300: '#cbd5e1',
    200: '#e2e8f0',
    100: '#f1f5f9',
    50: '#f6f8fc',
  },
  white: '#ffffff',
  ten: {
    red: '#cc2222',
    green: '#1a5e2a',
    yellow: '#e8c800',
  },
  status: {
    success: '#22c55e',
    error: '#ef4444',
    warning: '#eab308',
  },
} as const

export const SEMANTIC_TOKENS = [
  { token: 'color/bg/page', value: '#28458b', ref: 'blue/600' },
  { token: 'color/bg/subtle', value: '#f6f8fc', ref: 'gray/50' },
  { token: 'color/bg/surface', value: '#f1f5f9', ref: 'gray/100' },
  { token: 'color/bg/content', value: '#ffffff', ref: 'white' },
  { token: 'color/bg/primary', value: '#28458b', ref: 'blue/600' },
  { token: 'color/bg/primary-hover', value: '#203a78', ref: 'blue/700' },
  { token: 'color/bg/accent', value: '#f9a21a', ref: 'amber/500' },
  { token: 'color/bg/accent-hover', value: '#e58d0b', ref: 'amber/600' },
  { token: 'color/bg/overlay', value: '#17243a', ref: 'blue/900' },
  { token: 'color/text/primary', value: '#17243a', ref: 'blue/900' },
  { token: 'color/text/heading', value: '#28458b', ref: 'blue/600' },
  { token: 'color/text/body', value: '#1f2937', ref: 'gray/900' },
  { token: 'color/text/secondary', value: '#475569', ref: 'gray/700' },
  { token: 'color/text/muted', value: '#94a3b8', ref: 'gray/400' },
  { token: 'color/border/default', value: '#e2e8f0', ref: 'gray/200' },
  { token: 'color/border/focus', value: '#3254a0', ref: 'blue/500' },
] as const

export const SPACING_SCALE = [
  { name: 'spacing/1', px: 4 },
  { name: 'spacing/2', px: 8 },
  { name: 'spacing/3', px: 12 },
  { name: 'spacing/4', px: 16 },
  { name: 'spacing/5', px: 20 },
  { name: 'spacing/6', px: 24 },
  { name: 'spacing/8', px: 32 },
  { name: 'spacing/10', px: 40 },
  { name: 'spacing/12', px: 48 },
  { name: 'spacing/16', px: 64 },
  { name: 'spacing/20', px: 80 },
  { name: 'spacing/24', px: 96 },
] as const

export const RADIUS_SCALE = [
  { name: 'radius/none', px: '0px' },
  { name: 'radius/xs', px: '2px' },
  { name: 'radius/sm', px: '4px' },
  { name: 'radius/md', px: '8px' },
  { name: 'radius/lg', px: '12px' },
  { name: 'radius/xl', px: '16px' },
  { name: 'radius/2xl', px: '24px' },
  { name: 'radius/full', px: '9999px' },
] as const

export const TYPOGRAPHY_STYLES = [
  { name: 'Display/2XL', font: 'Montserrat ExtraBold', size: 64, lineHeight: 72, tracking: -1.5 },
  { name: 'Display/XL', font: 'Montserrat ExtraBold', size: 48, lineHeight: 56, tracking: -1 },
  { name: 'Display/LG', font: 'Montserrat Bold', size: 40, lineHeight: 48, tracking: -0.5 },
  { name: 'Heading/H1', font: 'Montserrat Bold', size: 32, lineHeight: 40, tracking: -0.5 },
  { name: 'Heading/H2', font: 'Montserrat Bold', size: 28, lineHeight: 36, tracking: -0.25 },
  { name: 'Heading/H3', font: 'Montserrat SemiBold', size: 24, lineHeight: 32, tracking: 0 },
  { name: 'Heading/H4', font: 'Montserrat SemiBold', size: 20, lineHeight: 28, tracking: 0 },
  { name: 'Body/Large', font: 'Open Sans Regular', size: 18, lineHeight: 28, tracking: 0 },
  { name: 'Body/Regular', font: 'Open Sans Regular', size: 16, lineHeight: 24, tracking: 0 },
  { name: 'Body/Small', font: 'Open Sans Regular', size: 14, lineHeight: 20, tracking: 0 },
  { name: 'Label/Large', font: 'Open Sans SemiBold', size: 14, lineHeight: 20, tracking: 0.1 },
  { name: 'Button/Regular', font: 'Montserrat SemiBold', size: 14, lineHeight: 20, tracking: 0.2 },
  { name: 'Caption/Regular', font: 'Open Sans Regular', size: 12, lineHeight: 16, tracking: 0 },
] as const
