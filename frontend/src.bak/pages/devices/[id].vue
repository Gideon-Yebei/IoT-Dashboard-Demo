<template>
  <div class="device-detail-page">
    <!-- Loading State -->
    <div v-if="loading" class="loading-container">
      <v-progress-circular indeterminate color="primary" size="64" />
      <p class="text-h6 mt-4">Loading device details...</p>
    </div>

    <!-- Device Not Found -->
    <div v-else-if="!device" class="not-found-container">
      <v-icon size="64" color="error">mdi-device-off</v-icon>
      <h2 class="text-h4 mt-4">Device Not Found</h2>
      <p class="text-body-1 text-medium-emphasis mt-2">
        The device with ID "{{ deviceId }}" could not be found.
      </p>
      <v-btn color="primary" to="/devices" class="mt-4">
        <v-icon start>mdi-arrow-left</v-icon>
        Back to Devices
      </v-btn>
    </div>

    <!-- Device Details -->
    <div v-else>
      <!-- Header -->
      <v-row class="align-center mb-6">
        <v-col>
          <div class="d-flex align-center">
            <v-btn
              icon
              variant="text"
              @click="$router.back()"
              class="me-4"
            >
              <v-icon>mdi-arrow-left</v-icon>
            </v-btn>

            <div>
              <h2 class="text-h4 font-weight-bold">{{ device.name }}</h2>
              <p class="text-subtitle-1 text-medium-emphasis mt-1">
                {{ device.location.name }} • {{ device.type.replace('_', ' ') }}
              </p>
            </div>
          </div>
        </v-col>

        <v-col cols="auto">
          <div class="d-flex ga-2">
            <v-chip
              :color="device.isOnline ? 'success' : 'error'"
              variant="elevated"
            >
              <v-icon start size="12">
                {{ device.isOnline ? 'mdi-check-circle' : 'mdi-alert-circle' }}
              </v-icon>
              {{ device.isOnline ? 'Online' : 'Offline' }}
            </v-chip>

            <v-btn
              variant="outlined"
              @click="refreshDevice"
              :loading="refreshing"
            >
              <v-icon start>mdi-refresh</v-icon>
              Refresh
            </v-btn>

            <v-btn
              color="primary"
              @click="configureDevice"
            >
              <v-icon start>mdi-cog</v-icon>
              Configure
            </v-btn>
          </div>
        </v-col>
      </v-row>

      <!-- Quick Stats -->
      <v-row class="mb-6">
        <v-col
          v-for="stat in deviceStats"
          :key="stat.title"
          cols="12"
          sm="6"
          md="3"
        >
          <v-card class="stat-card">
            <v-card-text class="text-center">
              <v-avatar
                :color="stat.color"
                size="48"
                class="mb-3"
              >
                <v-icon color="white" size="24">{{ stat.icon }}</v-icon>
              </v-avatar>

              <h3 class="text-h5 mb-1">{{ stat.value }}</h3>
              <p class="text-body-2 text-medium-emphasis mb-0">{{ stat.title }}</p>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <!-- Main Content -->
      <v-row>
        <!-- Left Column -->
        <v-col cols="12" lg="8">
          <!-- Current Readings -->
          <v-card class="mb-6">
            <v-card-title>Current Readings</v-card-title>

            <v-card-text>
              <v-row>
                <v-col
                  v-for="(reading, key) in currentReadings"
                  :key="key"
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <div class="reading-card">
                    <div class="d-flex align-center justify-space-between mb-2">
                      <span class="text-subtitle-2">{{ formatMetricName(key) }}</span>
                      <v-chip
                        :color="getReadingStatus(key, reading.value).color"
                        size="x-small"
                        variant="elevated"
                      >
                        {{ getReadingStatus(key, reading.value).status }}
                      </v-chip>
                    </div>

                    <div class="text-h4 mb-1">
                      {{ reading.value.toFixed(1) }}
                      <span class="text-body-2 text-medium-emphasis">{{ reading.unit }}</span>
                    </div>

                    <div class="text-caption text-medium-emphasis">
                      Updated {{ formatTimestamp(reading.timestamp) }}
                    </div>
                  </div>
                </v-col>
              </v-row>
            </v-card-text>
          </v-card>

          <!-- Historical Charts -->
          <v-card class="mb-6">
            <v-card-title class="d-flex align-center justify-space-between">
              <span>Historical Data</span>

              <div class="d-flex align-center ga-2">
                <v-select
                  v-model="selectedMetric"
                  :items="metricOptions"
                  variant="outlined"
                  density="compact"
                  hide-details
                  style="min-width: 150px"
                />

                <v-select
                  v-model="selectedTimeRange"
                  :items="timeRangeOptions"
                  variant="outlined"
                  density="compact"
                  hide-details
                  style="min-width: 120px"
                />
              </div>
            </v-card-title>

            <v-card-text>
              <HistoricalChart
                :device-id="deviceId"
                :metric="selectedMetric"
                :height="400"
                @data-point-click="onDataPointClick"
              />
            </v-card-text>
          </v-card>

          <!-- Recent Alerts -->
          <v-card>
            <v-card-title class="d-flex align-center justify-space-between">
              <span>Recent Alerts</span>

              <v-btn
                variant="outlined"
                size="small"
                to="/alerts"
              >
                View All
              </v-btn>
            </v-card-title>

            <v-card-text>
              <div v-if="deviceAlerts.length === 0" class="text-center py-4">
                <v-icon size="48" color="success">mdi-check-circle</v-icon>
                <p class="text-body-1 text-medium-emphasis mt-2">No recent alerts</p>
              </div>

              <div v-else>
                <div
                  v-for="alert in deviceAlerts"
                  :key="alert.id"
                  class="alert-item d-flex align-center mb-3 pa-3"
                  style="border-radius: 8px; border: 1px solid rgba(var(--v-border-color), 0.12);"
                  :class="`alert-${alert.severity}`"
                >
                  <v-avatar
                    :color="getSeverityColor(alert.severity)"
                    size="32"
                    class="me-3"
                  >
                    <v-icon color="white" size="16">{{ getSeverityIcon(alert.severity) }}</v-icon>
                  </v-avatar>

                  <div class="flex-grow-1">
                    <h4 class="text-subtitle-2 mb-1">{{ alert.title }}</h4>
                    <p class="text-body-2 text-medium-emphasis mb-1">{{ alert.message }}</p>
                    <div class="text-caption text-medium-emphasis">
                      {{ formatTimestamp(alert.timestamp) }}
                    </div>
                  </div>

                  <v-chip
                    :color="getSeverityColor(alert.severity)"
                    size="small"
                    variant="elevated"
                  >
                    {{ alert.severity.toUpperCase() }}
                  </v-chip>
                </div>
              </div>
            </v-card-text>
          </v-card>
        </v-col>

        <!-- Right Column -->
        <v-col cols="12" lg="4">
          <!-- Device Information -->
          <v-card class="mb-6">
            <v-card-title>Device Information</v-card-title>

            <v-card-text>
              <div class="device-info">
                <div class="info-group mb-4">
                  <h4 class="text-subtitle-2 mb-2">Basic Information</h4>

                  <div class="info-item">
                    <span>Device ID:</span>
                    <span>{{ device.id }}</span>
                  </div>

                  <div class="info-item">
                    <span>Type:</span>
                    <span>{{ device.type.replace('_', ' ') }}</span>
                  </div>

                  <div class="info-item">
                    <span>Model:</span>
                    <span>{{ device.model || 'N/A' }}</span>
                  </div>

                  <div class="info-item">
                    <span>Firmware:</span>
                    <span>{{ device.firmware || 'N/A' }}</span>
                  </div>
                </div>

                <div class="info-group mb-4">
                  <h4 class="text-subtitle-2 mb-2">Location</h4>

                  <div class="info-item">
                    <span>Name:</span>
                    <span>{{ device.location.name }}</span>
                  </div>

                  <div class="info-item">
                    <span>Building:</span>
                    <span>{{ device.location.building || 'N/A' }}</span>
                  </div>

                  <div class="info-item">
                    <span>Floor:</span>
                    <span>{{ device.location.floor || 'N/A' }}</span>
                  </div>

                  <div class="info-item">
                    <span>Coordinates:</span>
                    <span>
                      {{ device.location.coordinates ?
                        `${device.location.coordinates.lat}, ${device.location.coordinates.lng}` :
                        'N/A' }}
                    </span>
                  </div>
                </div>

                <div class="info-group">
                  <h4 class="text-subtitle-2 mb-2">Network</h4>

                  <div class="info-item">
                    <span>IP Address:</span>
                    <span>{{ device.network?.ipAddress || 'N/A' }}</span>
                  </div>

                  <div class="info-item">
                    <span>MAC Address:</span>
                    <span>{{ device.network?.macAddress || 'N/A' }}</span>
                  </div>

                  <div class="info-item">
                    <span>Signal Strength:</span>
                    <span>{{ device.network?.signalStrength || 'N/A' }}</span>
                  </div>
                </div>
              </div>
            </v-card-text>
          </v-card>

          <!-- Battery Status -->
          <v-card v-if="device.battery" class="mb-6">
            <v-card-title>Battery Status</v-card-title>

            <v-card-text>
              <div class="battery-info text-center">
                <v-progress-circular
                  :model-value="device.battery.level"
                  :color="getBatteryColor(device.battery.level)"
                  :size="80"
                  :width="8"
                  class="mb-3"
                >
                  <span class="text-h6 font-weight-bold">{{ device.battery.level }}%</span>
                </v-progress-circular>

                <div class="battery-details">
                  <div class="text-body-2 mb-1">
                    <strong>Status:</strong> {{ device.battery.status }}
                  </div>

                  <div class="text-body-2 mb-1">
                    <strong>Voltage:</strong> {{ device.battery.voltage }}V
                  </div>

                  <div class="text-body-2">
                    <strong>Last Charged:</strong> {{ formatTimestamp(device.battery.lastCharged) }}
                  </div>
                </div>
              </div>
            </v-card-text>
          </v-card>

          <!-- Quick Actions -->
          <v-card>
            <v-card-title>Quick Actions</v-card-title>

            <v-card-text>
              <div class="d-flex flex-column ga-2">
                <v-btn
                  variant="outlined"
                  block
                  @click="calibrateDevice"
                >
                  <v-icon start>mdi-tune</v-icon>
                  Calibrate Sensors
                </v-btn>

                <v-btn
                  variant="outlined"
                  block
                  @click="restartDevice"
                >
                  <v-icon start>mdi-restart</v-icon>
                  Restart Device
                </v-btn>

                <v-btn
                  variant="outlined"
                  block
                  @click="downloadLogs"
                >
                  <v-icon start>mdi-download</v-icon>
                  Download Logs
                </v-btn>

                <v-btn
                  variant="outlined"
                  block
                  color="error"
                  @click="removeDevice"
                >
                  <v-icon start>mdi-delete</v-icon>
                  Remove Device
                </v-btn>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useDeviceStore } from '@/stores/devices'
