<template>
  <div class="enhanced-sidebar">
    <!-- Device Selection Panel -->
    <v-card class="device-selector mb-4" variant="elevated">
      <v-card-title class="d-flex align-center justify-space-between">
        <span class="text-h6">Devices</span>
        <v-chip size="small" color="primary" variant="flat">
          {{ appStore.onlineDevices.length }}/{{ appStore.devices.length }}
        </v-chip>
      </v-card-title>

      <v-card-text class="pa-0">
        <!-- Search and Filter -->
        <div class="pa-4 pb-2">
          <v-text-field
            v-model="searchQuery"
            density="compact"
            hide-details
            placeholder="Search devices..."
            prepend-inner-icon="mdi-magnify"
            variant="outlined"
            clearable
          />

          <div class="mt-2 d-flex ga-2">
            <v-chip-group v-model="statusFilter" mandatory>
              <v-chip size="small" value="all" variant="outlined">All</v-chip>
              <v-chip size="small" value="online" color="success" variant="outlined">Online</v-chip>
              <v-chip size="small" value="offline" color="error" variant="outlined">Offline</v-chip>
            </v-chip-group>
          </div>
        </div>

        <!-- Device List -->
        <v-list class="device-list" density="compact">
          <v-list-item
            v-for="device in filteredDevices"
            :key="device.id"
            class="device-item"
            :class="{
              'device-selected': device.id === appStore.selectedDevice,
              'device-offline': device.status === 'offline'
            }"
            @click="selectDevice(device)"
          >
            <template #prepend>
              <v-avatar
                size="32"
                :color="device.status === 'online' ? 'success' : 'error'"
                variant="tonal"
              >
                <v-icon :icon="getDeviceIcon(device.type)" size="16" />
              </v-avatar>
            </template>

            <v-list-item-title class="text-body-2 font-weight-medium">
              {{ device.name }}
            </v-list-item-title>

            <v-list-item-subtitle class="text-caption">
              {{ device.location.name }}
            </v-list-item-subtitle>

            <template #append>
              <div class="device-status-indicators">
                <!-- Battery Level -->
                <v-tooltip location="top">
                  <template #activator="{ props }">
                    <v-progress-circular
                      v-bind="props"
                      :model-value="device.batteryLevel"
                      size="24"
                      width="3"
                      :color="getBatteryColor(device.batteryLevel)"
                      class="me-2"
                    >
                      <span class="text-caption">{{ device.batteryLevel }}</span>
                    </v-progress-circular>
                  </template>
                  <span>Battery: {{ device.batteryLevel }}%</span>
                </v-tooltip>

                <!-- Signal Strength -->
                <v-icon
                  :icon="getSignalIcon(device)"
                  size="16"
                  :color="getSignalColor(device)"
                  class="me-1"
                />

                <!-- Alert Indicator -->
                <v-badge
                  v-if="hasDeviceAlerts(device.id)"
                  color="error"
                  dot
                  location="top end"
                >
                  <v-icon icon="mdi-alert" size="16" color="error" />
                </v-badge>
              </div>
            </template>
          </v-list-item>
        </v-list>
      </v-card-text>

      <v-card-actions class="pa-4">
        <v-btn
          block
          color="primary"
          prepend-icon="mdi-plus"
          variant="outlined"
          @click="addDevice"
        >
          Add Device
        </v-btn>
      </v-card-actions>
    </v-card>

    <!-- Quick Stats -->
    <v-card class="quick-stats mb-4" variant="elevated">
      <v-card-title class="text-h6">Quick Stats</v-card-title>
      <v-card-text>
        <div class="stats-grid">
          <div class="stat-item">
            <v-icon icon="mdi-thermometer" color="orange" class="mb-2" />
            <div class="stat-value">{{ averageTemp }}°C</div>
            <div class="stat-label">Avg Temp</div>
          </div>

          <div class="stat-item">
            <v-icon icon="mdi-water-percent" color="blue" class="mb-2" />
            <div class="stat-value">{{ averageHumidity }}%</div>
            <div class="stat-label">Avg Humidity</div>
          </div>

          <div class="stat-item">
            <v-icon icon="mdi-molecule-co2" color="green" class="mb-2" />
            <div class="stat-value">{{ averageCO2 }}</div>
            <div class="stat-label">Avg CO2</div>
          </div>

          <div class="stat-item">
            <v-icon icon="mdi-air-filter" :color="getAQIColor(appStore.averageAQI)" class="mb-2" />
            <div class="stat-value">{{ appStore.averageAQI }}</div>
            <div class="stat-label">Avg AQI</div>
          </div>
        </div>
      </v-card-text>
    </v-card>

    <!-- Recent Alerts -->
    <v-card class="recent-alerts" variant="elevated">
      <v-card-title class="d-flex align-center justify-space-between">
        <span class="text-h6">Recent Alerts</span>
        <v-chip
          v-if="appStore.activeAlerts.length > 0"
          size="small"
          color="error"
          variant="flat"
        >
          {{ appStore.activeAlerts.length }}
        </v-chip>
      </v-card-title>

      <v-card-text class="pa-0">
        <v-list v-if="appStore.activeAlerts.length > 0" density="compact">
          <v-list-item
            v-for="alert in recentAlerts"
            :key="alert.id"
            class="alert-item"
          >
            <template #prepend>
              <v-avatar
                size="32"
                :color="getSeverityColor(alert.severity)"
                variant="flat"
              >
                <v-icon :icon="getSeverityIcon(alert.severity)" size="16" />
              </v-avatar>
            </template>

            <v-list-item-title class="text-body-2">
              {{ alert.deviceName }}
            </v-list-item-title>

            <v-list-item-subtitle class="text-caption">
              {{ alert.message }}
            </v-list-item-subtitle>

            <template #append>
              <div class="alert-time text-caption text-medium-emphasis">
                {{ formatRelativeTime(alert.timestamp) }}
              </div>
            </template>
          </v-list-item>
        </v-list>

        <div v-else class="text-center pa-6">
          <v-icon icon="mdi-check-circle" color="success" size="48" class="mb-3" />
          <div class="text-body-2 text-medium-emphasis">No active alerts</div>
        </div>
      </v-card-text>

      <v-card-actions v-if="appStore.activeAlerts.length > 0" class="pa-4">
        <v-btn
          block
          color="primary"
          variant="text"
          to="/alerts"
        >
          View All Alerts
        </v-btn>
      </v-card-actions>
    </v-card>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { useAppStore } from '~/stores/app'

