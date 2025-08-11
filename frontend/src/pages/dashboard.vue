<template>
  <div class="modern-dashboard">
    <!-- Dashboard Header -->
    <div class="dashboard-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2 text-gradient">Air Quality Dashboard</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Real-time monitoring • {{ currentTime }} • {{ selectedDeviceName }}
          </p>
        </div>

        <div class="d-flex align-center ga-3">
          <!-- Enhanced Connection Status -->
          <v-card class="px-4 py-2" variant="tonal" :color="appStore.connected ? 'success' : 'error'">
            <div class="d-flex align-center">
              <v-avatar size="8" :color="appStore.connected ? 'success' : 'error'" class="me-2">
                <div class="pulse-dot" v-if="appStore.connected"></div>
              </v-avatar>
              <span class="text-body-2 font-weight-medium">
                {{ appStore.connected ? 'Live Connection' : 'Connection Lost' }}
              </span>
            </div>
          </v-card>

          <!-- Quick Actions Menu -->
          <v-menu>
            <template v-slot:activator="{ props }">
              <v-btn v-bind="props" icon="mdi-dots-vertical" variant="text" />
            </template>
            <v-list>
              <v-list-item @click="exportData" prepend-icon="mdi-download">
                <v-list-item-title>Export Data</v-list-item-title>
              </v-list-item>
              <v-list-item @click="refreshData" prepend-icon="mdi-refresh">
                <v-list-item-title>Refresh</v-list-item-title>
              </v-list-item>
              <v-list-item @click="openSettings" prepend-icon="mdi-cog">
                <v-list-item-title>Settings</v-list-item-title>
              </v-list-item>
            </v-list>
          </v-menu>
        </div>
      </div>
    </div>

    <!-- Enhanced Overview Cards -->
    <v-row class="mb-6">
      <v-col
        v-for="(card, index) in overviewCards"
        :key="card.title"
        cols="12"
        md="3"
        sm="6"
        class="fade-in-up"
        :style="`animation-delay: ${index * 0.1}s`"
      >
        <v-card
          class="overview-card widget-container interactive h-100"
          :color="card.color"
          variant="tonal"
          @click="onCardClick(card)"
        >
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between mb-3">
              <div class="card-icon-wrapper" :class="`bg-${card.color}`">
                <v-icon :icon="card.icon" size="24" color="white" />
              </div>
              <v-chip
                v-if="card.trend !== null"
                size="small"
                :color="card.trend > 0 ? 'error' : 'success'"
                variant="flat"
              >
                <v-icon
                  :icon="card.trend > 0 ? 'mdi-trending-up' : 'mdi-trending-down'"
                  size="16"
                  start
                />
                {{ Math.abs(card.trend) }}%
              </v-chip>
            </div>

            <div class="card-value text-h4 font-weight-bold mb-1">
              {{ card.value }}
            </div>

            <div class="card-title text-subtitle-2 text-medium-emphasis">
              {{ card.title }}
            </div>

            <!-- Mini sparkline for trend visualization -->
            <div v-if="card.type === 'metric'" class="card-sparkline mt-3">
              <div class="sparkline-container">
                <div class="sparkline-bar" :style="`width: ${getSparklineWidth(card)}%; background: rgb(var(--v-theme-${card.color}))`"></div>
              </div>
            </div>
          </v-card-text>

          <!-- Hover overlay -->
          <div class="card-hover-overlay">
            <v-btn icon="mdi-arrow-right" size="small" variant="text" />
          </div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Main Dashboard Grid -->
    <v-row>
      <!-- AQI Gauge -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" elevation="2" variant="elevated">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Air Quality Index</span>
            <v-chip v-if="currentData" :color="getAQIColor(currentData.measurements.aqi)" size="small">
              {{ getAQICategory(currentData.measurements.aqi) }}
            </v-chip>
          </v-card-title>
          <v-card-text>
            <AQIGauge :device-name="selectedDeviceName" :value="currentData?.measurements.aqi || 0" />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Environmental Metrics -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" elevation="2" variant="elevated">
          <v-card-title>Environmental Conditions</v-card-title>
          <v-card-text>
            <EnvironmentalPanel v-if="currentEnvironmentalData" :data="currentEnvironmentalData" />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Health Score -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" elevation="2" variant="elevated">
          <v-card-title>Health Impact</v-card-title>
          <v-card-text>
            <HealthScore
              :category="currentHealthCategory"
              :concerns="currentConcerns"
              :recommendations="recommendations"
              :score="currentHealthScore"
            />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Real-time Chart -->
      <v-col cols="12" lg="8">
        <v-card elevation="2" variant="elevated">
          <v-card-title>Real-time Trends</v-card-title>
          <v-card-text>
            <RealTimeChart :data="appStore.recentChartData" />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Device Map -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" elevation="2" variant="elevated">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Device Locations</span>
            <v-btn icon="mdi-fullscreen" size="small" to="/map" variant="text">
              <v-icon icon="mdi-fullscreen" />
              <v-tooltip activator="parent">View Full Map</v-tooltip>
            </v-btn>
          </v-card-title>
          <v-card-text>
            <DeviceMap
              :devices="appStore.devices"
              :height="400"
              :selected-device="appStore.selectedDevice"
              @device-selected="appStore.selectDevice"
            />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Active Alerts -->
      <v-col cols="12">
        <v-card elevation="2" variant="elevated">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Active Alerts</span>
            <v-chip
              v-if="appStore.activeAlerts.length > 0"
              color="error"
              size="small"
              :text="appStore.activeAlerts.length.toString()"
            />
          </v-card-title>

          <v-card-text v-if="appStore.activeAlerts.length === 0" class="text-center py-8">
            <v-icon class="mb-4" color="success" icon="mdi-check-circle" size="64" />
            <div class="text-h6 text-success">All systems normal</div>
            <div class="text-subtitle-2 text-medium-emphasis">No active alerts</div>
          </v-card-text>

          <v-list v-else density="compact">
            <v-list-item v-for="alert in appStore.activeAlerts.slice(0, 5)" :key="alert.id" class="alert-item">
              <template #prepend>
                <v-avatar :color="getSeverityColor(alert.severity)" size="32">
                  <v-icon :icon="getSeverityIcon(alert.severity)" size="16" />
                </v-avatar>
              </template>

              <v-list-item-title class="font-weight-medium">
                {{ alert.deviceName }}
              </v-list-item-title>

              <v-list-item-subtitle>
                {{ alert.message }}
              </v-list-item-subtitle>

              <template #append>
                <div class="d-flex align-center ga-2">
                  <div class="text-right me-3">
                    <div class="text-caption text-medium-emphasis">
                      {{ formatTime(alert.timestamp) }}
                    </div>
                    <v-chip :color="getSeverityColor(alert.severity)" size="x-small" :text="alert.severity" />
                  </div>
                  <v-btn
                    color="success"
                    icon="mdi-check"
                    size="small"
                    variant="tonal"
                    @click="appStore.acknowledgeAlert(alert.id)"
                  />
                </div>
              </template>
            </v-list-item>
          </v-list>

          <v-card-actions v-if="appStore.activeAlerts.length > 5">
            <v-spacer />
            <v-btn color="primary" text="View All Alerts" to="/alerts" variant="text" />
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import AQIGauge from '~/components/AQIGauge.vue'
  import DeviceMap from '~/components/DeviceMap.vue'
  import EnvironmentalPanel from '~/components/EnvironmentalPanel.vue'
  import HealthScore from '~/components/HealthScore.vue'
  import RealTimeChart from '~/components/RealTimeChart.vue'
  import { useAppStore } from '~/stores/app'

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
      pressure: currentData.value.measurements.pressure,
    }
  })

  const currentHealthScore = computed(() => currentData.value?.analytics.healthIndex.score || 0)
  const currentHealthCategory = computed(() => currentData.value?.analytics.healthIndex.category || 'Unknown')
  const currentConcerns = computed(() => currentData.value?.analytics.healthIndex.primaryConcerns || [])
  const recommendations = computed(() => currentData.value?.analytics.recommendations || [])

  const overviewCards = computed(() => [
    {
      title: 'Average AQI',
      value: appStore.averageAQI,
      icon: 'mdi-air-filter',
      color: getAQIColor(appStore.averageAQI),
      trend: -2.5,
      type: 'metric',
      target: '/analytics'
    },
    {
      title: 'Average PM2.5',
      value: `${appStore.averagePM25} μg/m³`,
      icon: 'mdi-molecule',
      color: 'warning',
      trend: 1.2,
      type: 'metric',
      target: '/analytics'
    },
    {
      title: 'Active Alerts',
      value: appStore.activeAlerts.length,
      icon: 'mdi-alert',
      color: appStore.activeAlerts.length > 0 ? 'error' : 'success',
      trend: null,
      type: 'count',
      target: '/alerts'
    },
    {
      title: 'Online Devices',
      value: `${appStore.onlineDevices.length}/${appStore.devices.length}`,
      icon: 'mdi-wifi',
      color: 'info',
      trend: null,
      type: 'status',
      target: '/devices'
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

  // Enhanced utility functions
  const onCardClick = (card: any) => {
    if (card.target) {
      // Navigate to the specific page
      window.location.href = card.target
    }
  }

  const getSparklineWidth = (card: any) => {
    if (card.type === 'metric') {
      // Calculate percentage based on card value and some reasonable max
      const numericValue = typeof card.value === 'string' ?
        parseFloat(card.value.replace(/[^0-9.]/g, '')) : card.value
      return Math.min((numericValue / 200) * 100, 100) // Assuming 200 as max for AQI/PM2.5
    }
    return 50
  }

  const exportData = () => {
    console.log('Exporting dashboard data...')
    // Implement data export functionality
  }

  const refreshData = async () => {
    try {
      await appStore.loadInitialData()
    } catch (error) {
      console.error('Failed to refresh data:', error)
    }
  }

  const openSettings = () => {
    console.log('Opening settings...')
    // Navigate to settings page or open settings dialog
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
		padding: var(--grid-spacing);
		max-width: 1600px;
		margin: 0 auto;
		min-height: 100vh;
	}

	.dashboard-header {
		background: var(--gradient-primary);
		border-radius: var(--border-radius-xxl);
		padding: 32px;
		backdrop-filter: var(--backdrop-blur);
		border: 1px solid rgba(var(--v-border-color), 0.2);
		box-shadow: var(--shadow-lg);
		position: relative;
		overflow: hidden;
	}

	.dashboard-header::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.02'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
		pointer-events: none;
	}

	.text-gradient {
		background: linear-gradient(135deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-secondary)));
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
		background-clip: text;
	}

	.pulse-dot {
		width: 100%;
		height: 100%;
		border-radius: 50%;
		background: currentColor;
		animation: pulse-glow 2s infinite;
	}

	@keyframes pulse-glow {
		0%, 100% {
			opacity: 1;
			transform: scale(1);
		}
		50% {
			opacity: 0.7;
			transform: scale(1.2);
		}
	}

	.overview-card {
		transition: var(--transition-default);
		border-radius: var(--border-radius-lg);
		position: relative;
		overflow: hidden;
		cursor: pointer;
	}

	.overview-card:hover {
		transform: translateY(-8px) scale(1.02);
		box-shadow: var(--shadow-xl);
	}

	.overview-card.interactive:hover .card-hover-overlay {
		opacity: 1;
		transform: translateY(0);
	}

	.card-icon-wrapper {
		width: 48px;
		height: 48px;
		border-radius: var(--border-radius-md);
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: var(--shadow-md);
		position: relative;
		overflow: hidden;
	}

	.card-icon-wrapper::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.1));
		border-radius: inherit;
	}

	.card-value {
		font-feature-settings: 'tnum';
		letter-spacing: -0.02em;
		color: rgb(var(--v-theme-on-surface));
	}

	.card-sparkline {
		height: 40px;
		opacity: 0.7;
		transition: var(--transition-default);
	}

	.overview-card:hover .card-sparkline {
		opacity: 1;
	}

	.sparkline-container {
		height: 6px;
		background: rgba(var(--v-theme-surface-variant), 0.3);
		border-radius: 3px;
		overflow: hidden;
		position: relative;
	}

	.sparkline-bar {
		height: 100%;
		border-radius: 3px;
		transition: var(--transition-default);
		background: linear-gradient(90deg, rgba(var(--v-theme-primary), 0.6), rgba(var(--v-theme-primary), 1));
		position: relative;
	}

	.sparkline-bar::after {
		content: '';
		position: absolute;
		top: 0;
		right: 0;
		width: 4px;
		height: 100%;
		background: rgba(255, 255, 255, 0.5);
		border-radius: 0 3px 3px 0;
	}

	.card-hover-overlay {
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		background: rgba(var(--v-theme-primary), 0.1);
		backdrop-filter: blur(2px);
		display: flex;
		align-items: center;
		justify-content: center;
		opacity: 0;
		transform: translateY(10px);
		transition: var(--transition-default);
		pointer-events: none;
	}

	.alert-item {
		border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
		transition: var(--transition-fast);
		padding: 16px;
	}

	.alert-item:hover {
		background: rgba(var(--v-theme-surface), 0.5);
		transform: translateX(4px);
	}

	.alert-item:last-child {
		border-bottom: none;
	}

	/* Enhanced card styles */
	:deep(.v-card) {
		backdrop-filter: var(--backdrop-blur);
		border: 1px solid rgba(var(--v-border-color), 0.1);
		transition: var(--transition-default);
	}

	:deep(.v-card:hover) {
		border-color: rgba(var(--v-theme-primary), 0.2);
	}

	:deep(.v-card-title) {
		font-weight: 600;
		padding: 24px 24px 16px;
		font-size: 1.125rem;
	}

	:deep(.v-card-text) {
		padding: 24px;
	}

	/* Animation utilities */
	.fade-in-up {
		animation: fadeInUp 0.6s ease-out both;
	}

	@keyframes fadeInUp {
		from {
			opacity: 0;
			transform: translateY(30px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	/* Responsive design */
	@media (max-width: 768px) {
		.modern-dashboard {
			padding: 16px;
		}

		.dashboard-header {
			padding: 24px;
			border-radius: var(--border-radius-lg);
		}

		.overview-card:hover {
			transform: translateY(-4px);
		}
	}

	@media (max-width: 480px) {
		.dashboard-header {
			padding: 20px;
		}

		:deep(.v-card-title) {
			padding: 20px 20px 12px;
			font-size: 1rem;
		}

		:deep(.v-card-text) {
			padding: 20px;
		}
	}
</style>
