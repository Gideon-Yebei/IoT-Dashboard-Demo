/**
 * plugins/vuetify.ts
 *
 * Framework documentation: https://vuetifyjs.com`
 */

// Composables
import { createVuetify } from 'vuetify'
// Styles
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

// https://vuetifyjs.com/en/introduction/why-vuetify/#feature-guides
export default createVuetify({
  theme: {
    defaultTheme: 'dark',
    themes: {
      dark: {
        colors: {
          // Base Material Design 3 colors
          'primary': '#6366F1', // Modern indigo
          'secondary': '#8B5CF6', // Purple
          'accent': '#06B6D4', // Cyan
          'error': '#EF4444', // Red
          'info': '#3B82F6', // Blue
          'success': '#10B981', // Emerald
          'warning': '#F59E0B', // Amber

          // Surface colors for dark theme
          'background': '#0F0F23', // Deep dark blue
          'surface': '#1E1E2E', // Dark surface
          'surface-bright': '#2A2A3E', // Lighter surface
          'surface-variant': '#3C3C54', // Surface variant
          'on-surface-variant': '#C4C7D0', // Text on surface variant

          // Border and divider colors
          'outline': '#4C4C6A',
          'outline-variant': '#3C3C54',

          // Custom IoT Dashboard colors
          'aqi-good': '#10B981', // Emerald
          'aqi-moderate': '#F59E0B', // Amber
          'aqi-unhealthy-sensitive': '#F97316', // Orange
          'aqi-unhealthy': '#EF4444', // Red
          'aqi-very-unhealthy': '#8B5CF6', // Purple
          'aqi-hazardous': '#7C2D12', // Dark red-brown

          // Chart colors with better contrast
          'chart-primary': '#6366F1',
          'chart-secondary': '#F59E0B',
          'chart-tertiary': '#10B981',
          'chart-quaternary': '#8B5CF6',
          'chart-quinary': '#06B6D4',
          'chart-senary': '#EF4444',

          // Status colors
          'status-online': '#10B981',
          'status-offline': '#EF4444',
          'status-warning': '#F59E0B',
          'status-critical': '#DC2626',

          // Gradient colors
          'gradient-start': '#6366F1',
          'gradient-end': '#8B5CF6',
        },
      },
      light: {
        colors: {
          // Base Material Design 3 colors
          'primary': '#4F46E5', // Indigo
          'secondary': '#7C3AED', // Violet
          'accent': '#0891B2', // Cyan
          'error': '#DC2626', // Red
          'info': '#2563EB', // Blue
          'success': '#059669', // Emerald
          'warning': '#D97706', // Amber

          // Surface colors for light theme
          'background': '#FAFAFA', // Light gray
          'surface': '#FFFFFF', // White
          'surface-bright': '#F8FAFC', // Very light gray
          'surface-variant': '#F1F5F9', // Light gray variant
          'on-surface-variant': '#64748B', // Dark gray text

          // Border and divider colors
          'outline': '#CBD5E1',
          'outline-variant': '#E2E8F0',

          // Custom IoT Dashboard colors for light theme
          'aqi-good': '#059669',
          'aqi-moderate': '#D97706',
          'aqi-unhealthy-sensitive': '#EA580C',
          'aqi-unhealthy': '#DC2626',
          'aqi-very-unhealthy': '#7C3AED',
          'aqi-hazardous': '#991B1B',

          // Chart colors optimized for light theme
          'chart-primary': '#4F46E5',
          'chart-secondary': '#D97706',
          'chart-tertiary': '#059669',
          'chart-quaternary': '#7C3AED',
          'chart-quinary': '#0891B2',
          'chart-senary': '#DC2626',

          // Status colors
          'status-online': '#059669',
          'status-offline': '#DC2626',
          'status-warning': '#D97706',
          'status-critical': '#B91C1C',

          // Gradient colors
          'gradient-start': '#4F46E5',
          'gradient-end': '#7C3AED',
        },
      },
    },
  },
  defaults: {
    VCard: {
      elevation: 0,
      variant: 'elevated',
      rounded: 'lg',
      class: 'glass-morphism',
    },
    VBtn: {
      rounded: 'lg',
      style: [
        'text-transform: none',
        'font-weight: 500',
        'letter-spacing: 0.025em',
      ],
    },
    VChip: {
      rounded: 'lg',
      size: 'default',
    },
    VTextField: {
      rounded: 'lg',
      variant: 'outlined',
      density: 'comfortable',
    },
    VSelect: {
      rounded: 'lg',
      variant: 'outlined',
      density: 'comfortable',
    },
    VTextarea: {
      rounded: 'lg',
      variant: 'outlined',
    },
    VDialog: {
      rounded: 'xl',
    },
    VSheet: {
      rounded: 'lg',
    },
    VAppBar: {
      elevation: 0,
      flat: true,
      class: 'glass-morphism-light',
    },
    VNavigationDrawer: {
      elevation: 0,
      class: 'glass-morphism',
    },
    VTab: {
      rounded: 'lg',
    },
    VExpansionPanel: {
      rounded: 'lg',
    },
    VAlert: {
      rounded: 'lg',
      variant: 'tonal',
    },
    VProgressLinear: {
      rounded: true,
      height: 6,
    },
    VProgressCircular: {
      size: 48,
      width: 4,
    },
    VTooltip: {
      contentClass: 'glass-morphism',
    },
    VMenu: {
      rounded: 'lg',
      contentClass: 'glass-morphism',
    },
    VList: {
      density: 'comfortable',
    },
    VListItem: {
      rounded: 'lg',
    },
  },
  display: {
    mobileBreakpoint: 'sm',
    thresholds: {
      xs: 0,
      sm: 600,
      md: 960,
      lg: 1280,
      xl: 1920,
      xxl: 2560,
    },
  },
})