import { useAlertStore } from '@/stores/alerts'
import { formatDistanceToNow } from 'date-fns'
import HistoricalChart from '@/components/charts/HistoricalChart.vue'

// Route
const route = useRoute()
const deviceId = route.params.id as string

// Stores
const deviceStore = useDeviceStore()
const alertStore = useAlertStore()

// Local state
const loading = ref(true)
const refreshing = ref(false)
const selectedMetric = ref('aqi')
const selectedTimeRange = ref('24h')

// Options
const metricOptions = [
  { title: 'Air Quality Index', value: 'aqi' },
  { title: 'Temperature', value: 'temperature' },
  { title: 'Humidity', value: 'humidity' },
  { title: 'PM2.5', value: 'pm25' },
  { title: 'PM10', value: 'pm10' },
  { title: 'CO2', value: 'co2' }
]

const timeRangeOptions = [
  { title: 'Last 6 Hours', value: '6h' },
  { title: 'Last 24 Hours', value: '24h' },
  { title: 'Last 7 Days', value: '7d' },
  { title: 'Last 30 Days', value: '30d' }
]

// Computed properties
const device = computed(() =>
  deviceStore.devices.find(d => d.id === deviceId)
)

const currentReadings = computed(() => {
  if (!device.value) return {}

  const reading = deviceStore.getLatestReading(device.value.id)
  if (!reading?.measurements) return {}

  const units = {
    aqi: '',
    temperature: '°C',
    humidity: '%',
    pm25: 'µg/m³',
    pm10: 'µg/m³',
    co2: 'ppm'
  }

  return Object.entries(reading.measurements).reduce((acc, [key, value]) => {
    acc[key] = {
      value: value as number,
      unit: units[key as keyof typeof units] || '',
      timestamp: reading.timestamp
    }
    return acc
  }, {} as Record<string, { value: number; unit: string; timestamp: string }>)
})