const appStore = useAppStore()

// Reactive state
const searchQuery = ref('')
const statusFilter = ref('all')

// Computed properties
const filteredDevices = computed(() => {
  let devices = [...appStore.devices]

  // Filter by search query
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    devices = devices.filter(device =>
      device.name.toLowerCase().includes(query) ||
      device.location.name.toLowerCase().includes(query)
    )
  }

  // Filter by status
  if (statusFilter.value !== 'all') {
    devices = devices.filter(device => device.status === statusFilter.value)
  }

  return devices
})

const recentAlerts = computed(() => {
  return appStore.activeAlerts.slice(0, 5)
})

const averageTemp = computed(() => {
  const values = Array.from(appStore.sensorData.values())
  if (values.length === 0) return 0
  return Math.round(values.reduce((sum, data) => sum + data.measurements.temperature, 0) / values.length)
})

const averageHumidity = computed(() => {
  const values = Array.from(appStore.sensorData.values())
  if (values.length === 0) return 0
  return Math.round(values.reduce((sum, data) => sum + data.measurements.humidity, 0) / values.length)
})

const averageCO2 = computed(() => {
  const values = Array.from(appStore.sensorData.values())
  if (values.length === 0) return 0
  return Math.round(values.reduce((sum, data) => sum + data.measurements.co2, 0) / values.length)
})

// Methods
const selectDevice = (device: any) => {
  appStore.selectDevice(device.id)
}

const getDeviceIcon = (type: string) => {
  const icons = {
    sensor: 'mdi-thermometer',
    gateway: 'mdi-router-wireless',
    actuator: 'mdi-toggle-switch',
    camera: 'mdi-camera'
  }
  return icons[type as keyof typeof icons] || 'mdi-devices'
}

const getBatteryColor = (level: number) => {
  if (level > 60) return 'success'
  if (level > 30) return 'warning'
  return 'error'
}

const getSignalIcon = (device: any) => {
  const signal = device.signalStrength || 80 // Mock signal strength
  if (signal > 80) return 'mdi-wifi-strength-4'
  if (signal > 60) return 'mdi-wifi-strength-3'
  if (signal > 40) return 'mdi-wifi-strength-2'
  return 'mdi-wifi-strength-1'
}

