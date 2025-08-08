<template>
  <v-app>
    <AppNavigation />

    <AppHeader />

    <v-main class="main-content">
      <router-view />
    </v-main>

    <!-- Global snackbar for notifications -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      location="top right"
      :timeout="snackbar.timeout"
      variant="elevated"
    >
      <div class="d-flex align-center">
        <v-icon
          class="me-2"
          :icon="snackbar.icon"
        />
        {{ snackbar.message }}
      </div>

      <template #actions>
        <v-btn
          icon="mdi-close"
          size="small"
          @click="snackbar.show = false"
        />
      </template>
    </v-snackbar>

    <!-- Loading overlay -->
    <v-overlay
      v-model="loading"
      class="align-center justify-center"
      persistent
    >
      <div class="text-center">
        <v-progress-circular
          color="primary"
          indeterminate
          size="64"
        />
        <div class="text-h6 mt-4">Connecting to IoT Backend...</div>
        <div class="text-subtitle-2 text-medium-emphasis">
          Please wait while we establish connection
        </div>
      </div>
    </v-overlay>

    <AppFooter />
  </v-app>
</template>

<script lang="ts" setup>
  import { onMounted, onUnmounted, reactive, ref, watch } from 'vue'
  import { useTheme } from 'vuetify'
  import AppFooter from '~/components/AppFooter.vue'
  import AppHeader from '~/components/AppHeader.vue'
  import AppNavigation from '~/components/AppNavigation.vue'
  import { useAppStore } from '~/stores/app'

  const appStore = useAppStore()
  const theme = useTheme()
  const loading = ref(true)

  const snackbar = reactive({
    show: false,
    message: '',
    color: 'info',
    icon: 'mdi-information',
    timeout: 4000,
  })

  // Watch for theme changes
  watch(() => appStore.darkTheme, isDark => {
    theme.global.name.value = isDark ? 'dark' : 'light'
  })

  // Watch for connection status
  watch(() => appStore.connected, (connected, wasConnected) => {
    if (wasConnected !== undefined) {
      if (connected && !wasConnected) {
        showNotification('Connected to IoT backend', 'success', 'mdi-wifi')
      } else if (!connected && wasConnected) {
        showNotification('Connection lost', 'error', 'mdi-wifi-off')
      }
    }
  })

  // Watch for new alerts
  watch(() => appStore.activeAlerts.length, (newCount, oldCount) => {
    if (oldCount !== undefined && newCount > oldCount) {
      const latestAlert = appStore.activeAlerts[0]
      if (latestAlert) {
        const color = latestAlert.severity === 'critical' ? 'error' : 'warning'
        const icon = latestAlert.severity === 'critical' ? 'mdi-alert-circle' : 'mdi-alert'
        showNotification(
          `${latestAlert.deviceName}: ${latestAlert.message}`,
          color,
          icon,
          6000,
        )
      }
    }
  })

  const showNotification = (message: string, color = 'info', icon = 'mdi-information', timeout = 4000) => {
    snackbar.message = message
    snackbar.color = color
    snackbar.icon = icon
    snackbar.timeout = timeout
    snackbar.show = true
  }

  const initializeApp = async () => {
    try {
      // Set initial theme
      theme.global.name.value = appStore.darkTheme ? 'dark' : 'light'

      // Request notification permission
      await appStore.requestNotificationPermission()

      // Initialize app store
      await appStore.initializeApp()

      // Wait a bit for initial data to load
      await new Promise(resolve => setTimeout(resolve, 1000))
    } catch (error) {
      console.error('Failed to initialize app:', error)
      showNotification('Failed to connect to backend', 'error', 'mdi-alert-circle')
    } finally {
      loading.value = false
    }
  }

  onMounted(() => {
    initializeApp()
  })

  onUnmounted(() => {
    appStore.disconnect()
  })
</script>

<style scoped>
.main-content {
  background: rgb(var(--v-theme-background));
  min-height: 100vh;
}

:deep(.v-application) {
  font-family: 'Roboto', sans-serif;
}

:deep(.v-main) {
  --v-layout-left: 280px !important;
}

:deep(.v-main .v-main__wrap) {
  padding-top: 64px;
}
</style>
