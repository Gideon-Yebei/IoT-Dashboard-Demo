<template>
  <v-app>
    <!-- Global loading overlay -->
    <v-overlay v-model="appStore.loading" class="align-center justify-center" contained persistent>
      <div class="text-center">
        <v-progress-circular color="primary" indeterminate size="64" />
        <div class="text-h6 mt-4">Loading IoT Dashboard...</div>
      </div>
    </v-overlay>

    <!-- Connection status snackbar -->
    <v-snackbar v-model="showConnectionStatus" :color="appStore.connected ? 'success' : 'error'" location="top"
      :timeout="appStore.connected ? 3000 : -1">
      <v-icon :icon="appStore.connected ? 'mdi-wifi' : 'mdi-wifi-off'" start />
      {{ appStore.connected ? 'Connected to IoT Backend' : 'Disconnected from IoT Backend' }}

      <template v-if="!appStore.connected" #actions>
        <v-btn color="white" variant="text" @click="appStore.connectWebSocket()">
          Retry
        </v-btn>
        <v-btn icon="mdi-close" @click="showConnectionStatus = false" />
      </template>
    </v-snackbar>

    <!-- Main application -->
    <router-view />
  </v-app>
</template>

<script lang="ts" setup>
  import { onMounted, ref, watch } from 'vue'
  import { useAppStore } from '~/stores/app'

  const appStore = useAppStore()
  const showConnectionStatus = ref(false)

  // Watch for connection changes
  watch(() => appStore.connected, (newVal, oldVal) => {
    if (oldVal !== undefined) { // Skip initial load
      showConnectionStatus.value = true
    }
  })

  // Initialize app on mount
  onMounted(async () => {
    await appStore.initializeApp()
  })
</script>