const getSignalColor = (device: any) => {
  if (device.status === 'offline') return 'error'
  const signal = device.signalStrength || 80
  if (signal > 60) return 'success'
  if (signal > 30) return 'warning'
  return 'error'
}

const hasDeviceAlerts = (deviceId: string) => {
  return appStore.activeAlerts.some(alert => alert.deviceId === deviceId)
}

const getSeverityColor = (severity: string) => {
  const colors = {
    critical: 'error',
    warning: 'warning',
    error: 'error',
    info: 'info'
  }
  return colors[severity as keyof typeof colors] || 'grey'
}

const getSeverityIcon = (severity: string) => {
  const icons = {
    critical: 'mdi-alert-circle',
    warning: 'mdi-alert',
    error: 'mdi-close-circle',
    info: 'mdi-information'
  }
  return icons[severity as keyof typeof icons] || 'mdi-alert'
}

const getAQIColor = (aqi: number) => {
  if (aqi <= 50) return 'success'
  if (aqi <= 100) return 'warning'
  if (aqi <= 150) return 'orange'
  return 'error'
}

const formatRelativeTime = (timestamp: string) => {
  const now = new Date()
  const time = new Date(timestamp)
  const diffMs = now.getTime() - time.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))

  if (diffMins < 1) return 'Now'
  if (diffMins < 60) return `${diffMins}m`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h`
  return `${Math.floor(diffHours / 24)}d`
}

const addDevice = () => {
  console.log('Add device functionality')
  // Implement add device dialog
}
</script>

<style scoped>
.enhanced-sidebar {
  padding: 16px;
  height: 100vh;
  overflow-y: auto;
}

.device-selector {
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-md);
}

.device-list {
  max-height: 300px;
  overflow-y: auto;
}

.device-item {
  margin: 0 16px 8px;
  border-radius: var(--border-radius-md);
  border: 1px solid rgba(var(--v-border-color), 0.1);
  transition: var(--transition-default);
  cursor: pointer;
}

.device-item:hover {
  background: rgba(var(--v-theme-primary), 0.05);
  border-color: rgba(var(--v-theme-primary), 0.2);
  transform: translateX(4px);
}

.device-item.device-selected {
  background: rgba(var(--v-theme-primary), 0.1);
  border-color: rgba(var(--v-theme-primary), 0.4);
}

.device-item.device-offline {
  opacity: 0.6;
}

.device-status-indicators {
  display: flex;
  align-items: center;
  gap: 4px;
}

.quick-stats {
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-md);
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.stat-item {
  text-align: center;
  padding: 12px;
  border-radius: var(--border-radius-md);
  background: rgba(var(--v-theme-surface), 0.5);
  border: 1px solid rgba(var(--v-border-color), 0.1);
  transition: var(--transition-default);
}

.stat-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-sm);
}

.stat-value {
  font-size: 1.25rem;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
  margin-bottom: 4px;
}

.stat-label {
  font-size: 0.75rem;
  color: rgb(var(--v-theme-on-surface-variant));
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.recent-alerts {
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-md);
}

.alert-item {
  margin: 0 16px 8px;
  padding: 12px;
  border-radius: var(--border-radius-md);
  border: 1px solid rgba(var(--v-border-color), 0.1);
  transition: var(--transition-default);
}

.alert-item:hover {
  background: rgba(var(--v-theme-surface), 0.5);
  transform: translateX(4px);
}

.alert-time {
  font-size: 0.7rem;
  white-space: nowrap;
}

/* Scrollbar styling */
.device-list::-webkit-scrollbar,
.enhanced-sidebar::-webkit-scrollbar {
  width: 6px;
}

.device-list::-webkit-scrollbar-track,
.enhanced-sidebar::-webkit-scrollbar-track {
  background: rgba(var(--v-theme-surface-variant), 0.1);
  border-radius: 3px;
}

.device-list::-webkit-scrollbar-thumb,
.enhanced-sidebar::-webkit-scrollbar-thumb {
  background: rgba(var(--v-theme-primary), 0.3);
  border-radius: 3px;
}

.device-list::-webkit-scrollbar-thumb:hover,
.enhanced-sidebar::-webkit-scrollbar-thumb:hover {
  background: rgba(var(--v-theme-primary), 0.5);
}

/* Mobile responsiveness */
@media (max-width: 768px) {
  .enhanced-sidebar {
    padding: 12px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .device-item,
  .alert-item {
    margin: 0 12px 6px;
  }
}
</style>
