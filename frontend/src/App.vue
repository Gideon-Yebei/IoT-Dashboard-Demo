<template>
  <v-app>
    <!-- Global loading overlay -->
    <v-overlay
      v-model="appStore.loading"
      contained
      class="align-center justify-center"
      persistent
    >
      <div class="text-center">
        <v-progress-circular
          color="primary"
          indeterminate
          size="64"
        ></v-progress-circular>
        <div class="text-h6 mt-4">Loading IoT Dashboard...</div>
      </div>
    </v-overlay>

    <!-- Connection status snackbar -->
    <v-snackbar
      v-model="showConnectionStatus"
      :color="appStore.connected ? 'success' : 'error'"
      :timeout="appStore.connected ? 3000 : -1"
      location="top"
    >
      <v-icon
        :icon="appStore.connected ? 'mdi-wifi' : 'mdi-wifi-off'"
        start
      ></v-icon>
      {{ appStore.connected ? 'Connected to IoT Backend' : 'Disconnected from IoT Backend' }}

      <template v-slot:actions v-if="!appStore.connected">
        <v-btn
          color="white"
          variant="text"
          @click="appStore.connectWebSocket()"
        >
          Retry
        </v-btn>
        <v-btn
          icon="mdi-close"
          @click="showConnectionStatus = false"
        ></v-btn>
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
.v-application {
  font-family: 'Roboto', sans-serif;
}

/* Custom scrollbar for dark theme */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.5);
}

/* Map tooltip styles */
.map-tooltip {
  font-family: 'Roboto', sans-serif;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

/* Smooth transitions for theme changes */
.v-theme--light,
.v-theme--dark {
  transition: background-color 0.3s ease, color 0.3s ease;
}

/* Enhanced card hover effects */
.v-card {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.v-card:hover {
  transform: translateY(-1px);
}

/* Custom pulse animation */
@keyframes pulse {
  0% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.1);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}

.pulse {
  animation: pulse 2s infinite;
}

/* Loading animations */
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

.fade-in-up {
  animation: fadeInUp 0.6s ease-out;
}

/* Responsive utilities */
@media (max-width: 600px) {
  .v-navigation-drawer {
    transform: translateX(-100%) !important;
  }

  .v-navigation-drawer--active {
    transform: translateX(0) !important;
  }
}
</style>