<style>
  /* Global styles for the IoT Dashboard */
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

  .v-application {
    font-family: 'Inter', 'Roboto', sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  /* Global CSS Variables */
  :root {
    --border-radius-sm: 8px;
    --border-radius-md: 12px;
    --border-radius-lg: 16px;
    --border-radius-xl: 20px;
    --border-radius-xxl: 24px;
    --shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.05);
    --shadow-md: 0 4px 16px rgba(0, 0, 0, 0.1);
    --shadow-lg: 0 8px 32px rgba(0, 0, 0, 0.15);
    --shadow-xl: 0 16px 64px rgba(0, 0, 0, 0.2);
    --shadow-glow: 0 0 20px rgba(var(--v-theme-primary), 0.3);
    --transition-default: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    --transition-fast: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    --transition-bounce: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
    --backdrop-blur: blur(20px);
    --gradient-primary: linear-gradient(135deg, rgba(var(--v-theme-primary), 0.1) 0%, rgba(var(--v-theme-secondary), 0.05) 100%);
    --gradient-surface: linear-gradient(135deg, rgba(var(--v-theme-surface), 0.95) 0%, rgba(var(--v-theme-surface-bright), 0.9) 100%);
    --gradient-warning: linear-gradient(135deg, #FF6B35 0%, #F7931E 100%);
    --gradient-success: linear-gradient(135deg, #4CAF50 0%, #8BC34A 100%);
    --gradient-error: linear-gradient(135deg, #F44336 0%, #E91E63 100%);
    --grid-spacing: 24px;
  }

  /* Modern glass morphism utilities */
  .glass-morphism {
    background: rgba(var(--v-theme-surface), 0.85);
    backdrop-filter: var(--backdrop-blur);
    border: 1px solid rgba(var(--v-border-color), 0.2);
    box-shadow: var(--shadow-md);
  }

  .glass-morphism-light {
    background: rgba(var(--v-theme-surface), 0.95);
    backdrop-filter: var(--backdrop-blur);
    border: 1px solid rgba(var(--v-border-color), 0.15);
    box-shadow: var(--shadow-sm);
  }

  .glass-morphism-strong {
    background: rgba(var(--v-theme-surface), 0.75);
    backdrop-filter: saturate(180%) blur(20px);
    border: 1px solid rgba(var(--v-border-color), 0.3);
    box-shadow: var(--shadow-lg);
  }

  /* Modern gradient backgrounds */
  .gradient-bg-primary {
    background: var(--gradient-primary);
  }

  .gradient-bg-surface {
    background: var(--gradient-surface);
  }

  .gradient-bg-warning {
    background: var(--gradient-warning);
  }

  .gradient-bg-success {
    background: var(--gradient-success);
  }

  .gradient-bg-error {
    background: var(--gradient-error);
  }

  /* Interactive widget utilities */
  .widget-container {
    background: rgba(var(--v-theme-surface), 0.9);
    backdrop-filter: var(--backdrop-blur);
    border: 1px solid rgba(var(--v-border-color), 0.2);
    border-radius: var(--border-radius-lg);
    transition: var(--transition-default);
    position: relative;
    overflow: hidden;
  }

  .widget-container:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-lg);
    border-color: rgba(var(--v-theme-primary), 0.3);
  }

  .widget-container.interactive:hover {
    cursor: pointer;
    transform: translateY(-4px) scale(1.02);
    box-shadow: var(--shadow-xl);
  }

  .widget-header {
    padding: 20px 24px 16px;
    border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
    background: rgba(var(--v-theme-surface), 0.5);
  }

  .widget-content {
    padding: 24px;
  }

  /* Enhanced scrollbar */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  ::-webkit-scrollbar-track {
    background: rgba(var(--v-theme-surface-variant), 0.1);
    border-radius: var(--border-radius-sm);
  }

  ::-webkit-scrollbar-thumb {
    background: rgba(var(--v-theme-primary), 0.3);
    border-radius: var(--border-radius-sm);
    transition: background 0.3s ease;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: rgba(var(--v-theme-primary), 0.5);
  }

  /* Enhanced tooltips */
  .map-tooltip {
    font-family: 'Inter', 'Roboto', sans-serif;
    box-shadow: var(--shadow-lg);
    border-radius: var(--border-radius-md);
    backdrop-filter: var(--backdrop-blur);
  }

  /* Smooth theme transitions */
  .v-theme--light,
  .v-theme--dark {
    transition: background-color 0.3s ease, color 0.3s ease;
  }

  /* Enhanced card styles */
  .v-card {
    transition: var(--transition-default);
    border-radius: var(--border-radius-lg) !important;
    overflow: hidden;
  }

  .v-card:hover {
    transform: translateY(-4px);
    box-shadow: var(--shadow-lg);
  }

  .v-card--elevated {
    box-shadow: var(--shadow-md);
  }

  /* Modern button styles */
  .v-btn {
    border-radius: var(--border-radius-md) !important;
    font-weight: 500;
    text-transform: none !important;
    transition: var(--transition-default);
  }

  .v-btn:hover {
    transform: translateY(-1px);
  }

  .v-btn--elevated {
    box-shadow: var(--shadow-sm);
  }

  .v-btn--elevated:hover {
    box-shadow: var(--shadow-md);
  }

  /* Chip enhancements */
  .v-chip {
    border-radius: var(--border-radius-md) !important;
    font-weight: 500;
  }

  /* Input field enhancements */
  .v-field {
    border-radius: var(--border-radius-md) !important;
  }

  .v-select .v-field {
    border-radius: var(--border-radius-md) !important;
  }

  /* Modern animations */
  @keyframes pulse {
    0% {
      opacity: 1;
      transform: scale(1);
    }

    50% {
      opacity: 0.8;
      transform: scale(1.05);
    }

    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translate3d(0, 40px, 0);
    }

    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  @keyframes slideInLeft {
    from {
      opacity: 0;
      transform: translate3d(-40px, 0, 0);
    }

    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  @keyframes slideInRight {
    from {
      opacity: 0;
      transform: translate3d(40px, 0, 0);
    }

    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  @keyframes glow {

    0%,
    100% {
      box-shadow: 0 0 20px rgba(var(--v-theme-primary), 0.2);
    }

    50% {
      box-shadow: 0 0 30px rgba(var(--v-theme-primary), 0.4);
    }
  }

  /* Animation utilities */
  .pulse {
    animation: pulse 2s infinite;
  }

  .fade-in-up {
    animation: fadeInUp 0.6s ease-out;
  }

  .slide-in-left {
    animation: slideInLeft 0.5s ease-out;
  }

  .slide-in-right {
    animation: slideInRight 0.5s ease-out;
  }

  .glow-animation {
    animation: glow 2s ease-in-out infinite;
  }

  /* Loading states */
  .loading-shimmer {
    background: linear-gradient(90deg,
        rgba(var(--v-theme-surface), 0.5) 25%,
        rgba(var(--v-theme-surface-bright), 0.8) 50%,
        rgba(var(--v-theme-surface), 0.5) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
  }

  @keyframes shimmer {
    0% {
      background-position: 200% 0;
    }

    100% {
      background-position: -200% 0;
    }
  }

  /* Responsive design utilities */
  .container-fluid {
    max-width: 1920px;
    margin: 0 auto;
    padding-left: clamp(16px, 3vw, 32px);
    padding-right: clamp(16px, 3vw, 32px);
  }

  /* Mobile navigation improvements */
  @media (max-width: 600px) {
    .v-navigation-drawer {
      transform: translateX(-100%) !important;
    }

    .v-navigation-drawer--active {
      transform: translateX(0) !important;
    }
  }

  /* Accessibility improvements */
  @media (prefers-reduced-motion: reduce) {

    .pulse,
    .fade-in-up,
    .slide-in-left,
    .slide-in-right,
    .glow-animation,
    .loading-shimmer {
      animation: none !important;
    }

    .v-card,
    .v-btn {
      transition: none !important;
    }
  }

  /* High contrast mode support */
  @media (prefers-contrast: high) {

    .glass-morphism,
    .glass-morphism-light {
      background: rgb(var(--v-theme-surface)) !important;
      border-width: 2px !important;
    }

    .v-card {
      border: 2px solid rgba(var(--v-border-color), 0.5) !important;
    }
  }

  /* Print styles */
  @media print {

    .v-navigation-drawer,
    .v-app-bar,
    .v-footer,
    .v-btn,
    .v-overlay {
      display: none !important;
    }

    .v-main {
      padding: 0 !important;
    }

    .v-card {
      box-shadow: none !important;
      border: 1px solid #ccc !important;
    }
  }
</style>
