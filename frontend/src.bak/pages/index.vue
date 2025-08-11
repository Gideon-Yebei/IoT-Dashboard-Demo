<template>
  <div class="dashboard-container pa-4">
    <!-- Welcome Header -->
    <DashboardHeader />

    <!-- Quick Stats Cards -->
    <v-row class="mb-6">
      <v-col cols="12" sm="6" lg="3">
        <StatsCard title="Total Devices" :value="systemStore.totalDevices" icon="mdi-devices" color="primary"
          :trend="deviceTrend" subtitle="Connected sensors" />
      </v-col>
      <v-col cols="12" sm="6" lg="3">
        <StatsCard title="Online Devices" :value="systemStore.onlineDevices" icon="mdi-check-circle" color="success"
          :trend="onlineTrend"
          :subtitle="`${Math.round((systemStore.onlineDevices / systemStore.totalDevices) * 100)}% uptime`" />
      </v-col>
      <v-col cols="12" sm="6" lg="3">
        <StatsCard title="Active Alerts" :value="alertStore.activeAlerts.length" icon="mdi-alert"
          :color="alertStore.activeAlerts.length > 0 ? 'error' : 'success'" :trend="alertTrend"
          subtitle="Require attention" />
      </v-col>
      <v-col cols="12" sm="6" lg="3">
        <StatsCard title="Data Quality" :value="`${averageDataQuality}%`" icon="mdi-quality-high" color="info"
          :trend="qualityTrend" subtitle="Overall system health" />
      </v-col>
    </v-row>

    <!-- Main Dashboard Grid -->
    <v-row>
      <!-- Real-time Sensor Data -->
      <v-col cols="12" xl="8">
        <v-card class="fill-height dashboard-card">
          <v-card-title class="d-flex align-center">
            <v-icon class="me-2">mdi-chart-line</v-icon>
            Real-time Air Quality Trends
            <v-spacer />
            <v-btn-toggle v-model="selectedMetric" variant="outlined" size="small" mandatory>
              <v-btn value="aqi" size="small">AQI</v-btn>
              <v-btn value="pm25" size="small">PM2.5</v-btn>
              <v-btn value="temperature" size="small">Temp</v-btn>
              <v-btn value="humidity" size="small">Humidity</v-btn>
            </v-btn-toggle>
          </v-card-title>
          <v-card-text class="pa-0">
            <RealTimeChart :metric="selectedMetric" :height="320" />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Alert Summary -->
      <v-col cols="12" xl="4">
        <v-card class="fill-height dashboard-card">
          <v-card-title class="d-flex align-center">
            <v-icon class="me-2">mdi-alert-circle</v-icon>
            Recent Alerts
            <v-spacer />
            <v-btn size="small" variant="outlined" to="/alerts" append-icon="mdi-arrow-right">
              View All
            </v-btn>
          </v-card-title>
          <v-card-text class="pa-0">
            <AlertsList :limit="6" />
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Secondary Row -->
    <v-row class="mt-4">
      <!-- Device Status Overview -->
      <v-col cols="12" lg="6">
        <v-card class="fill-height dashboard-card">
          <v-card-title class="d-flex align-center">
            <v-icon class="me-2">mdi-monitor-dashboard</v-icon>
            Device Status Overview
          </v-card-title>
          <v-card-text>
            <DeviceStatusGrid />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Air Quality Map -->
      <v-col cols="12" lg="6">
        <v-card class="fill-height dashboard-card">
          <v-card-title class="d-flex align-center">
            <v-icon class="me-2">mdi-map</v-icon>
            Air Quality Map
            <v-spacer />
            <v-btn size="small" variant="outlined" to="/maps" append-icon="mdi-arrow-right">
              Full Map
            </v-btn>
          </v-card-title>
          <v-card-text class="pa-0">
            <AirQualityMap :height="280" />
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Bottom Row -->
    <v-row class="mt-4">
      <!-- Historical Data Summary -->
      <v-col cols="12" md="8">
        <v-card class="dashboard-card">
          <v-card-title class="d-flex align-center">
            <v-icon class="me-2">mdi-chart-timeline-variant</v-icon>
            Historical Trends (24h)
            <v-spacer />
            <v-select v-model="selectedTimeRange" :items="timeRanges" variant="outlined" density="compact" hide-details
              style="max-width: 150px" />
          </v-card-title>
          <v-card-text class="pa-0">
            <HistoricalChart :time-range="selectedTimeRange" :height="250" />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- System Performance -->
      <v-col cols="12" md="4">
        <v-card class="fill-height dashboard-card">
          <v-card-title class="d-flex align-center">
            <v-icon class="me-2">mdi-speedometer</v-icon>
            System Performance
          </v-card-title>
          <v-card-text>
            <SystemPerformance />
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Quick Actions Floating Button -->
    <v-speed-dial v-model="speedDialOpen" location="bottom end" transition="slide-y-reverse-transition">
      <template #activator="{ props: activatorProps }">
        <v-btn v-bind="activatorProps" icon="mdi-plus" size="large" color="primary" elevation="8" />
      </template>

      <v-btn icon="mdi-download" size="small" color="success" @click="exportData">
        <v-icon>mdi-download</v-icon>
        <v-tooltip activator="parent">Export Data</v-tooltip>
      </v-btn>

      <v-btn icon="mdi-refresh" size="small" color="info" @click="refreshAll">
        <v-icon>mdi-refresh</v-icon>
        <v-tooltip activator="parent">Refresh All</v-tooltip>
      </v-btn>

      <v-btn icon="mdi-cog" size="small" color="warning" to="/settings">
        <v-icon>mdi-cog</v-icon>
        <v-tooltip activator="parent">Settings</v-tooltip>
      </v-btn>
    </v-speed-dial>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted, onUnmounted } from 'vue'
  import { useSystemStore } from '../stores/system'
  import { useAlertStore } from '../stores/alerts'
  import { useDeviceStore } from '../stores/devices'

  import DashboardHeader from '../components/dashboard/DashboardHeader.vue'
  import StatsCard from '../components/dashboard/StatsCard.vue'
  import RealTimeChart from '../components/charts/RealTimeChart.vue'
  import AlertsList from '../components/alerts/AlertsList.vue'
  import DeviceStatusGrid from '../components/devices/DeviceStatusGrid.vue'
  import AirQualityMap from '../components/maps/AirQualityMap.vue'
  import HistoricalChart from '../components/charts/HistoricalChart.vue'
  import SystemPerformance from '../components/dashboard/SystemPerformance.vue'

  // Stores
  const systemStore = useSystemStore()
  const alertStore = useAlertStore()
  const deviceStore = useDeviceStore()

  // Reactive state
  const selectedMetric = ref('aqi')
  const selectedTimeRange = ref('24h')
  const speedDialOpen = ref(false)

  // Time range options
  const timeRanges = [
    { title: 'Last Hour', value: '1h' },
    { title: 'Last 6 Hours', value: '6h' },
    { title: 'Last 24 Hours', value: '24h' },
    { title: 'Last 7 Days', value: '7d' },
    { title: 'Last 30 Days', value: '30d' }
  ]

  // Computed trends and metrics
  const deviceTrend = computed(() => {
    // Calculate device count trend over last 24h
    return { value: 0, direction: 'stable' as const }
  })

  const onlineTrend = computed(() => {
    const percentage = (systemStore.onlineDevices / systemStore.totalDevices) * 100
    return {
      value: percentage > 95 ? 2 : percentage > 85 ? 0 : -5,
      direction: percentage > 95 ? 'up' as const : percentage > 85 ? 'stable' as const : 'down' as const
    }
  })

  const alertTrend = computed(() => {
    const activeCount = alertStore.activeAlerts.length
    return {
      value: activeCount === 0 ? 0 : activeCount < 5 ? 1 : 3,
      direction: activeCount === 0 ? 'stable' as const : activeCount < 5 ? 'up' as const : 'up' as const
    }
  })

  const qualityTrend = computed(() => {
    return { value: 2, direction: 'up' as const }
  })

  const averageDataQuality = computed(() => {
    const devices = deviceStore.devices
    if (devices.length === 0) return 0

    const totalQuality = devices.reduce((sum: number, device: any) => {
      const quality = device.metadata?.dataQuality
      if (quality === 'excellent') return sum + 95
      if (quality === 'good') return sum + 85
      if (quality === 'fair') return sum + 70
      if (quality === 'poor') return sum + 50
      return sum + 30
    }, 0)

    return Math.round(totalQuality / devices.length)
  })

  // Methods
  const exportData = () => {
    // Handle data export
    systemStore.showNotification('Data export started', 'info')
  }

  const refreshAll = async () => {
    systemStore.setGlobalLoading(true, 'Refreshing all data...')
    try {
      await Promise.all([
        systemStore.fetchSystemStats(),
        deviceStore.fetchDevices(),
        alertStore.fetchAlerts()
      ])
      systemStore.showNotification('All data refreshed successfully', 'success')
    } catch (error) {
      systemStore.showNotification('Failed to refresh data', 'error')
    } finally {
      systemStore.setGlobalLoading(false)
    }
  }

  // Lifecycle
  onMounted(async () => {
    // Initialize dashboard data
    await Promise.all([
      systemStore.fetchSystemStats(),
      deviceStore.fetchDevices(),
      alertStore.fetchAlerts()
    ])
  })

  onUnmounted(() => {
    // Cleanup if needed
  })
</script>

<style scoped>
  .dashboard-container {
    min-height: 100vh;
    background: linear-gradient(135deg,
        rgba(var(--v-theme-primary), 0.02) 0%,
        rgba(var(--v-theme-surface), 1) 100%);
  }

  .dashboard-card {
    backdrop-filter: blur(10px);
    border: 1px solid rgba(var(--v-border-color), 0.12);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
    transition: all 0.3s ease;
  }

  .dashboard-card:hover {
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
    transform: translateY(-2px);
  }

  .v-speed-dial {
    position: fixed !important;
    bottom: 24px;
    right: 24px;
    z-index: 1000;
  }

  @media (max-width: 768px) {
    .dashboard-container {
      padding: 8px !important;
    }

    .v-speed-dial {
      bottom: 16px;
      right: 16px;
    }
  }
</style>
