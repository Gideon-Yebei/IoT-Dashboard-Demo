<template>
  <div class="modern-dashboard">
    <!-- Hero Section with Animated Background -->
    <div class="hero-section mb-8">
      <div class="hero-background"></div>
      <div class="hero-content">
        <div class="container-fluid">
          <v-row align="center">
            <v-col cols="12" lg="8" md="7">
              <div class="hero-text">
                <h1 class="display-1 font-weight-bold mb-4 gradient-text">
                  Air Quality Dashboard
                </h1>
                <p class="text-h6 text-medium-emphasis mb-4">
                  Real-time monitoring of {{ appStore.devices.length }} devices across your facilities
                </p>
                <div class="d-flex flex-wrap ga-2 mb-4">
                  <v-chip
                    :color="appStore.connected ? 'success' : 'error'"
                    size="large"
                    variant="elevated"
                    class="pulse-animation"
                  >
                    <v-icon
                      :icon="appStore.connected ? 'mdi-wifi' : 'mdi-wifi-off'"
                      start
                    />
                    {{ appStore.connected ? 'Connected' : 'Disconnected' }}
                  </v-chip>

                  <v-chip
                    color="primary"
                    size="large"
                    variant="elevated"
                  >
                    <v-icon icon="mdi-clock" start />
                    {{ currentTime }}
                  </v-chip>

                  <v-chip
                    color="info"
                    size="large"
                    variant="elevated"
                  >
                    <v-icon icon="mdi-database" start />
                    {{ appStore.chartData.length }} Data Points
                  </v-chip>
                </div>
              </div>
            </v-col>
            <v-col cols="12" lg="4" md="5">
              <div class="hero-stats">
                <div class="stats-grid">
                  <div class="stat-item">
                    <div class="stat-value">{{ appStore.onlineDevices.length }}</div>
                    <div class="stat-label">Online Devices</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-value">{{ appStore.activeAlerts.length }}</div>
                    <div class="stat-label">Active Alerts</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-value">{{ appStore.averageAQI }}</div>
                    <div class="stat-label">Avg AQI</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-value">{{ Math.round(appStore.averagePM25) }}</div>
                    <div class="stat-label">Avg PM2.5</div>
                  </div>
                </div>
              </div>
            </v-col>
          </v-row>
        </div>
      </div>
    </div>

    <!-- Enhanced Overview Cards with Glassmorphism -->
    <div class="overview-section mb-8">
      <div class="container-fluid">
        <v-row class="overview-cards">
          <v-col
            v-for="(card, index) in overviewCards"
            :key="card.title"
            cols="12"
            sm="6"
            lg="3"
            class="card-animation"
            :style="{ animationDelay: `${index * 100}ms` }"
          >
            <v-card
              class="overview-card glass-card h-100"
              :class="[`card-${card.color}`, { 'card-critical': card.trend !== null && card.trend > 10 }]"
              elevation="0"
            >
              <div class="card-glow" :class="`glow-${card.color}`"></div>
              <v-card-text class="pa-6 position-relative">
                <div class="d-flex align-center justify-space-between mb-3">
                  <div class="card-icon-wrapper" :class="`icon-${card.color}`">
                    <v-icon :icon="card.icon" size="28" />
                  </div>
                  <div v-if="card.trend !== null" class="trend-indicator">
                    <v-chip
                      size="x-small"
                      :color="card.trend > 0 ? 'error' : 'success'"
                      variant="tonal"
                    >
                      <v-icon
                        :icon="card.trend > 0 ? 'mdi-trending-up' : 'mdi-trending-down'"
                        size="12"
                        start
                      />
                      {{ Math.abs(card.trend) }}%
                    </v-chip>
                  </div>
                </div>

                <div class="card-content">
                  <div class="card-value" :class="`text-${card.color}`">
                    {{ card.value }}
                  </div>
                  <div class="card-title">
                    {{ card.title }}
                  </div>
                  <div class="card-subtitle">
                    {{ card.subtitle || 'Real-time data' }}
                  </div>
                </div>

                <!-- Progress indicator for dynamic values -->
                <div v-if="card.progress !== undefined" class="mt-3">
                  <v-progress-linear
                    :model-value="card.progress"
                    :color="card.color"
                    height="4"
                    rounded
                  />
                </div>
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>
      </div>
    </div>

    <!-- Enhanced Main Dashboard Grid -->
    <div class="dashboard-grid mb-8">
      <div class="container-fluid">
        <v-row class="g-4">
          <!-- Primary AQI Section -->
          <v-col cols="12" xl="4" lg="5" md="6">
            <div class="primary-metrics">
              <!-- AQI Gauge Card -->
              <v-card class="aqi-card glass-card mb-4" elevation="0">
                <div class="card-glow glow-primary"></div>
                <v-card-title class="d-flex align-center justify-space-between pa-6 pb-0">
                  <div class="d-flex align-center">
                    <div class="metric-icon primary">
                      <v-icon icon="mdi-air-filter" size="24" />
                    </div>
                    <div class="ms-3">
                      <div class="text-h6 font-weight-bold">Air Quality Index</div>
                      <div class="text-caption text-medium-emphasis">{{ selectedDeviceName }}</div>
                    </div>
                  </div>
                  <v-chip
                    v-if="currentData"
                    :color="getAQIColor(currentData.measurements.aqi)"
                    size="small"
                    variant="elevated"
                  >
                    {{ getAQICategory(currentData.measurements.aqi) }}
                  </v-chip>
                </v-card-title>
                <v-card-text class="pa-6">
                  <AQIGauge
                    :device-name="selectedDeviceName"
                    :value="currentData?.measurements.aqi || 0"
                    class="enhanced-gauge"
                  />
                  <!-- AQI Info -->
                  <div class="aqi-info mt-4">
                    <div class="d-flex justify-space-between align-center">
                      <div class="text-caption text-medium-emphasis">Current Reading</div>
                      <div class="text-h4 font-weight-bold" :class="`text-${getAQIColor(currentData?.measurements.aqi || 0)}`">
                        {{ currentData?.measurements.aqi || 0 }}
                      </div>
                    </div>
                    <v-progress-linear
                      :model-value="(currentData?.measurements.aqi || 0) / 3"
                      :color="getAQIColor(currentData?.measurements.aqi || 0)"
                      height="6"
                      rounded
                      class="mt-2"
                    />
                  </div>
                </v-card-text>
              </v-card>

              <!-- Health Score Card -->
              <v-card class="health-card glass-card" elevation="0">
                <div class="card-glow glow-success"></div>
                <v-card-title class="d-flex align-center pa-6 pb-0">
                  <div class="metric-icon success">
                    <v-icon icon="mdi-heart-pulse" size="24" />
                  </div>
                  <div class="ms-3">
                    <div class="text-h6 font-weight-bold">Health Impact</div>
                    <div class="text-caption text-medium-emphasis">Personal recommendations</div>
                  </div>
                </v-card-title>
                <v-card-text class="pa-6">
                  <HealthScore
                    :category="currentHealthCategory"
                    :concerns="currentConcerns"
                    :recommendations="recommendations"
                    :score="currentHealthScore"
                    class="enhanced-health"
                  />
                </v-card-text>
              </v-card>
            </div>
          </v-col>

          <!-- Secondary Metrics & Charts -->
          <v-col cols="12" xl="8" lg="7" md="6">
            <div class="secondary-metrics">
              <!-- Environmental Conditions -->
              <v-card class="environmental-card glass-card mb-4" elevation="0">
                <div class="card-glow glow-info"></div>
                <v-card-title class="d-flex align-center justify-space-between pa-6 pb-0">
                  <div class="d-flex align-center">
                    <div class="metric-icon info">
                      <v-icon icon="mdi-thermometer" size="24" />
                    </div>
                    <div class="ms-3">
                      <div class="text-h6 font-weight-bold">Environmental Conditions</div>
                      <div class="text-caption text-medium-emphasis">Temperature, humidity & pressure</div>
                    </div>
                  </div>
                  <v-btn
                    icon="mdi-fullscreen"
                    size="small"
                    variant="text"
                    @click="expandEnvironmental = !expandEnvironmental"
                  />
                </v-card-title>
                <v-card-text class="pa-6">
                  <EnvironmentalPanel
                    v-if="currentEnvironmentalData"
                    :data="currentEnvironmentalData"
                    :expanded="expandEnvironmental"
                    class="enhanced-environmental"
                  />
                </v-card-text>
              </v-card>

              <!-- Real-time Chart -->
              <v-card class="chart-card glass-card" elevation="0">
                <div class="card-glow glow-warning"></div>
                <v-card-title class="d-flex align-center justify-space-between pa-6 pb-0">
                  <div class="d-flex align-center">
                    <div class="metric-icon warning">
                      <v-icon icon="mdi-chart-line" size="24" />
                    </div>
                    <div class="ms-3">
                      <div class="text-h6 font-weight-bold">Real-time Trends</div>
                      <div class="text-caption text-medium-emphasis">Last 24 hours data</div>
                    </div>
                  </div>
                  <div class="d-flex align-center ga-2">
                    <v-select
                      v-model="selectedMetrics"
                      :items="metricsOptions"
                      chips
                      multiple
                      density="compact"
                      hide-details
                      style="max-width: 200px;"
                    />
                    <v-btn
                      icon="mdi-fullscreen"
                      size="small"
                      variant="text"
                      @click="expandChart = !expandChart"
                    />
                  </div>
                </v-card-title>
                <v-card-text class="pa-6">
                  <RealTimeChart
                    :data="appStore.chartData"
                    :selected-device="selectedDeviceName"
                    :height="expandChart ? 500 : 300"
                    class="enhanced-chart"
                  />
                </v-card-text>
              </v-card>
            </div>
          </v-col>
        </v-row>
      </div>
    </div>    <!-- Enhanced Bottom Section -->
    <div class="bottom-section">
      <div class="container-fluid">
        <v-row class="g-4">
          <!-- Device Map & Status -->
          <v-col cols="12" lg="8">
            <v-card class="map-card glass-card" elevation="0">
              <div class="card-glow glow-primary"></div>
              <v-card-title class="d-flex align-center justify-space-between pa-6 pb-0">
                <div class="d-flex align-center">
                  <div class="metric-icon primary">
                    <v-icon icon="mdi-map-marker-multiple" size="24" />
                  </div>
                  <div class="ms-3">
                    <div class="text-h6 font-weight-bold">Device Locations</div>
                    <div class="text-caption text-medium-emphasis">Real-time status & air quality</div>
                  </div>
                </div>
                <div class="d-flex align-center ga-2">
                  <v-chip
                    :color="appStore.onlineDevices.length === appStore.devices.length ? 'success' : 'warning'"
                    size="small"
                    variant="tonal"
                  >
                    {{ appStore.onlineDevices.length }}/{{ appStore.devices.length }} Online
                  </v-chip>
                  <v-btn
                    icon="mdi-refresh"
                    size="small"
                    variant="text"
                    @click="appStore.fetchDevices"
                  />
                  <v-btn
                    icon="mdi-fullscreen"
                    size="small"
                    variant="text"
                    to="/map"
                  />
                </div>
              </v-card-title>
              <v-card-text class="pa-6">
                <DeviceMap
                  :devices="appStore.devices"
                  :selected-device="selectedDeviceName"
                  height="400"
                  class="enhanced-map"
                  @device-selected="(device) => selectedDeviceName = device"
                />
                <!-- Device status grid -->
                <div class="device-status-grid mt-4">
                  <v-row dense>
                    <v-col
                      v-for="device in appStore.devices.slice(0, 6)"
                      :key="device.id"
                      cols="12"
                      sm="6"
                      md="4"
                      lg="2"
                    >
                      <v-card
                        class="device-status-card"
                        :class="{ 'device-selected': device.id === appStore.selectedDevice }"
                        density="compact"
                        variant="outlined"
                        @click="appStore.selectDevice(device.id)"
                      >
                        <v-card-text class="pa-3">
                          <div class="d-flex align-center">
                            <v-avatar
                              :color="device.status === 'online' ? 'success' : 'error'"
                              size="24"
                            >
                              <v-icon
                                :icon="device.status === 'online' ? 'mdi-wifi' : 'mdi-wifi-off'"
                                size="12"
                              />
                            </v-avatar>
                            <div class="ms-2 flex-grow-1">
                              <div class="text-caption font-weight-medium text-truncate">
                                {{ device.name }}
                              </div>
                              <div class="text-overline text-medium-emphasis">
                                {{ device.status }}
                              </div>
                            </div>
                          </div>
                        </v-card-text>
                      </v-card>
                    </v-col>
                  </v-row>
                </div>
              </v-card-text>
            </v-card>
          </v-col>

          <!-- Alerts & Notifications -->
          <v-col cols="12" lg="4">
            <v-card class="alerts-card glass-card h-100" elevation="0">
              <div class="card-glow glow-error"></div>
              <v-card-title class="d-flex align-center justify-space-between pa-6 pb-0">
                <div class="d-flex align-center">
                  <div class="metric-icon error">
                    <v-icon icon="mdi-alert-circle" size="24" />
                  </div>
                  <div class="ms-3">
                    <div class="text-h6 font-weight-bold">System Alerts</div>
                    <div class="text-caption text-medium-emphasis">Active notifications</div>
                  </div>
                </div>
                <div class="d-flex align-center ga-2">
                  <v-chip
                    :color="appStore.activeAlerts.length > 0 ? 'error' : 'success'"
                    size="small"
                    variant="tonal"
                  >
                    {{ appStore.activeAlerts.length }} Active
                  </v-chip>
                  <v-btn
                    icon="mdi-open-in-new"
                    size="small"
                    variant="text"
                    to="/alerts"
                  />
                </div>
              </v-card-title>

              <v-card-text class="pa-6" style="height: 400px; overflow-y: auto;">
                <div v-if="appStore.activeAlerts.length === 0" class="text-center py-8">
                  <v-icon class="mb-4" color="success" icon="mdi-check-circle" size="48" />
                  <div class="text-h6 text-success">All Systems Normal</div>
                  <div class="text-caption text-medium-emphasis">No active alerts</div>
                </div>

                <div v-else class="alerts-list">
                  <v-card
                    v-for="alert in appStore.activeAlerts.slice(0, 8)"
                    :key="alert.id"
                    class="alert-card mb-3"
                    density="compact"
                    variant="outlined"
                  >
                    <v-card-text class="pa-3">
                      <div class="d-flex align-center">
                        <v-avatar
                          :color="getSeverityColor(alert.severity)"
                          size="32"
                        >
                          <v-icon
                            :icon="getSeverityIcon(alert.severity)"
                            size="16"
                          />
                        </v-avatar>
                        <div class="ms-3 flex-grow-1">
                          <div class="text-subtitle-2 font-weight-medium mb-1">
                            {{ alert.deviceName }}
                          </div>
                          <div class="text-caption text-medium-emphasis mb-1">
                            {{ alert.message }}
                          </div>
                          <div class="d-flex align-center justify-space-between">
                            <v-chip
                              :color="getSeverityColor(alert.severity)"
                              size="x-small"
                              :text="alert.severity.toUpperCase()"
                            />
                            <div class="text-overline text-medium-emphasis">
                              {{ formatTime(alert.timestamp) }}
                            </div>
                          </div>
                        </div>
                        <v-btn
                          color="success"
                          icon="mdi-check"
                          size="small"
                          variant="text"
                          @click="appStore.acknowledgeAlert(alert.id)"
                        />
                      </div>
                    </v-card-text>
                  </v-card>
                </div>
              </v-card-text>

              <v-card-actions v-if="appStore.activeAlerts.length > 8" class="pa-6 pt-0">
                <v-btn
                  block
                  color="primary"
                  text="View All Alerts"
                  variant="tonal"
                  to="/alerts"
                />
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import AQIGauge from '@/components/AQIGauge.vue'
  import DeviceMap from '@/components/DeviceMap.vue'
  import EnvironmentalPanel from '@/components/EnvironmentalPanel.vue'
  import HealthScore from '@/components/HealthScore.vue'
  import RealTimeChart from '@/components/RealTimeChart.vue'
  import { useAppStore } from '@/stores/app'

  const appStore = useAppStore()
  const currentTime = ref('')

  // UI State
  const expandEnvironmental = ref(false)
  const expandMap = ref(false)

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
      pressure: currentData.value.measurements.pressure,
    }
  })

  const currentHealthScore = computed(() => currentData.value?.analytics.healthIndex.score || 0)
  const currentHealthCategory = computed(() => currentData.value?.analytics.healthIndex.category || 'Unknown')
  const currentConcerns = computed(() => currentData.value?.analytics.healthIndex.primaryConcerns || [])
  const recommendations = computed(() => currentData.value?.analytics.recommendations || [])

  const overviewCards = computed(() => [
    {
      title: 'Air Quality Index',
      subtitle: 'Average across all devices',
      value: appStore.averageAQI,
      icon: 'mdi-air-filter',
      color: getAQIColor(appStore.averageAQI),
      trend: -2.5,
      progress: Math.min((appStore.averageAQI / 300) * 100, 100),
    },
    {
      title: 'PM2.5 Level',
      subtitle: 'Particulate matter concentration',
      value: `${Math.round(appStore.averagePM25)} μg/m³`,
      icon: 'mdi-molecule',
      color: appStore.averagePM25 > 35 ? 'error' : appStore.averagePM25 > 15 ? 'warning' : 'success',
      trend: 1.2,
      progress: Math.min((appStore.averagePM25 / 75) * 100, 100),
    },
    {
      title: 'System Alerts',
      subtitle: 'Requiring attention',
      value: appStore.activeAlerts.length,
      icon: 'mdi-alert-circle',
      color: appStore.activeAlerts.length > 0 ? 'error' : 'success',
      trend: null,
      progress: undefined,
    },
    {
      title: 'Device Network',
      subtitle: 'Online status',
      value: `${appStore.onlineDevices.length}/${appStore.devices.length}`,
      icon: 'mdi-wifi',
      color: appStore.onlineDevices.length === appStore.devices.length ? 'success' : 'warning',
      trend: null,
      progress: appStore.devices.length > 0 ? (appStore.onlineDevices.length / appStore.devices.length) * 100 : 0,
    },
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

  // Lifecycle
  let timeInterval: number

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
/* Modern Dashboard Layout */
.modern-dashboard {
  min-height: 100vh;
  background: linear-gradient(135deg,
    rgba(var(--v-theme-primary), 0.02) 0%,
    rgba(var(--v-theme-secondary), 0.01) 50%,
    rgba(var(--v-theme-surface), 0.02) 100%);
  padding: clamp(16px, 3vw, 32px);
  max-width: 100%;
  margin: 0 auto;
}

/* Hero Section Styles */
.hero-section {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  margin-bottom: clamp(24px, 5vw, 48px);
}

.hero-background {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg,
    rgba(var(--v-theme-primary), 0.12) 0%,
    rgba(var(--v-theme-secondary), 0.08) 50%,
    rgba(var(--v-theme-accent), 0.06) 100%);
  backdrop-filter: blur(20px);
  z-index: 0;
}

.hero-background::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background:
    radial-gradient(circle at 20% 20%, rgba(var(--v-theme-primary), 0.1) 0%, transparent 50%),
    radial-gradient(circle at 80% 80%, rgba(var(--v-theme-secondary), 0.08) 0%, transparent 50%),
    radial-gradient(circle at 40% 60%, rgba(var(--v-theme-accent), 0.06) 0%, transparent 50%);
  animation: float 20s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(30px, -30px) scale(1.1); }
  66% { transform: translate(-20px, 20px) scale(0.9); }
}

