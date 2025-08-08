<template>
  <v-app-bar class="app-header" color="surface" flat :height="64">
    <!-- Menu toggle -->
    <v-btn class="me-2" icon="mdi-menu" variant="text" @click="appStore.toggleSidebar" />

    <!-- Breadcrumb -->
    <div class="d-flex align-center">
      <v-icon class="me-2 text-medium-emphasis" icon="mdi-home" />
      <v-breadcrumbs class="pa-0" density="compact" :items="breadcrumbItems">
        <template #divider>
          <v-icon icon="mdi-chevron-right" size="16" />
        </template>
      </v-breadcrumbs>
    </div>

    <v-spacer />

    <!-- Real-time indicator -->
    <v-chip class="me-3" :color="appStore.connected ? 'success' : 'error'" size="small">
      <v-icon :icon="appStore.connected ? 'mdi-wifi' : 'mdi-wifi-off'" start />
      {{ appStore.connected ? 'Live' : 'Offline' }}
    </v-chip>

    <!-- Current device indicator -->
    <v-chip
      v-if="currentDevice"
      class="me-3"
      color="primary"
      size="small"
      variant="tonal"
    >
      <v-icon icon="mdi-antenna" start />
      {{ currentDevice.name }}
    </v-chip>

    <!-- Time range selector -->
    <v-select
      v-model="appStore.selectedTimeRange"
      class="me-3"
      density="compact"
      hide-details
      :items="timeRangeOptions"
      style="width: 120px"
      variant="outlined"
    />

    <!-- Quick actions -->
    <div class="d-flex align-center">
      <!-- Notifications -->
      <v-menu>
        <template #activator="{ props }">
          <v-btn v-bind="props" class="me-2" icon variant="text">
            <v-badge
              color="error"
              :content="appStore.activeAlerts.length"
              :model-value="appStore.activeAlerts.length > 0"
            >
              <v-icon icon="mdi-bell" />
            </v-badge>
          </v-btn>
        </template>

        <v-card class="notification-card" max-height="500" width="400">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Alerts</span>
            <v-chip
              v-if="appStore.activeAlerts.length > 0"
              color="error"
              size="small"
              :text="appStore.activeAlerts.length.toString()"
            />
          </v-card-title>

          <v-divider />

          <v-card-text class="pa-0" style="max-height: 400px; overflow-y: auto;">
            <v-list v-if="appStore.activeAlerts.length > 0" density="compact">
              <v-list-item v-for="alert in appStore.activeAlerts.slice(0, 10)" :key="alert.id" class="alert-item">
                <template #prepend>
                  <v-icon
                    :color="getSeverityColor(alert.severity)"
                    :icon="getSeverityIcon(alert.severity)"
                    size="20"
                  />
                </template>

                <v-list-item-title class="text-subtitle-2">
                  {{ alert.deviceName }}
                </v-list-item-title>

                <v-list-item-subtitle class="text-caption">
                  {{ alert.message }}
                </v-list-item-subtitle>

                <template #append>
                  <div class="text-right">
                    <div class="text-caption text-medium-emphasis">
                      {{ formatTime(alert.timestamp) }}
                    </div>
                    <v-btn
                      icon="mdi-check"
                      size="x-small"
                      variant="text"
                      @click="appStore.acknowledgeAlert(alert.id)"
                    />
                  </div>
                </template>
              </v-list-item>
            </v-list>

            <div v-else class="text-center pa-6 text-medium-emphasis">
              <v-icon class="mb-2" icon="mdi-check-circle" size="48" />
              <div>No active alerts</div>
            </div>
          </v-card-text>

          <v-divider />

          <v-card-actions>
            <v-spacer />
            <v-btn color="primary" text="View All" to="/alerts" variant="text" />
          </v-card-actions>
        </v-card>
      </v-menu>

      <!-- Export data -->
      <v-btn class="me-2" icon="mdi-download" variant="text" @click="exportData" />

      <!-- Refresh -->
      <v-btn
        class="me-2"
        icon="mdi-refresh"
        :loading="refreshing"
        variant="text"
        @click="refreshData"
      />

      <!-- Settings -->
      <v-btn icon="mdi-cog" variant="text" @click="openSettings" />
    </div>
  </v-app-bar>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue'
  import { useRoute } from 'vue-router'
  import { useAppStore } from '~/stores/app'

  const appStore = useAppStore()
  const route = useRoute()
  const refreshing = ref(false)

  const timeRangeOptions = [
    { title: '15 minutes', value: '15m' },
    { title: '1 hour', value: '1h' },
    { title: '6 hours', value: '6h' },
    { title: '24 hours', value: '24h' },
  ]

  const breadcrumbItems = computed(() => {
    const items = [{ title: 'Dashboard', disabled: false }]

    if (route.path !== '/') {
      const pathSegments = route.path.split('/').filter(Boolean)
      for (const segment of pathSegments) {
        items.push({
          title: segment.charAt(0).toUpperCase() + segment.slice(1),
          disabled: false,
        })
      }
    }

    return items
  })

  const currentDevice = computed(() => {
    return appStore.devices.find(d => d.id === appStore.selectedDevice)
  })

  const getSeverityIcon = (severity: string) => {
    const icons = {
      critical: 'mdi-alert-circle',
      warning: 'mdi-alert',
      error: 'mdi-close-circle',
      info: 'mdi-information',
    }
    return icons[severity as keyof typeof icons] || 'mdi-alert'
  }

  const getSeverityColor = (severity: string) => {
    const colors = {
      critical: 'error',
      warning: 'warning',
      error: 'error',
      info: 'info',
    }
    return colors[severity as keyof typeof colors] || 'grey'
  }

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString()
  }

  const refreshData = async () => {
    refreshing.value = true
    try {
      await appStore.loadInitialData()
    } finally {
      refreshing.value = false
    }
  }

  const exportData = () => {
    // Implement data export functionality
    console.log('Exporting data...')
  }

  const openSettings = () => {
    // Implement settings dialog
    console.log('Opening settings...')
  }
</script>

<style scoped>
	.app-header {
		backdrop-filter: blur(10px);
		border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
	}

	.notification-card {
		box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
	}

	.alert-item {
		border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
	}

	.alert-item:last-child {
		border-bottom: none;
	}
</style>