const deviceStats = computed(() => {
  if (!device.value) return []

  const alerts = alertStore.getActiveAlertsForDevice(device.value.id)
  const readings = Object.keys(currentReadings.value).length

  return [
    {
      title: 'Battery Level',
      value: device.value.battery?.level ? `${device.value.battery.level}%` : 'N/A',
      icon: 'mdi-battery',
      color: device.value.battery ? getBatteryColor(device.value.battery.level) : 'grey'
    },
    {
      title: 'Active Alerts',
      value: alerts.length.toString(),
      icon: 'mdi-alert',
      color: alerts.length > 0 ? 'error' : 'success'
    },
    {
      title: 'Data Points',
      value: readings.toString(),
      icon: 'mdi-chart-line',
      color: 'info'
    },
    {
      title: 'Uptime',
      value: device.value.isOnline ? '99.9%' : '0%',
      icon: 'mdi-clock',
      color: device.value.isOnline ? 'success' : 'error'
    }
  ]
})

const deviceAlerts = computed(() =>
  alertStore.getActiveAlertsForDevice(deviceId).slice(0, 5)
)

// Methods
const formatMetricName = (key: string) => {
  const names = {
    aqi: 'Air Quality Index',
    temperature: 'Temperature',
    humidity: 'Humidity',
    pm25: 'PM2.5',
    pm10: 'PM10',
    co2: 'CO2'
  }
  return names[key as keyof typeof names] || key.toUpperCase()
}