.hero-content {
  position: relative;
  z-index: 1;
  padding: clamp(32px, 6vw, 64px);
}

.hero-text {
  text-align: center;
}

@media (min-width: 960px) {
  .hero-text {
    text-align: left;
  }
}

.gradient-text {
  background: linear-gradient(135deg,
    rgb(var(--v-theme-primary)) 0%,
    rgb(var(--v-theme-secondary)) 50%,
    rgb(var(--v-theme-accent)) 100%);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  font-size: clamp(2rem, 5vw, 3.5rem) !important;
  line-height: 1.2;
  font-weight: 800;
}

.pulse-animation {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.05); opacity: 0.9; }
}

/* Hero Stats Grid */
.hero-stats {
  margin-top: clamp(24px, 4vw, 0);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: clamp(16px, 3vw, 24px);
  padding: clamp(24px, 4vw, 32px);
  background: rgba(var(--v-theme-surface), 0.9);
  backdrop-filter: blur(20px);
  border-radius: 20px;
  border: 1px solid rgba(var(--v-border-color), 0.2);
}

.stat-item {
  text-align: center;
  padding: clamp(12px, 2vw, 16px);
  border-radius: 12px;
  background: rgba(var(--v-theme-surface), 0.5);
  transition: all 0.3s ease;
}

