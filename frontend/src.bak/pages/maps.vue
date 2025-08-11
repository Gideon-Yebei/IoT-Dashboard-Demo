<template>
	<div class="maps-page">
		<!-- Page Header -->
		<v-row class="align-center mb-6">
			<v-col>
				<h2 class="text-h4 font-weight-bold">Maps & Locations</h2>
				<p class="text-subtitle-1 text-medium-emphasis mt-1">
					Rea	return {
		totalDevices: devices.length,
		onlineDevices: devices.filter((d: any) => d.isOnline).length,
		warningDevices: devices.filter((d: any) =>
			alerts.some((a: any) => a.deviceId === d.id && a.severity === 'warning' && a.isActive)
		).length,
		criticalDevices: devices.filter((d: any) =>
			alerts.some((a: any) => a.deviceId === d.id &&
				(a.severity === 'critical' || a.severity === 'error') && a.isActive)
		).lengthualization of device locations and environmental data
				</p>
			</v-col>
		</v-row>

		<!-- Map Controls -->
		<v-card class="mb-6">
			<v-card-text>
				<v-row class="align-center">
					<v-col cols="12" md="3">
						<v-select v-model="selectedView" :items="viewOptions" label="Map View" variant="outlined" density="compact"
							hide-details />
					</v-col>

					<v-col cols="12" md="3">
						<v-select v-model="selectedMetric" :items="metricOptions" label="Display Metric" variant="outlined"
							density="compact" hide-details />
					</v-col>

					<v-col cols="12" md="3">
						<v-select v-model="selectedTimeRange" :items="timeRangeOptions" label="Time Range" variant="outlined"
							density="compact" hide-details />
					</v-col>

					<v-col cols="12" md="3" class="d-flex ga-2">
						<v-btn variant="outlined" @click="refreshData" :loading="loading">
							<v-icon start>mdi-refresh</v-icon>
							Refresh
						</v-btn>

						<v-btn variant="outlined" @click="exportMap">
							<v-icon start>mdi-download</v-icon>
							Export
						</v-btn>
					</v-col>
				</v-row>
			</v-card-text>
		</v-card>

		<!-- Main Map View -->
		<v-row>
			<v-col cols="12" lg="8">
				<v-card>
					<v-card-title class="d-flex align-center justify-space-between">
						<span>Device Locations</span>

						<div class="d-flex align-center ga-2">
							<v-chip :color="connectionStatus === 'connected' ? 'success' : 'error'" size="small" variant="elevated">
								<v-icon start size="12">
									{{ connectionStatus === 'connected' ? 'mdi-wifi' : 'mdi-wifi-off' }}
								</v-icon>
								{{ connectionStatus }}
							</v-chip>

							<v-btn icon variant="text" size="small" @click="toggleFullscreen">
								<v-icon>mdi-fullscreen</v-icon>
							</v-btn>
						</div>
					</v-card-title>

					<v-card-text class="pa-0">
						<AirQualityMap :height="mapHeight" @device-select="selectDevice" />
					</v-card-text>
				</v-card>
			</v-col>

			<!-- Side Panel -->
			<v-col cols="12" lg="4">
				<!-- Selected Device Info -->
				<v-card v-if="selectedDevice" class="mb-4">
					<v-card-title class="d-flex align-center justify-space-between">
						<span>Device Details</span>

						<v-btn icon variant="text" size="small" @click="selectedDevice = null">
							<v-icon>mdi-close</v-icon>
						</v-btn>
					</v-card-title>

					<v-card-text>
						<div class="device-info">
							<div class="d-flex align-center mb-3">
								<v-avatar :color="selectedDevice.isOnline ? 'success' : 'error'" size="40" class="me-3">
									<v-icon color="white">{{ getDeviceIcon(selectedDevice.type) }}</v-icon>
								</v-avatar>

								<div>
									<h4 class="text-h6">{{ selectedDevice.name }}</h4>
									<p class="text-body-2 text-medium-emphasis mb-0">
										{{ selectedDevice.location.name }}
									</p>
								</div>
							</div>

							<!-- Current Readings -->
							<div class="readings-grid">
								<div v-for="(reading, key) in getCurrentReadings(selectedDevice.id)" :key="key" class="reading-item">
									<div class="text-caption text-medium-emphasis">{{ formatMetricName(key) }}</div>
									<div class="text-h6">
										{{ reading.value.toFixed(1) }}
										<span class="text-body-2 text-medium-emphasis">{{ reading.unit }}</span>
									</div>
								</div>
							</div>

							<!-- Quick Actions -->
							<v-divider class="my-4" />

							<div class="d-flex ga-2">
								<v-btn variant="outlined" size="small" @click="viewDeviceDetails(selectedDevice.id)">
									View Details
								</v-btn>

								<v-btn variant="outlined" size="small" @click="configureDevice(selectedDevice.id)">
									Configure
								</v-btn>
							</div>
						</div>
					</v-card-text>
				</v-card>

				<!-- Region Statistics -->
				<v-card class="mb-4">
					<v-card-title>Region Statistics</v-card-title>

					<v-card-text>
						<div class="stats-grid">
							<div class="stat-item">
								<div class="text-h4 text-primary">{{ regionStats.totalDevices }}</div>
								<div class="text-body-2 text-medium-emphasis">Total Devices</div>
							</div>

							<div class="stat-item">
								<div class="text-h4 text-success">{{ regionStats.onlineDevices }}</div>
								<div class="text-body-2 text-medium-emphasis">Online</div>
							</div>

							<div class="stat-item">
								<div class="text-h4 text-warning">{{ regionStats.warningDevices }}</div>
								<div class="text-body-2 text-medium-emphasis">Warnings</div>
							</div>

							<div class="stat-item">
								<div class="text-h4 text-error">{{ regionStats.criticalDevices }}</div>
								<div class="text-body-2 text-medium-emphasis">Critical</div>
							</div>
						</div>
					</v-card-text>
				</v-card>

				<!-- Data Quality Indicators -->
				<v-card>
					<v-card-title>Data Quality</v-card-title>

					<v-card-text>
						<div class="quality-indicators">
							<div v-for="indicator in dataQualityIndicators" :key="indicator.name" class="quality-item mb-3">
								<div class="d-flex align-center justify-space-between mb-1">
									<span class="text-body-2">{{ indicator.name }}</span>
									<span class="text-body-2 font-weight-bold">{{ indicator.value }}%</span>
								</div>

								<v-progress-linear :model-value="indicator.value" :color="indicator.color" height="8" rounded />
							</div>
						</div>
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>
	</div>
</template>

<script lang="ts" setup>
	import { ref, computed, onMounted } from 'vue'
	import { useRouter } from 'vue-router'
	import { useDeviceStore } from '@/stores/devices'
	import { useAlertStore } from '@/stores/alerts'
	import { useSystemStore } from '@/stores/system'
	import AirQualityMap from '@/components/maps/AirQualityMap.vue'

	// Router
	const router = useRouter()

	// Stores
	const deviceStore = useDeviceStore()
	const alertStore = useAlertStore()
	const systemStore = useSystemStore()

	// Local state
	const selectedDevice = ref<any>(null)
	const selectedView = ref('overview')
	const selectedMetric = ref('aqi')
	const selectedTimeRange = ref('1h')
	const loading = ref(false)
	const mapHeight = ref(500)

	// Options
	const viewOptions = [
		{ title: 'Overview', value: 'overview' },
		{ title: 'Air Quality', value: 'air_quality' },
		{ title: 'Temperature', value: 'temperature' },
		{ title: 'Humidity', value: 'humidity' }
	]

	const metricOptions = [
		{ title: 'Air Quality Index', value: 'aqi' },
		{ title: 'Temperature', value: 'temperature' },
		{ title: 'Humidity', value: 'humidity' },
		{ title: 'PM2.5', value: 'pm25' },
		{ title: 'PM10', value: 'pm10' },
		{ title: 'CO2', value: 'co2' }
	]

	const timeRangeOptions = [
		{ title: 'Last Hour', value: '1h' },
		{ title: 'Last 6 Hours', value: '6h' },
		{ title: 'Last 24 Hours', value: '24h' },
		{ title: 'Last 7 Days', value: '7d' }
	]

	// Computed properties
	const connectionStatus = computed(() =>
		systemStore.status.websocket.connected ? 'connected' : 'disconnected'
	)

	const regionStats = computed(() => {
		const devices = deviceStore.devices
		const alerts = alertStore.alerts

		return {
			totalDevices: devices.length,
			onlineDevices: devices.filter(d => d.isOnline).length,
			warningDevices: devices.filter(d =>
				alerts.some(a => a.deviceId === d.id && a.severity === 'warning' && a.isActive)
			).length,
			criticalDevices: devices.filter(d =>
				alerts.some(a => a.deviceId === d.id &&
					(a.severity === 'critical' || a.severity === 'error') && a.isActive)
			).length
		}
	})

	const dataQualityIndicators = computed(() => [
		{
			name: 'Data Completeness',
			value: Math.round(Math.random() * 20 + 80), // Simulated
			color: 'success'
		},
		{
			name: 'Measurement Accuracy',
			value: Math.round(Math.random() * 15 + 85), // Simulated
			color: 'info'
		},
		{
			name: 'Network Reliability',
			value: Math.round(Math.random() * 10 + 90), // Simulated
			color: 'primary'
		},
		{
			name: 'Sensor Health',
			value: Math.round(Math.random() * 25 + 75), // Simulated
			color: 'warning'
		}
	])

	// Methods
	const selectDevice = (device: any) => {
		selectedDevice.value = device
	}

	const getDeviceIcon = (type: string) => {
		const icons = {
			air_quality: 'mdi-air-filter',
			temperature: 'mdi-thermometer',
			gas_sensor: 'mdi-gas-cylinder',
			noise_monitor: 'mdi-volume-high',
			water_leak: 'mdi-water-alert'
		}
		return icons[type as keyof typeof icons] || 'mdi-devices'
	}

	const getCurrentReadings = (deviceId: string) => {
		const reading = deviceStore.getLatestReading(deviceId)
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
				unit: units[key as keyof typeof units] || ''
			}
			return acc
		}, {} as Record<string, { value: number; unit: string }>)
	}

	const formatMetricName = (key: string) => {
		const names = {
			aqi: 'AQI',
			temperature: 'Temperature',
			humidity: 'Humidity',
			pm25: 'PM2.5',
			pm10: 'PM10',
			co2: 'CO2'
		}
		return names[key as keyof typeof names] || key.toUpperCase()
	}

	const refreshData = async () => {
		loading.value = true

		try {
			await Promise.all([
				deviceStore.fetchDevices(),
				alertStore.fetchAlerts()
			])
		} catch (error) {
			console.error('Failed to refresh data:', error)
		} finally {
			loading.value = false
		}
	}

	const exportMap = () => {
		// Implement map export functionality
		console.log('Exporting map...')
	}

	const toggleFullscreen = () => {
		mapHeight.value = mapHeight.value === 500 ? 700 : 500
	}

	const viewDeviceDetails = (deviceId: string) => {
		router.push(`/devices/${deviceId}`)
	}

	const configureDevice = (deviceId: string) => {
		router.push(`/devices/${deviceId}/config`)
	}

	// Lifecycle
	onMounted(() => {
		// Initial data load
		if (deviceStore.devices.length === 0) {
			refreshData()
		}
	})
</script>

<style scoped>
	.maps-page {
		padding: 24px;
	}

	.device-info {
		/* Device info styling */
	}

	.readings-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: 16px;
		margin: 16px 0;
	}

	.reading-item {
		text-align: center;
		padding: 12px;
		background: rgba(var(--v-theme-surface), 0.5);
		border-radius: 8px;
		border: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 16px;
	}

	.stat-item {
		text-align: center;
		padding: 16px;
		background: rgba(var(--v-theme-surface), 0.5);
		border-radius: 8px;
		border: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.quality-indicators {
		/* Quality indicators styling */
	}

	.quality-item {
		/* Individual quality item styling */
	}

	/* Responsive design */
	@media (max-width: 960px) {
		.maps-page {
			padding: 16px;
		}

		.readings-grid {
			grid-template-columns: repeat(2, 1fr);
		}

		.stats-grid {
			grid-template-columns: repeat(2, 1fr);
			gap: 12px;
		}
	}

	@media (max-width: 600px) {
		.readings-grid {
			grid-template-columns: 1fr;
		}

		.stats-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