const formatTimestamp = (timestamp: string) => {
  return formatDistanceToNow(new Date(timestamp), { addSuffix: true })
}

const getReadingStatus = (metric: string, value: number) => {
  // Define thresholds for different metrics
  const thresholds = {
    aqi: { good: 50, moderate: 100, poor: 150 },
    temperature: { good: 25, moderate: 30, poor: 35 },
    humidity: { good: 60, moderate: 80, poor: 90 },
    pm25: { good: 15, moderate: 35, poor: 55 },
    co2: { good: 800, moderate: 1200, poor: 1600 }
  }

  const threshold = thresholds[metric as keyof typeof thresholds]
  if (!threshold) return { status: 'Unknown', color: 'grey' }

  if (value <= threshold.good) return { status: 'Good', color: 'success' }
  if (value <= threshold.moderate) return { status: 'Moderate', color: 'warning' }
  if (value <= threshold.poor) return { status: 'Poor', color: 'error' }
  return { status: 'Hazardous', color: 'error' }
}

const getBatteryColor = (level: number) => {
  if (level > 60) return 'success'
  if (level > 30) return 'warning'
  return 'error'
}

const getSeverityColor = (severity: string) => {
  const colors = {
    critical: 'error',
    error: 'error',
    warning: 'warning',
    info: 'info'
  }
  return colors[severity as keyof typeof colors] || 'grey'
}

const getSeverityIcon = (severity: string) => {
  const icons = {
    critical: 'mdi-alert-circle',
    error: 'mdi-alert',
    warning: 'mdi-alert-outline',
    info: 'mdi-information'
  }
  return icons[severity as keyof typeof icons] || 'mdi-bell'
}

const refreshDevice = async () => {
  refreshing.value = true

  try {
    await deviceStore.fetchDevices()
    await alertStore.fetchAlerts()
  } catch (error) {
    console.error('Failed to refresh device:', error)
  } finally {
    refreshing.value = false
  }
}

const configureDevice = () => {
  console.log('Configure device:', deviceId)
}

const calibrateDevice = () => {
  console.log('Calibrate device:', deviceId)
}

const restartDevice = () => {
  console.log('Restart device:', deviceId)
}

const downloadLogs = () => {
  console.log('Download logs for device:', deviceId)
}

const removeDevice = () => {
  console.log('Remove device:', deviceId)
}

const onDataPointClick = (data: any) => {
  console.log('Data point clicked:', data)
}

// Lifecycle
onMounted(async () => {
  try {
    if (deviceStore.devices.length === 0) {
      await deviceStore.fetchDevices()
    }

    if (alertStore.alerts.length === 0) {
      await alertStore.fetchAlerts()
    }
  } catch (error) {
    console.error('Failed to load device details:', error)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.device-detail-page {
  padding: 24px;
}

.loading-container,
.not-found-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
}

.stat-card {
  height: 100%;
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.reading-card {
  padding: 16px;
  border-radius: 8px;
  background: rgba(var(--v-theme-surface), 0.5);
  border: 1px solid rgba(var(--v-border-color), 0.12);
  height: 100%;
}

.device-info .info-group {
  border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
  padding-bottom: 16px;
}

.device-info .info-group:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.device-info .info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.08);
}

.device-info .info-item:last-child {
  border-bottom: none;
}

.alert-item.alert-critical {
  border-left: 4px solid rgb(var(--v-theme-error));
}

.alert-item.alert-warning {
  border-left: 4px solid rgb(var(--v-theme-warning));
}

.alert-item.alert-info {
  border-left: 4px solid rgb(var(--v-theme-info));
}

.battery-info {
  /* Battery info styling */
}

/* Responsive design */
@media (max-width: 960px) {
  .device-detail-page {
    padding: 16px;
  }
}
</style>