.stat-item:hover {
  transform: translateY(-4px);
  background: rgba(var(--v-theme-surface), 0.8);
}

.stat-value {
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 700;
  color: rgb(var(--v-theme-primary));
  margin-bottom: 4px;
}

.stat-label {
  font-size: clamp(0.75rem, 1.5vw, 0.875rem);
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-weight: 500;
}

/* Overview Cards */
.overview-cards {
  gap: clamp(16px, 3vw, 24px) !important;
}

.card-animation {
  animation: slideUp 0.6s ease-out forwards;
  opacity: 0;
  transform: translateY(30px);
}

@keyframes slideUp {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.glass-card {
  background: rgba(var(--v-theme-surface), 0.85) !important;
  backdrop-filter: blur(20px) !important;
  border: 1px solid rgba(var(--v-border-color), 0.2) !important;
  border-radius: 20px !important;
  transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1) !important;
  position: relative;
  overflow: hidden;
}

.glass-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(var(--v-theme-primary), 0.3) 50%,
    transparent 100%);
}

.glass-card:hover {
  transform: translateY(-8px) scale(1.02);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  border-color: rgba(var(--v-theme-primary), 0.3);
}

.card-glow {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 20px;
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.glass-card:hover .card-glow {
  opacity: 1;
}

.glow-primary { box-shadow: 0 0 30px rgba(var(--v-theme-primary), 0.2); }
.glow-success { box-shadow: 0 0 30px rgba(var(--v-theme-success), 0.2); }
.glow-warning { box-shadow: 0 0 30px rgba(var(--v-theme-warning), 0.2); }
.glow-error { box-shadow: 0 0 30px rgba(var(--v-theme-error), 0.2); }
.glow-info { box-shadow: 0 0 30px rgba(var(--v-theme-info), 0.2); }

/* Card Icon Styling */
.card-icon-wrapper {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.card-icon-wrapper::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 16px;
  opacity: 0.1;
  transition: opacity 0.3s ease;
}

.icon-primary::before { background: rgb(var(--v-theme-primary)); }
.icon-success::before { background: rgb(var(--v-theme-success)); }
.icon-warning::before { background: rgb(var(--v-theme-warning)); }
.icon-error::before { background: rgb(var(--v-theme-error)); }
.icon-info::before { background: rgb(var(--v-theme-info)); }

.glass-card:hover .card-icon-wrapper::before {
  opacity: 0.2;
}

/* Card Content */
.card-content {
  margin-top: 16px;
}

.card-value {
  font-size: clamp(1.75rem, 4vw, 2.25rem);
  font-weight: 700;
  line-height: 1.1;
  margin-bottom: 8px;
}

.card-title {
  font-size: clamp(0.875rem, 2vw, 1rem);
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
  margin-bottom: 4px;
}

.card-subtitle {
  font-size: clamp(0.75rem, 1.5vw, 0.875rem);
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-weight: 400;
}

/* Metric Icons */
.metric-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.metric-icon::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 12px;
  opacity: 0.1;
}

