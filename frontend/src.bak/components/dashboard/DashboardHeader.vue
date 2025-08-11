<template>
	<div class="dashboard-header mb-6">
		<v-row align="center" class="mb-4">
			<v-col cols="12" md="6">
				<div class="welcome-section">
					<h1 class="text-h4 font-weight-bold mb-1">
						<v-icon size="32" class="me-2" color="primary">mdi-view-dashboard</v-icon>
						IoT Dashboard
					</h1>
					<p class="text-subtitle-1 text-medium-emphasis mb-0">
						{{ welcomeMessage }}
					</p>
					<div class="d-flex align-center mt-2">
						<v-chip size="small" :color="connectionColor" variant="flat" class="me-2">
							<v-icon start size="16">{{ connectionIcon }}</v-icon>
							{{ connectionStatus }}
						</v-chip>
						<span class="text-caption text-medium-emphasis">
							Last updated: {{ formattedLastUpdate }}
						</span>
					</div>
				</div>
			</v-col>

			<v-col cols="12" md="6" class="text-md-end">
				<div class="action-buttons">
					<v-btn variant="outlined" color="primary" class="me-2" @click="refreshAll"
						:loading="systemStore.globalLoading">
						<v-icon start>mdi-refresh</v-icon>
						Refresh
					</v-btn>

					<v-btn variant="flat" color="primary" @click="openSettings">
						<v-icon start>mdi-cog</v-icon>
						Settings
					</v-btn>
				</div>
			</v-col>
		</v-row>

		<!-- System Status Banner -->
		<v-alert v-if="showSystemAlert" :type="systemAlertType" variant="tonal" border="start" closable
			@click:close="dismissSystemAlert" class="mb-4">
			<template #prepend>
				<v-icon>{{ systemAlertIcon }}</v-icon>
			</template>

			<div class="d-flex align-center">
				<div class="flex-grow-1">
					<div class="text-subtitle-2 mb-1">{{ systemAlertTitle }}</div>
					<div class="text-body-2">{{ systemAlertMessage }}</div>
				</div>

				<v-btn v-if="systemAlertAction" variant="outlined" size="small" @click="systemAlertAction.handler" class="ml-4">
					{{ systemAlertAction.label }}
				</v-btn>
			</div>
		</v-alert>

		<!-- Quick Metrics Bar -->
		<v-card variant="tonal" class="metrics-bar">
			<v-card-text class="pa-3">
				<v-row align="center" no-gutters>
					<v-col cols="12" sm="6" md="3" class="text-center">
						<div class="metric-item">
							<div class="text-h6 font-weight-bold">{{ systemStore.uptime }}s</div>
							<div class="text-caption text-medium-emphasis">System Uptime</div>
						</div>
					</v-col>

					<v-col cols="12" sm="6" md="3" class="text-center">
						<div class="metric-item">
							<div class="text-h6 font-weight-bold">{{ dataPointsPerSecond }}/s</div>
							<div class="text-caption text-medium-emphasis">Data Points</div>
						</div>
					</v-col>

					<v-col cols="12" sm="6" md="3" class="text-center">
						<div class="metric-item">
							<div class="text-h6 font-weight-bold">{{ responseTime }}ms</div>
							<div class="text-caption text-medium-emphasis">Avg Response</div>
						</div>
					</v-col>

					<v-col cols="12" sm="6" md="3" class="text-center">
						<div class="metric-item">
							<div class="text-h6 font-weight-bold">{{ errorRate }}%</div>
							<div class="text-caption text-medium-emphasis">Error Rate</div>
						</div>
					</v-col>
				</v-row>
			</v-card-text>
		</v-card>
	</div>
</template>

