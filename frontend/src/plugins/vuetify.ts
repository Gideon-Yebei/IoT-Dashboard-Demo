/**
 * plugins/vuetify.ts
 *
 * Framework documentation: https://vuetifyjs.com`
 */

// Styles
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

// Composables
import { createVuetify } from 'vuetify'

// https://vuetifyjs.com/en/introduction/why-vuetify/#feature-guides
export default createVuetify({
  theme: {
    defaultTheme: 'dark',
    themes: {
      dark: {
        colors: {
          primary: '#1976D2',
          secondary: '#424242',
          accent: '#82B1FF',
          error: '#FF5252',
          info: '#2196F3',
          success: '#4CAF50',
          warning: '#FFC107',
          background: '#121212',
          surface: '#1E1E1E',
          'surface-bright': '#2A2A2A',
          'surface-variant': '#424242',
          'on-surface-variant': '#C4C7C5',
          // Custom IoT Dashboard colors
          'aqi-good': '#4CAF50',
          'aqi-moderate': '#FFEB3B',
          'aqi-unhealthy-sensitive': '#FF9800',
          'aqi-unhealthy': '#F44336',
          'aqi-very-unhealthy': '#9C27B0',
          'aqi-hazardous': '#8D6E63',
          'chart-primary': '#2196F3',
          'chart-secondary': '#FF9800',
          'chart-tertiary': '#4CAF50',
          'chart-quaternary': '#9C27B0',
        }
      },
      light: {
        colors: {
          primary: '#1976D2',
          secondary: '#616161',
          accent: '#1976D2',
          error: '#D32F2F',
          info: '#1976D2',
          success: '#388E3C',
          warning: '#F57C00',
          // Custom IoT Dashboard colors for light theme
          'aqi-good': '#4CAF50',
          'aqi-moderate': '#FFEB3B',
          'aqi-unhealthy-sensitive': '#FF9800',
          'aqi-unhealthy': '#F44336',
          'aqi-very-unhealthy': '#9C27B0',
          'aqi-hazardous': '#8D6E63',
          'chart-primary': '#1976D2',
          'chart-secondary': '#FF9800',
          'chart-tertiary': '#4CAF50',
          'chart-quaternary': '#9C27B0',
        }
      }
    }
  },
  defaults: {
    VCard: {
      flat: false,
      elevation: 2,
    },
    VBtn: {
      style: 'text-transform: none;',
    },
    VChip: {
      size: 'small',
    }
  }
})
