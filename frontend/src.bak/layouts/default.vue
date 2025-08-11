<template>
  <v-app>
    <!-- Navigation Drawer -->
    <v-navigation-drawer v-model="navigationStore.drawer" :permanent="!mobile" :temporary="mobile" app clipped
      class="dashboard-nav">
      <v-list nav dense>
        <!-- Dashboard Logo/Brand -->
        <v-list-item class="brand-section pa-4">
          <template #prepend>
            <v-icon size="32" color="primary">mdi-monitor-dashboard</v-icon>
          </template>

          <v-list-item-title class="font-weight-bold text-h6">
            IoT Dashboard
          </v-list-item-title>
          <v-list-item-subtitle class="text-caption">
            NodeWave Analytics
          </v-list-item-subtitle>
        </v-list-item>

        <v-divider class="mb-2" />

        <!-- System Status Card -->
        <v-card class="ma-3 mb-4" variant="tonal" color="primary">
          <v-card-text class="pa-3">
            <div class="d-flex align-center mb-2">
              <v-icon size="20" class="me-2">mdi-information</v-icon>
              <span class="text-subtitle2">System Status</span>
            </div>
            <div class="d-flex justify-space-between text-caption">
              <span>Online Devices</span>
              <v-chip size="x-small" color="success">
                {{ systemStore.onlineDevices }}/{{ systemStore.totalDevices }}
              </v-chip>
            </div>
            <div class="d-flex justify-space-between text-caption mt-1">
              <span>Active Alerts</span>
              <v-chip size="x-small" :color="systemStore.activeAlerts > 0 ? 'warning' : 'success'">
                {{ systemStore.activeAlerts }}
              </v-chip>
            </div>
          </v-card-text>
        </v-card>

        <!-- Navigation Items -->
        <v-list-item v-for="item in navigationItems" :key="item.to" :to="item.to" :prepend-icon="item.icon"
          :title="item.title" :subtitle="item.subtitle" exact class="nav-item" />

        <v-divider class="my-2" />

        <!-- Settings & Tools -->
        <v-list-subheader class="text-overline">Tools & Settings</v-list-subheader>

        <v-list-item v-for="tool in toolItems" :key="tool.to" :to="tool.to" :prepend-icon="tool.icon"
          :title="tool.title" class="nav-item" />
      </v-list>

      <!-- Theme Toggle at Bottom -->
      <template #append>
        <v-divider />
        <v-list-item @click="toggleTheme" class="nav-item">
          <template #prepend>
            <v-icon>{{ themeStore.isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}</v-icon>
          </template>
          <v-list-item-title>
            {{ themeStore.isDark ? 'Light Mode' : 'Dark Mode' }}
          </v-list-item-title>
        </v-list-item>
      </template>
    </v-navigation-drawer>

    <!-- App Bar -->
    <v-app-bar app clipped-left density="compact" class="dashboard-appbar">
      <v-app-bar-nav-icon v-if="mobile" @click="navigationStore.toggleDrawer()" />

      <v-toolbar-title class="d-flex align-center">
        <span class="font-weight-light">{{ currentPageTitle }}</span>
        <v-chip v-if="systemStore.connectionStatus !== 'connected'" class="ml-3" size="small"
          :color="systemStore.connectionStatus === 'connecting' ? 'warning' : 'error'" variant="flat">
          <v-icon start size="16">
            {{ systemStore.connectionStatus === 'connecting' ? 'mdi-loading mdi-spin' : 'mdi-wifi-off' }}
          </v-icon>
          {{ systemStore.connectionStatus === 'connecting' ? 'Connecting...' : 'Offline' }}
        </v-chip>
      </v-toolbar-title>

      <v-spacer />

      <!-- Global Actions -->
      <div class="d-flex align-center">
        <!-- Real-time Data Toggle -->
        <v-btn icon variant="text" @click="systemStore.toggleRealTimeData()"
          :color="systemStore.realTimeEnabled ? 'primary' : 'default'">
          <v-icon>{{ systemStore.realTimeEnabled ? 'mdi-play' : 'mdi-pause' }}</v-icon>
          <v-tooltip activator="parent" location="bottom">
            {{ systemStore.realTimeEnabled ? 'Pause' : 'Resume' }} Real-time Data
          </v-tooltip>
        </v-btn>

        <!-- Notifications -->
        <v-btn icon variant="text" @click="notificationStore.togglePanel()">
          <v-badge :content="notificationStore.unreadCount" :model-value="notificationStore.unreadCount > 0"
            color="error">
            <v-icon>mdi-bell</v-icon>
          </v-badge>
          <v-tooltip activator="parent" location="bottom">
            Notifications
          </v-tooltip>
        </v-btn>

        <!-- Fullscreen Toggle -->
        <v-btn icon variant="text" @click="toggleFullscreen">
          <v-icon>{{ isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen' }}</v-icon>
          <v-tooltip activator="parent" location="bottom">
            Toggle Fullscreen
          </v-tooltip>
        </v-btn>

        <!-- User Menu -->
        <v-menu>
          <template #activator="{ props }">
            <v-btn icon variant="text" v-bind="props">
              <v-avatar size="32">
                <v-icon>mdi-account</v-icon>
              </v-avatar>
            </v-btn>
          </template>
          <v-list>
            <v-list-item>
              <v-list-item-title>Admin User</v-list-item-title>
              <v-list-item-subtitle>admin@nodewave.com</v-list-item-subtitle>
            </v-list-item>
            <v-divider />
            <v-list-item prepend-icon="mdi-cog" title="Settings" to="/settings" />
            <v-list-item prepend-icon="mdi-help-circle" title="Help" @click="showHelp = true" />
            <v-list-item prepend-icon="mdi-logout" title="Logout" @click="logout" />
          </v-list>
        </v-menu>
      </div>
    </v-app-bar>

    <!-- Main Content -->
    <v-main class="dashboard-main">
      <router-view />
    </v-main>

    <!-- Notification Panel -->
    <v-navigation-drawer v-model="notificationStore.panelOpen" location="right" temporary width="400"
      class="notification-panel">
      <NotificationPanel />
    </v-navigation-drawer>

    <!-- Help Dialog -->
    <v-dialog v-model="showHelp" max-width="600">
      <HelpDialog @close="showHelp = false" />
    </v-dialog>

    <!-- Global Loading Overlay -->
    <v-overlay v-model="systemStore.globalLoading" class="align-center justify-center" persistent>
      <v-progress-circular indeterminate size="64" color="primary" />
      <div class="text-h6 mt-4">{{ systemStore.loadingMessage }}</div>
    </v-overlay>
  </v-app>
</template>

<script lang="ts" setup>
  import { computed, ref, onMounted, onUnmounted } from 'vue'
  import { useRoute } from 'vue-router'
  import { useDisplay } from 'vuetify'
  import { useNavigationStore } from '../stores/navigation'
  import { useSystemStore } from '../stores/system'
  import { useThemeStore } from '../stores/theme'
  import { useNotificationStore } from '../stores/notifications'
  import NotificationPanel from '../components/NotificationPanel.vue'
  import HelpDialog from '../components/HelpDialog.vue'

  // Stores
  const navigationStore = useNavigationStore()
  const systemStore = useSystemStore()
  const themeStore = useThemeStore()
  const notificationStore = useNotificationStore()

  // Router and display
  const route = useRoute()
  const { mobile } = useDisplay()

  // Local state
  const showHelp = ref(false)
  const isFullscreen = ref(false)

  // Navigation configuration
  const navigationItems = [
    {
      to: '/',
      icon: 'mdi-view-dashboard',
      title: 'Overview',
      subtitle: 'Main dashboard'
    },
    {
      to: '/devices',
      icon: 'mdi-devices',
      title: 'Devices',
      subtitle: 'Device management'
    },
    {
      to: '/analytics',
      icon: 'mdi-chart-line',
      title: 'Analytics',
      subtitle: 'Data analysis'
    },
    {
      to: '/alerts',
      icon: 'mdi-alert',
      title: 'Alerts',
      subtitle: 'Alert management'
    },
    {
      to: '/maps',
      icon: 'mdi-map',
      title: 'Maps',
      subtitle: 'Location view'
    },
    {
      to: '/reports',
      icon: 'mdi-file-chart',
      title: 'Reports',
      subtitle: 'Data reports'
    }
  ]

  const toolItems = [
    {
      to: '/settings',
      icon: 'mdi-cog',
      title: 'Settings'
    },
    {
      to: '/api-docs',
      icon: 'mdi-api',
      title: 'API Documentation'
    },
    {
      to: '/system-health',
      icon: 'mdi-heart-pulse',
      title: 'System Health'
    }
  ]

  // Computed properties
  const currentPageTitle = computed(() => {
    const currentItem = navigationItems.find(item => item.to === route.path)
    return currentItem?.title || 'Dashboard'
  })

  // Methods
  const toggleTheme = () => {
    themeStore.toggleTheme()
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      isFullscreen.value = true
    } else {
      document.exitFullscreen()
      isFullscreen.value = false
    }
  }

  const logout = () => {
    // Handle logout logic
    console.log('Logout clicked')
  }

  // Fullscreen event listeners
  const handleFullscreenChange = () => {
    isFullscreen.value = !!document.fullscreenElement
  }

  onMounted(() => {
    // Initialize system connection
    systemStore.initializeConnection()

    // Listen for fullscreen changes
    document.addEventListener('fullscreenchange', handleFullscreenChange)

    // Adjust drawer based on screen size
    if (!mobile.value) {
      navigationStore.drawer = true
    }
  })

  onUnmounted(() => {
    document.removeEventListener('fullscreenchange', handleFullscreenChange)
  })
</script>

<style scoped>
  .dashboard-nav {
    border-right: 1px solid rgba(var(--v-border-color), 0.12);
  }

  .dashboard-appbar {
    border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
  }

  .dashboard-main {
    background: rgb(var(--v-theme-surface-variant));
  }

  .brand-section {
    background: rgba(var(--v-theme-primary), 0.05);
    border-radius: 8px;
    margin: 8px;
  }

  .nav-item {
    margin: 2px 8px;
    border-radius: 8px;
  }

  .nav-item.v-list-item--active {
    background: rgba(var(--v-theme-primary), 0.12);
    color: rgb(var(--v-theme-primary));
  }

  .notification-panel {
    border-left: 1px solid rgba(var(--v-border-color), 0.12);
  }

  @media (max-width: 768px) {
    .dashboard-nav {
      border-right: none;
    }
  }
</style>