<script lang="ts" setup>
	import { computed, ref, onMounted } from 'vue'
	import { useRouter } from 'vue-router'
	import { useSystemStore } from '@/stores/system'
	import { useDeviceStore } from '@/stores/devices'
	import { useAlertStore } from '@/stores/alerts'
	import { format } from 'date-fns'

	// Stores
	const systemStore = useSystemStore()
	const deviceStore = useDeviceStore()
	const alertStore = useAlertStore()
	const router = useRouter()

	// Local state
	const showSystemAlert = ref(false)
	const systemAlertDismissed = ref(false)

	// Computed properties
	const welcomeMessage = computed(() => {
		const hour = new Date().getHours()
		let greeting = 'Good morning'

		if (hour >= 12 && hour < 17) greeting = 'Good afternoon'
		else if (hour >= 17) greeting = 'Good evening'

		return `${greeting}! Monitor your IoT devices in real-time.`
	})

	const connectionStatus = computed(() => {
		const status = systemStore.connectionStatus
		return status.charAt(0).toUpperCase() + status.slice(1)
	})

	const connectionColor = computed(() => {
		switch (systemStore.connectionStatus) {
			case 'connected': return 'success'
			case 'connecting': return 'warning'
			default: return 'error'
		}
	})

	const connectionIcon = computed(() => {
		switch (systemStore.connectionStatus) {
			case 'connected': return 'mdi-wifi'
			case 'connecting': return 'mdi-loading mdi-spin'
			default: return 'mdi-wifi-off'
		}
	})

	const formattedLastUpdate = computed(() => {
		const lastUpdate = deviceStore.lastUpdated || systemStore.healthData?.timestamp
		if (!lastUpdate) return 'Never'

		const date = typeof lastUpdate === 'string' ? new Date(lastUpdate) : lastUpdate
		return format(date, 'MMM d, yyyy HH:mm:ss')
	})

	const dataPointsPerSecond = computed(() => {
		// Calculate from health data
		return systemStore.healthData?.performance?.requestsPerMinute
			? Math.round(systemStore.healthData.performance.requestsPerMinute / 60)
			: 0
	})

	const responseTime = computed(() => {
		return systemStore.healthData?.performance?.averageResponseTime || 0
	})

	const errorRate = computed(() => {
		return systemStore.healthData?.performance?.errorRate || 0
	})

	// System alert logic
	const systemAlertType = computed(() => {
		if (systemStore.connectionStatus === 'disconnected') return 'error'
		if (alertStore.criticalAlerts.length > 0) return 'error'
		if (alertStore.warningAlerts.length > 5) return 'warning'
		if (deviceStore.offlineDevices.length > 0) return 'warning'
		return 'info'
	})

	const systemAlertTitle = computed(() => {
		if (systemStore.connectionStatus === 'disconnected') return 'Connection Lost'
		if (alertStore.criticalAlerts.length > 0) return 'Critical Alerts'
		if (alertStore.warningAlerts.length > 5) return 'Multiple Warnings'
		if (deviceStore.offlineDevices.length > 0) return 'Devices Offline'
		return 'System Status'
	})

	const systemAlertMessage = computed(() => {
		if (systemStore.connectionStatus === 'disconnected') {
			return 'Unable to connect to IoT server. Real-time data is unavailable.'
		}
		if (alertStore.criticalAlerts.length > 0) {
			return `${alertStore.criticalAlerts.length} critical alerts require immediate attention.`
		}
		if (alertStore.warningAlerts.length > 5) {
			return `${alertStore.warningAlerts.length} warning alerts detected across your devices.`
		}
		if (deviceStore.offlineDevices.length > 0) {
			return `${deviceStore.offlineDevices.length} devices are currently offline.`
		}
		return 'All systems operating normally.'
	})

	const systemAlertIcon = computed(() => {
		if (systemStore.connectionStatus === 'disconnected') return 'mdi-wifi-off'
		if (alertStore.criticalAlerts.length > 0) return 'mdi-alert-circle'
		if (alertStore.warningAlerts.length > 5) return 'mdi-alert'
		if (deviceStore.offlineDevices.length > 0) return 'mdi-devices'
		return 'mdi-check-circle'
	})

	const systemAlertAction = computed(() => {
		if (systemStore.connectionStatus === 'disconnected') {
			return {
				label: 'Retry Connection',
				handler: () => systemStore.initializeConnection()
			}
		}
		if (alertStore.criticalAlerts.length > 0 || alertStore.warningAlerts.length > 5) {
			return {
				label: 'View Alerts',
				handler: () => router.push('/alerts')
			}
		}
		if (deviceStore.offlineDevices.length > 0) {
			return {
				label: 'Check Devices',
				handler: () => router.push('/devices')
			}
		}
		return null
	})

	// Update system alert visibility
	const updateSystemAlert = () => {
		if (systemAlertDismissed.value) return

		showSystemAlert.value =
			systemStore.connectionStatus === 'disconnected' ||
			alertStore.criticalAlerts.length > 0 ||
			alertStore.warningAlerts.length > 5 ||
			deviceStore.offlineDevices.length > 0
	}

	// Methods
	const refreshAll = async () => {
		try {
			await Promise.all([
				systemStore.fetchSystemStats(),
				systemStore.fetchHealthData(),
				deviceStore.fetchDevices(),
				alertStore.fetchAlerts()
			])
		} catch (error) {
			console.error('Failed to refresh data:', error)
		}
	}

	const openSettings = () => {
		router.push('/settings')
	}

	const dismissSystemAlert = () => {
		systemAlertDismissed.value = true
		showSystemAlert.value = false

		// Reset dismissal after 5 minutes
		setTimeout(() => {
			systemAlertDismissed.value = false
			updateSystemAlert()
		}, 5 * 60 * 1000)
	}

	// Lifecycle
	onMounted(() => {
		updateSystemAlert()

		// Watch for changes and update alert
		const interval = setInterval(updateSystemAlert, 10000) // Check every 10 seconds

		// Cleanup on unmount
		return () => clearInterval(interval)
	})
</script>

<style scoped>
	.dashboard-header {
		position: relative;
	}

	.welcome-section {
		animation: fadeInUp 0.6s ease-out;
	}

	.action-buttons {
		animation: fadeInDown 0.6s ease-out;
	}

	.metrics-bar {
		backdrop-filter: blur(8px);
		border: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.metric-item {
		padding: 8px;
		transition: transform 0.2s ease;
	}

	.metric-item:hover {
		transform: scale(1.05);
	}

	@keyframes fadeInUp {
		from {
			opacity: 0;
			transform: translateY(20px);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes fadeInDown {
		from {
			opacity: 0;
			transform: translateY(-20px);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (max-width: 768px) {
		.action-buttons {
			text-align: left !important;
			margin-top: 16px;
		}

		.metric-item {
			margin-bottom: 8px;
		}
	}
</style>