.metric-icon.primary::before { background: rgb(var(--v-theme-primary)); }
.metric-icon.success::before { background: rgb(var(--v-theme-success)); }
.metric-icon.warning::before { background: rgb(var(--v-theme-warning)); }
.metric-icon.error::before { background: rgb(var(--v-theme-error)); }
.metric-icon.info::before { background: rgb(var(--v-theme-info)); }

/* Dashboard Grid Enhancements */
.dashboard-grid {
  margin-bottom: clamp(24px, 5vw, 48px);
}

.primary-metrics .glass-card {
  margin-bottom: clamp(16px, 3vw, 24px);
}

.secondary-metrics .glass-card {
  margin-bottom: clamp(16px, 3vw, 24px);
}

.secondary-metrics .glass-card:last-child {
  margin-bottom: 0;
}

/* Enhanced AQI Card */
.aqi-card {
  background: linear-gradient(135deg,
    rgba(var(--v-theme-primary), 0.05) 0%,
    rgba(var(--v-theme-surface), 0.95) 100%) !important;
}

.aqi-info {
  padding: 16px;
  background: rgba(var(--v-theme-surface), 0.5);
  border-radius: 12px;
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

/* Enhanced Health Card */
.health-card {
  background: linear-gradient(135deg,
    rgba(var(--v-theme-success), 0.05) 0%,
    rgba(var(--v-theme-surface), 0.95) 100%) !important;
}

/* Alert Cards */
.alert-card {
  transition: all 0.3s ease;
  border-radius: 12px !important;
}

.alert-card:hover {
  transform: translateX(8px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

.alerts-list {
  max-height: 350px;
  overflow-y: auto;
  padding-right: 8px;
}

.alerts-list::-webkit-scrollbar {
  width: 4px;
}

.alerts-list::-webkit-scrollbar-track {
  background: rgba(var(--v-theme-surface), 0.1);
  border-radius: 2px;
}

.alerts-list::-webkit-scrollbar-thumb {
  background: rgba(var(--v-theme-primary), 0.3);
  border-radius: 2px;
}

.alerts-list::-webkit-scrollbar-thumb:hover {
  background: rgba(var(--v-theme-primary), 0.5);
}

/* Responsive Design */
@media (max-width: 599px) {
  .modern-dashboard {
    padding: 16px;
  }

  .hero-content {
    padding: 24px 16px;
  }

  .stats-grid {
    gap: 12px;
    padding: 16px;
  }

  .stat-item {
    padding: 12px 8px;
  }

  .overview-cards {
    gap: 16px !important;
  }

  .glass-card {
    border-radius: 16px !important;
  }

  .card-icon-wrapper {
    width: 48px;
    height: 48px;
  }

  .metric-icon {
    width: 40px;
    height: 40px;
  }
}

@media (min-width: 600px) and (max-width: 959px) {
  .stats-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (min-width: 1920px) {
  .modern-dashboard {
    max-width: 1800px;
    margin: 0 auto;
  }
}

/* Enhanced Card States */
.card-critical {
  border-color: rgba(var(--v-theme-error), 0.3) !important;
  box-shadow: 0 0 20px rgba(var(--v-theme-error), 0.1) !important;
}

.card-critical .card-glow {
  opacity: 0.5 !important;
  box-shadow: 0 0 40px rgba(var(--v-theme-error), 0.3) !important;
}

/* Trend Indicators */
.trend-indicator {
  position: absolute;
  top: 12px;
  right: 12px;
}

/* Progress Enhancements */
:deep(.v-progress-linear) {
  border-radius: 8px !important;
  overflow: hidden;
}

:deep(.v-progress-linear__background) {
  background: rgba(var(--v-theme-surface), 0.3) !important;
}

/* Card Text Enhancements */
:deep(.v-card-title) {
  font-weight: 600;
  padding: clamp(16px, 3vw, 24px) clamp(16px, 3vw, 24px) 0;
}

:deep(.v-card-text) {
  padding: clamp(16px, 3vw, 24px);
}

/* Chip Enhancements */
:deep(.v-chip) {
  border-radius: 12px !important;
  font-weight: 500;
}

:deep(.v-chip--elevated) {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) !important;
}

/* Button Enhancements */
:deep(.v-btn) {
  border-radius: 12px !important;
  font-weight: 500;
  transition: all 0.3s ease !important;
}

:deep(.v-btn:hover) {
  transform: translateY(-2px);
}

/* Selection Enhancements */
:deep(.v-select) {
  border-radius: 12px !important;
}

:deep(.v-field) {
  border-radius: 12px !important;
}

/* Animation Delays for Staggered Effects */
.card-animation:nth-child(1) { animation-delay: 0ms; }
.card-animation:nth-child(2) { animation-delay: 100ms; }
.card-animation:nth-child(3) { animation-delay: 200ms; }
.card-animation:nth-child(4) { animation-delay: 300ms; }

/* Device Status Cards */
.device-status-card {
  transition: all 0.3s ease;
  border-radius: 12px !important;
  cursor: pointer;
}

.device-status-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
  border-color: rgba(var(--v-theme-primary), 0.3);
}

.device-selected {
  border-color: rgb(var(--v-theme-primary)) !important;
  background: rgba(var(--v-theme-primary), 0.05) !important;
}

.device-status-grid {
  padding: 16px;
  background: rgba(var(--v-theme-surface), 0.3);
  border-radius: 12px;
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

/* Enhanced Mobile Responsiveness */
@media (max-width: 359px) {
  .modern-dashboard {
    padding: 12px;
  }

  .hero-content {
    padding: 20px 12px;
  }

  .gradient-text {
    font-size: 1.75rem !important;
  }

  .stats-grid {
    grid-template-columns: 1fr;
    gap: 8px;
    padding: 12px;
  }

  .card-value {
    font-size: 1.5rem !important;
  }

  .card-title {
    font-size: 0.8rem !important;
  }
}

/* Tablet Landscape Optimization */
@media (min-width: 768px) and (max-width: 1023px) and (orientation: landscape) {
  .hero-content {
    padding: 40px 24px;
  }

  .stats-grid {
    grid-template-columns: repeat(4, 1fr);
  }

  .dashboard-grid .primary-metrics {
    height: fit-content;
  }
}

/* Large Screen Enhancements */
@media (min-width: 1400px) {
  .overview-cards {
    gap: 32px !important;
  }

  .glass-card {
    border-radius: 24px !important;
  }

  .card-icon-wrapper {
    width: 64px;
    height: 64px;
    border-radius: 20px;
  }

  .metric-icon {
    width: 56px;
    height: 56px;
    border-radius: 16px;
  }
}

/* Dark Theme Optimizations */
@media (prefers-color-scheme: dark) {
  .hero-background::before {
    background:
      radial-gradient(circle at 20% 20%, rgba(var(--v-theme-primary), 0.05) 0%, transparent 50%),
      radial-gradient(circle at 80% 80%, rgba(var(--v-theme-secondary), 0.04) 0%, transparent 50%),
      radial-gradient(circle at 40% 60%, rgba(var(--v-theme-accent), 0.03) 0%, transparent 50%);
  }

  .glass-card {
    background: rgba(var(--v-theme-surface), 0.95) !important;
    border-color: rgba(var(--v-border-color), 0.3) !important;
  }

  .stats-grid {
    background: rgba(var(--v-theme-surface), 0.95);
    border-color: rgba(var(--v-border-color), 0.3);
  }
}

/* Accessibility Enhancements */
@media (prefers-reduced-motion: reduce) {
  .card-animation,
  .pulse-animation,
  .hero-background::before,
  .glass-card,
  .overview-card,
  .device-status-card,
  .alert-card {
    animation: none !important;
    transition: none !important;
  }
}

/* High Contrast Mode */
@media (prefers-contrast: high) {
  .glass-card {
    border-width: 2px !important;
    background: rgb(var(--v-theme-surface)) !important;
    backdrop-filter: none !important;
  }

  .gradient-text {
    background: none !important;
    color: rgb(var(--v-theme-primary)) !important;
    -webkit-text-fill-color: unset !important;
  }
}

/* Print Styles */
@media print {
  .modern-dashboard {
    background: white !important;
    color: black !important;
  }

  .glass-card {
    background: white !important;
    border: 1px solid #ccc !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
  }

  .hero-background,
  .card-glow {
    display: none !important;
  }
}
</style>
