<template>
  <div class="modern-dashboard">
    <!-- Dashboard Header -->
    <div class="dashboard-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2">Air Quality Dashboard</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Real-time monitoring of {{ appStore.devices.length }} devices across your facilities
          </p>
        </div>
        
        <div class="d-flex align-center ga-3">
          <v-chip
            :color="appStore.connected ? 'success' : 'error'"
            variant="tonal"
            size="large"
          >
            <v-icon
              :icon="appStore.connected ? 'mdi-wifi' : 'mdi-wifi-off'"
              start
            ></v-icon>
            {{ appStore.connected ? 'Connected' : 'Disconnected' }}
          </v-chip>
          
          <v-chip
            color="info"
            variant="tonal"
            size="large"
          >
            <v-icon icon="mdi-clock" start></v-icon>
            {{ currentTime }}
          </v-chip>
        </div>
      </div>
    </div>

    <!-- Overview Cards -->
    <v-row class="mb-6">
      <v-col
        v-for="card in overviewCards"
        :key="card.title"
        cols="12"
        sm="6"
        md="3"
      >
        <v-card
          class="overview-card h-100"
          :color="card.color"
          variant="tonal"
        >
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold mb-1">
                  {{ card.value }}
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  {{ card.title }}
                </div>
                <div
                  v-if="card.trend !== null"
                  class="d-flex align-center mt-2"
                  :class="card.trend > 0 ? 'text-error' : 'text-success'"
                >
                  <v-icon
                    :icon="card.trend > 0 ? 'mdi-trending-up' : 'mdi-trending-down'"
                    size="16"
                    class="me-1"
                  ></v-icon>
                  <span class="text-caption">{{ Math.abs(card.trend) }}%</span>
                </div>
              </div>
              <v-avatar
                size="48"
                :color="card.color"
                variant="flat"
              >
                <v-icon :icon="card.icon" size="24"></v-icon>
              </v-avatar>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Main Dashboard Grid -->
    <v-row>
      <!-- AQI Gauge -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" variant="elevated" elevation="2">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Air Quality Index</span>
            <v-chip
              v-if="currentData"
              :color="getAQIColor(currentData.measurements.aqi)"
              size="small"
            >
              {{ getAQICategory(currentData.measurements.aqi) }}
            </v-chip>
          </v-card-title>
          <v-card-text>
            <AQIGauge
              :value="currentData?.measurements.aqi || 0"
              :device-name="selectedDeviceName"
            />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Environmental Metrics -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" variant="elevated" elevation="2">
          <v-card-title>Environmental Conditions</v-card-title>
          <v-card-text>
            <EnvironmentalPanel
              v-if="currentEnvironmentalData"
              :data="currentEnvironmentalData"
            />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Health Score -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" variant="elevated" elevation="2">
          <v-card-title>Health Impact</v-card-title>
          <v-card-text>
            <HealthScore
              :score="currentHealthScore"
              :category="currentHealthCategory"
              :concerns="currentConcerns"
              :recommendations="recommendations"
            />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Real-time Chart -->
      <v-col cols="12" lg="8">
        <v-card variant="elevated" elevation="2">
          <v-card-title>Real-time Trends</v-card-title>
          <v-card-text>
            <RealTimeChart :data="appStore.recentChartData" />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Device Map -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" variant="elevated" elevation="2">
          <v-card-title>Device Locations</v-card-title>
          <v-card-text>
            <DeviceMap
              :devices="appStore.devices"
              :selected-device="appStore.selectedDevice"
              @device-selected="appStore.selectDevice"
            />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Active Alerts -->
      <v-col cols="12">
        <v-card variant="elevated" elevation="2">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Active Alerts</span>
            <v-chip
              v-if="appStore.activeAlerts.length > 0"
              color="error"
              size="small"
              :text="appStore.activeAlerts.length.toString()"
            ></v-chip>
          </v-card-title>
          
          <v-card-text v-if="appStore.activeAlerts.length === 0" class="text-center py-8">
            <v-icon icon="mdi-check-circle" size="64" color="success" class="mb-4"></v-icon>
            <div class="text-h6 text-success">All systems normal</div>
            <div class="text-subtitle-2 text-medium-emphasis">No active alerts</div>
          </v-card-text>

          <v-list v-else density="compact">
            <v-list-item
              v-for="alert in appStore.activeAlerts.slice(0, 5)"
              :key="alert.id"
              class="alert-item"
            >
              <template v-slot:prepend>
                <v-avatar
                  :color="getSeverityColor(alert.severity)"
                  size="32"
                >
                  <v-icon
                    :icon="getSeverityIcon(alert.severity)"
                    size="16"
                  ></v-icon>
                </v-avatar>
              </template>

              <v-list-item-title class="font-weight-medium">
                {{ alert.deviceName }}
              </v-list-item-title>

              <v-list-item-subtitle>
                {{ alert.message }}
              </v-list-item-subtitle>

              <template v-slot:append>
                <div class="d-flex align-center ga-2">
                  <div class="text-right me-3">
                    <div class="text-caption text-medium-emphasis">
                      {{ formatTime(alert.timestamp) }}
                    </div>
                    <v-chip
                      :color="getSeverityColor(alert.severity)"
                      size="x-small"
                      :text="alert.severity"
                    ></v-chip>
                  </div>
                  <v-btn
                    icon="mdi-check"
                    size="small"
                    variant="tonal"
                    color="success"
                    @click="appStore.acknowledgeAlert(alert.id)"
                  ></v-btn>
                </div>
              </template>
            </v-list-item>
          </v-list>

          <v-card-actions v-if="appStore.activeAlerts.length > 5">
            <v-spacer></v-spacer>
            <v-btn
              text="View All Alerts"
              variant="text"
              color="primary"
              to="/alerts"
            ></v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useAppStore } from '~/stores/app'
import AQIGauge from '~/components/AQIGauge.vue'
import DeviceMap from '~/components/DeviceMap.vue'
import EnvironmentalPanel from '~/components/EnvironmentalPanel.vue'
import HealthScore from '~/components/HealthScore.vue'
import RealTimeChart from '~/components/RealTimeChart.vue'

const appStore = useAppStore()
const currentTime = ref('')

// Update current time
const updateTime = () => {
  currentTime.value = new Date().toLocaleTimeString()
}

// Computed properties
const selectedDeviceName = computed(() => {
  const device = appStore.devices.find(d => d.id === appStore.selectedDevice)
  return device?.name || 'No device selected'
})

const currentData = computed(() => {
  return appStore.selectedDeviceData
})

const currentEnvironmentalData = computed(() => {
  if (!currentData.value) return null
  return {
    temperature: currentData.value.measurements.temperature,
    humidity: currentData.value.measurements.humidity,
    pressure: currentData.value.measurements.pressure
  }
})

const currentHealthScore = computed(() => currentData.value?.analytics.healthIndex.score || 0)
const currentHealthCategory = computed(() => currentData.value?.analytics.healthIndex.category || 'Unknown')
const currentConcerns = computed(() => currentData.value?.analytics.healthIndex.primaryConcerns || [])
const recommendations = computed(() => currentData.value?.analytics.recommendations || [])

const overviewCards = computed(() => [
  {
    title: 'Avg AQI',
    value: appStore.averageAQI,
    icon: 'mdi-air-filter',
    color: getAQIColor(appStore.averageAQI),
    trend: -2.5
  },
  {
    title: 'Avg PM2.5',
    value: `${appStore.averagePM25} μg/m³`,
    icon: 'mdi-molecule',
    color: 'warning',
    trend: 1.2
  },
  {
    title: 'Active Alerts',
    value: appStore.activeAlerts.length,
    icon: 'mdi-alert',
    color: appStore.activeAlerts.length > 0 ? 'error' : 'success',
    trend: null
  },
  {
    title: 'Online Devices',
    value: `${appStore.onlineDevices.length}/${appStore.devices.length}`,
    icon: 'mdi-wifi',
    color: 'info',
    trend: null
  }
])

// Utility functions
const getAQIColor = (aqi: number) => {
  if (aqi <= 50) return 'success'
  if (aqi <= 100) return 'warning'
  if (aqi <= 150) return 'orange'
  if (aqi <= 200) return 'error'
  if (aqi <= 300) return 'purple'
  return 'brown'
}

const getAQICategory = (aqi: number) => {
  if (aqi <= 50) return 'Good'
  if (aqi <= 100) return 'Moderate'
  if (aqi <= 150) return 'Unhealthy for Sensitive'
  if (aqi <= 200) return 'Unhealthy'
  if (aqi <= 300) return 'Very Unhealthy'
  return 'Hazardous'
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

const getSeverityColor = (severity: string) => {
  const colors = {
    critical: 'error',
    warning: 'warning',
    error: 'error',
    info: 'info'
  }
  return colors[severity as keyof typeof colors] || 'grey'
}

const formatTime = (timestamp: string) => {
  return new Date(timestamp).toLocaleTimeString()
}

// Lifecycle
let timeInterval: NodeJS.Timeout

onMounted(() => {
  updateTime()
  timeInterval = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})
</script>

<style scoped>
.modern-dashboard {
  padding: 24px;
  max-width: 1600px;
  margin: 0 auto;
}

.dashboard-header {
  background: linear-gradient(135deg, rgba(var(--v-theme-primary), 0.1) 0%, rgba(var(--v-theme-secondary), 0.05) 100%);
  border-radius: 16px;
  padding: 24px;
  backdrop-filter: blur(10px);
}

.overview-card {
  transition: all 0.3s ease;
  border-radius: 16px;
}

.overview-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

.alert-item {
  border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
  transition: all 0.2s ease;
}

.alert-item:hover {
  background: rgba(var(--v-theme-surface), 0.5);
}

.alert-item:last-child {
  border-bottom: none;
}

:deep(.v-card) {
  backdrop-filter: blur(10px);
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

:deep(.v-card-title) {
  font-weight: 600;
  padding: 20px 20px 0;
}

:deep(.v-card-text) {
  padding: 20px;
}
</style>
