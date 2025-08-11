<template>
	<div class="alerts-page">
		<!-- Page Header -->
		<v-row class="align-center mb-6">
			<v-col>
				<h2 class="text-h4 font-weight-bold">Alerts & Notifications</h2>
				<p class="text-subtitle-1 text-medium-emphasis mt-1">
					Monitor and manage system alerts in real-time
				</p>
			</v-col>

			<v-col cols="auto">
				<div class="d-flex ga-2">
					<v-btn variant="outlined" @click="markAllAsRead" :disabled="unreadCount === 0">
						<v-icon start>mdi-check-all</v-icon>
						Mark All Read
					</v-btn>

					<v-btn variant="outlined" @click="openAlertSettings">
						<v-icon start>mdi-cog</v-icon>
						Settings
					</v-btn>

					<v-btn color="primary" @click="createAlert">
						<v-icon start>mdi-plus</v-icon>
						Create Alert
					</v-btn>
				</div>
			</v-col>
		</v-row>

		<!-- Alert Statistics -->
		<v-row class="mb-6">
			<v-col v-for="stat in alertStatistics" :key="stat.title" cols="12" sm="6" md="3">
				<v-card class="stat-card" :class="{ 'stat-critical': stat.critical }">
					<v-card-text class="text-center">
						<v-avatar :color="stat.color" size="56" class="mb-3">
							<v-icon color="white" size="28">
								{{ stat.icon }}
							</v-icon>
						</v-avatar>

						<h3 class="text-h4 mb-1">{{ stat.value }}</h3>
						<p class="text-body-2 text-medium-emphasis mb-0">{{ stat.title }}</p>

						<div v-if="stat.trend" class="mt-2">
							<v-chip :color="stat.trend.direction === 'up' ? 'error' : 'success'" size="small" variant="elevated">
								<v-icon start size="12">
									{{ getTrendIcon(stat.trend.direction) }}
								</v-icon>
								{{ stat.trend.value }}%
							</v-chip>
						</div>
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>

		<!-- Filters and Search -->
		<v-card class="mb-6">
			<v-card-text>
				<v-row class="align-center">
					<v-col cols="12" md="4">
						<v-text-field v-model="searchQuery" label="Search alerts..." variant="outlined" density="compact"
							prepend-inner-icon="mdi-magnify" hide-details clearable />
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="selectedSeverity" :items="severityOptions" label="Severity" variant="outlined"
							density="compact" hide-details clearable />
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="selectedStatus" :items="statusOptions" label="Status" variant="outlined"
							density="compact" hide-details clearable />
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="selectedDevice" :items="deviceOptions" label="Device" variant="outlined"
							density="compact" hide-details clearable />
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="selectedTimeRange" :items="timeRangeOptions" label="Time Range" variant="outlined"
							density="compact" hide-details />
					</v-col>
				</v-row>
			</v-card-text>
		</v-card>

		<!-- Alerts List -->
		<v-row>
			<v-col cols="12" lg="8">
				<v-card>
					<v-card-title class="d-flex align-center justify-space-between">
						<span>Alerts ({{ filteredAlerts.length }})</span>

						<div class="d-flex align-center ga-2">
							<v-btn-toggle v-model="viewMode" variant="outlined" divided density="compact">
								<v-btn value="list" size="small">
									<v-icon>mdi-view-list</v-icon>
								</v-btn>
								<v-btn value="card" size="small">
									<v-icon>mdi-view-grid</v-icon>
								</v-btn>
							</v-btn-toggle>

							<v-btn icon variant="text" size="small" @click="refreshAlerts" :loading="loading">
								<v-icon>mdi-refresh</v-icon>
							</v-btn>
						</div>
					</v-card-title>

					<v-divider />

					<!-- List View -->
					<div v-if="viewMode === 'list'">
						<v-list lines="three">
							<template v-for="(alert, index) in paginatedAlerts" :key="alert.id">
								<v-list-item :class="{
									'alert-unread': !alert.isRead,
									'alert-critical': alert.severity === 'critical' || alert.severity === 'error'
								}" @click="selectAlert(alert)">
									<template #prepend>
										<v-avatar :color="getSeverityColor(alert.severity)" size="40">
											<v-icon color="white" size="20">
												{{ getSeverityIcon(alert.severity) }}
											</v-icon>
										</v-avatar>
									</template>

									<v-list-item-title class="d-flex align-center justify-space-between">
										<span>{{ alert.title }}</span>

										<div class="d-flex align-center ga-2">
											<v-chip :color="getSeverityColor(alert.severity)" size="small" variant="elevated">
												{{ alert.severity.toUpperCase() }}
											</v-chip>

											<v-chip v-if="!alert.isRead" color="primary" size="x-small" variant="elevated">
												NEW
											</v-chip>
										</div>
									</v-list-item-title>

									<v-list-item-subtitle>
										<div class="mb-1">{{ alert.message }}</div>
										<div class="text-caption text-medium-emphasis">
											Device: {{ getDeviceName(alert.deviceId) }} •
											{{ formatTimestamp(alert.timestamp) }}
										</div>
									</v-list-item-subtitle>

									<template #append>
										<v-menu>
											<template #activator="{ props }">
												<v-btn icon variant="text" size="small" v-bind="props" @click.stop>
													<v-icon>mdi-dots-vertical</v-icon>
												</v-btn>
											</template>

											<v-list density="compact">
												<v-list-item v-if="!alert.isRead" @click="markAsRead(alert.id)">
													<v-list-item-title>Mark as Read</v-list-item-title>
													<template #prepend>
														<v-icon>mdi-check</v-icon>
													</template>
												</v-list-item>

												<v-list-item v-if="alert.isActive" @click="acknowledgeAlert(alert.id)">
													<v-list-item-title>Acknowledge</v-list-item-title>
													<template #prepend>
														<v-icon>mdi-check-circle</v-icon>
													</template>
												</v-list-item>

												<v-list-item @click="viewAlertDetails(alert)">
													<v-list-item-title>View Details</v-list-item-title>
													<template #prepend>
														<v-icon>mdi-eye</v-icon>
													</template>
												</v-list-item>

												<v-list-item @click="deleteAlert(alert.id)" class="text-error">
													<v-list-item-title>Delete</v-list-item-title>
													<template #prepend>
														<v-icon>mdi-delete</v-icon>
													</template>
												</v-list-item>
											</v-list>
										</v-menu>
									</template>
								</v-list-item>

								<v-divider v-if="index < paginatedAlerts.length - 1" />
							</template>
						</v-list>
					</div>

					<!-- Card View -->
					<div v-else class="pa-4">
						<v-row>
							<v-col v-for="alert in paginatedAlerts" :key="alert.id" cols="12" md="6">
								<v-card :class="{
									'alert-unread': !alert.isRead,
									'alert-critical': alert.severity === 'critical' || alert.severity === 'error'
								}" @click="selectAlert(alert)">
									<v-card-text>
										<div class="d-flex align-center justify-space-between mb-3">
											<v-avatar :color="getSeverityColor(alert.severity)" size="32">
												<v-icon color="white" size="16">
													{{ getSeverityIcon(alert.severity) }}
												</v-icon>
											</v-avatar>

											<div class="d-flex align-center ga-2">
												<v-chip :color="getSeverityColor(alert.severity)" size="small" variant="elevated">
													{{ alert.severity.toUpperCase() }}
												</v-chip>

												<v-chip v-if="!alert.isRead" color="primary" size="x-small" variant="elevated">
													NEW
												</v-chip>
											</div>
										</div>

										<h4 class="text-subtitle-1 mb-2">{{ alert.title }}</h4>
										<p class="text-body-2 text-medium-emphasis mb-3">{{ alert.message }}</p>

										<div class="text-caption text-medium-emphasis">
											Device: {{ getDeviceName(alert.deviceId) }}<br>
											{{ formatTimestamp(alert.timestamp) }}
										</div>
									</v-card-text>
								</v-card>
							</v-col>
						</v-row>
					</div>

					<!-- Pagination -->
					<v-divider />

					<div class="d-flex align-center justify-space-between pa-4">
						<div class="text-body-2 text-medium-emphasis">
							Showing
							{{ (currentPage - 1) * itemsPerPage + 1 }}-{{ Math.min(currentPage * itemsPerPage, filteredAlerts.length) }}
							of {{ filteredAlerts.length }} alerts
						</div>

						<v-pagination v-model="currentPage" :length="totalPages" :total-visible="5" density="compact" />
					</div>
				</v-card>
			</v-col>

			<!-- Side Panel -->
			<v-col cols="12" lg="4">
				<!-- Active Incidents -->
				<v-card class="mb-6">
					<v-card-title>Active Incidents</v-card-title>

					<v-card-text>
						<div v-if="activeIncidents.length === 0" class="text-center py-4">
							<v-icon size="48" color="success" class="mb-2">
								mdi-check-circle
							</v-icon>
							<p class="text-body-2 text-medium-emphasis">No active incidents</p>
						</div>

						<div v-for="incident in activeIncidents" :key="incident.id" class="incident-item mb-3 pa-3"
							style="background: rgba(var(--v-theme-surface), 0.5); border-radius: 8px; border-left: 4px solid rgb(var(--v-theme-error));">
							<div class="d-flex align-center justify-space-between mb-2">
								<h4 class="text-subtitle-2">{{ incident.title }}</h4>
								<v-chip color="error" size="x-small" variant="elevated">
									ACTIVE
								</v-chip>
							</div>

							<p class="text-body-2 text-medium-emphasis mb-2">{{ incident.description }}</p>

							<div class="text-caption text-medium-emphasis">
								Started: {{ formatTimestamp(incident.startTime) }}
							</div>
						</div>
					</v-card-text>
				</v-card>

				<!-- Alert Rules -->
				<v-card class="mb-6">
					<v-card-title class="d-flex align-center justify-space-between">
						<span>Alert Rules</span>

						<v-btn variant="outlined" size="small" @click="manageRules">
							Manage
						</v-btn>
					</v-card-title>

					<v-card-text>
						<div v-for="rule in alertRules" :key="rule.id"
							class="rule-item d-flex align-center justify-space-between mb-3">
							<div>
								<div class="text-body-2 font-weight-bold">{{ rule.name }}</div>
								<div class="text-caption text-medium-emphasis">{{ rule.condition }}</div>
							</div>

							<v-switch v-model="rule.enabled" density="compact" hide-details
								@change="toggleRule(rule.id, rule.enabled)" />
						</div>
					</v-card-text>
				</v-card>

				<!-- Alert History Chart -->
				<v-card>
					<v-card-title>Alert Trends</v-card-title>

					<v-card-text>
						<div class="chart-container">
							<apexchart :options="alertTrendOptions" :series="alertTrendOptions.series" height="200" />
						</div>
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>

		<!-- Alert Detail Dialog -->
		<v-dialog v-model="alertDetailDialog" max-width="600">
			<v-card v-if="selectedAlertDetails">
				<v-card-title class="d-flex align-center justify-space-between">
					<span>Alert Details</span>

					<v-btn icon variant="text" @click="alertDetailDialog = false">
						<v-icon>mdi-close</v-icon>
					</v-btn>
				</v-card-title>

				<v-divider />

				<v-card-text>
					<div class="alert-details">
						<div class="mb-4">
							<div class="d-flex align-center mb-3">
								<v-avatar :color="getSeverityColor(selectedAlertDetails.severity)" size="48" class="me-3">
									<v-icon color="white" size="24">
										{{ getSeverityIcon(selectedAlertDetails.severity) }}
									</v-icon>
								</v-avatar>

								<div>
									<h3 class="text-h6">{{ selectedAlertDetails.title }}</h3>
									<v-chip :color="getSeverityColor(selectedAlertDetails.severity)" size="small" variant="elevated"
										class="mt-1">
										{{ selectedAlertDetails.severity.toUpperCase() }}
									</v-chip>
								</div>
							</div>

							<p class="text-body-1">{{ selectedAlertDetails.message }}</p>
						</div>

						<v-divider class="my-4" />

						<div class="details-grid">
							<div class="detail-item">
								<div class="text-caption text-medium-emphasis">Device</div>
								<div class="text-body-2">{{ getDeviceName(selectedAlertDetails.deviceId) }}</div>
							</div>

							<div class="detail-item">
								<div class="text-caption text-medium-emphasis">Timestamp</div>
								<div class="text-body-2">{{ formatTimestamp(selectedAlertDetails.timestamp) }}</div>
							</div>

							<div class="detail-item">
								<div class="text-caption text-medium-emphasis">Type</div>
								<div class="text-body-2">{{ selectedAlertDetails.type }}</div>
							</div>

							<div class="detail-item">
								<div class="text-caption text-medium-emphasis">Source</div>
								<div class="text-body-2">{{ selectedAlertDetails.source || 'System' }}</div>
							</div>
						</div>

						<v-divider class="my-4" />

						<div class="alert-actions d-flex ga-2">
							<v-btn v-if="!selectedAlertDetails.isRead" variant="outlined"
								@click="markAsRead(selectedAlertDetails.id)">
								Mark as Read
							</v-btn>

							<v-btn v-if="selectedAlertDetails.isActive" color="primary"
								@click="acknowledgeAlert(selectedAlertDetails.id)">
								Acknowledge
							</v-btn>

							<v-btn color="error" variant="outlined" @click="deleteAlert(selectedAlertDetails.id)">
								Delete
							</v-btn>
						</div>
					</div>
				</v-card-text>
			</v-card>
		</v-dialog>
	</div>
</template>

<script lang="ts" setup>
	import { ref, computed, onMounted } from 'vue'
	import { useAlertStore } from '@/stores/alerts'
	import { useDeviceStore } from '@/stores/devices'
	import { useTheme } from 'vuetify'
	import { formatDistanceToNow } from 'date-fns'

	// Stores
	const alertStore = useAlertStore()
	const deviceStore = useDeviceStore()
	const theme = useTheme()

	// Local state
	const searchQuery = ref('')
	const selectedSeverity = ref('')
	const selectedStatus = ref('')
	const selectedDevice = ref('')
	const selectedTimeRange = ref('all')
	const viewMode = ref('list')
	const currentPage = ref(1)
	const itemsPerPage = 10
	const loading = ref(false)
	const alertDetailDialog = ref(false)
	const selectedAlertDetails = ref<any>(null)

	// Options
	const severityOptions = [
		{ title: 'Critical', value: 'critical' },
		{ title: 'Error', value: 'error' },
		{ title: 'Warning', value: 'warning' },
		{ title: 'Info', value: 'info' }
	]

	const statusOptions = [
		{ title: 'Active', value: 'active' },
		{ title: 'Acknowledged', value: 'acknowledged' },
		{ title: 'Resolved', value: 'resolved' }
	]

	const timeRangeOptions = [
		{ title: 'All Time', value: 'all' },
		{ title: 'Last Hour', value: '1h' },
		{ title: 'Last 24 Hours', value: '24h' },
		{ title: 'Last 7 Days', value: '7d' },
		{ title: 'Last 30 Days', value: '30d' }
	]

	// Computed properties
	const deviceOptions = computed(() =>
		deviceStore.devices.map(device => ({
			title: device.name,
			value: device.id
		}))
	)

	const alertStatistics = computed(() => {
		const alerts = alertStore.alerts
		const total = alerts.length
		const active = alerts.filter(a => a.isActive).length
		const critical = alerts.filter(a => a.severity === 'critical' && a.isActive).length
		const unread = alerts.filter(a => !a.isRead).length

		return [
			{
				title: 'Total Alerts',
				value: total.toString(),
				icon: 'mdi-bell',
				color: 'primary',
				trend: { direction: 'up', value: 12 }
			},
			{
				title: 'Active',
				value: active.toString(),
				icon: 'mdi-bell-ring',
				color: 'warning',
				trend: { direction: 'down', value: 8 }
			},
			{
				title: 'Critical',
				value: critical.toString(),
				icon: 'mdi-alert-circle',
				color: 'error',
				critical: true,
				trend: { direction: 'up', value: 25 }
			},
			{
				title: 'Unread',
				value: unread.toString(),
				icon: 'mdi-bell-badge',
				color: 'info',
				trend: { direction: 'down', value: 15 }
			}
		]
	})

	const unreadCount = computed(() =>
		alertStore.alerts.filter(a => !a.isRead).length
	)

	const filteredAlerts = computed(() => {
		let alerts = [...alertStore.alerts]

		// Filter by search query
		if (searchQuery.value) {
			const query = searchQuery.value.toLowerCase()
			alerts = alerts.filter(alert =>
				alert.title.toLowerCase().includes(query) ||
				alert.message.toLowerCase().includes(query) ||
				getDeviceName(alert.deviceId).toLowerCase().includes(query)
			)
		}

		// Filter by severity
		if (selectedSeverity.value) {
			alerts = alerts.filter(alert => alert.severity === selectedSeverity.value)
		}

		// Filter by status
		if (selectedStatus.value) {
			if (selectedStatus.value === 'active') {
				alerts = alerts.filter(alert => alert.isActive)
			} else if (selectedStatus.value === 'acknowledged') {
				alerts = alerts.filter(alert => alert.isAcknowledged)
			} else if (selectedStatus.value === 'resolved') {
				alerts = alerts.filter(alert => alert.isResolved)
			}
		}

		// Filter by device
		if (selectedDevice.value) {
			alerts = alerts.filter(alert => alert.deviceId === selectedDevice.value)
		}

		// Filter by time range
		if (selectedTimeRange.value !== 'all') {
			const now = new Date()
			const ranges = {
				'1h': 60 * 60 * 1000,
				'24h': 24 * 60 * 60 * 1000,
				'7d': 7 * 24 * 60 * 60 * 1000,
				'30d': 30 * 24 * 60 * 60 * 1000
			}

			const range = ranges[selectedTimeRange.value as keyof typeof ranges]
			if (range) {
				alerts = alerts.filter(alert =>
					now.getTime() - new Date(alert.timestamp).getTime() <= range
				)
			}
		}

		// Sort by timestamp (newest first)
		return alerts.sort((a, b) =>
			new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
		)
	})

	const totalPages = computed(() =>
		Math.ceil(filteredAlerts.value.length / itemsPerPage)
	)

	const paginatedAlerts = computed(() => {
		const start = (currentPage.value - 1) * itemsPerPage
		const end = start + itemsPerPage
		return filteredAlerts.value.slice(start, end)
	})

	const activeIncidents = computed(() => [
		{
			id: '1',
			title: 'High PM2.5 Levels',
			description: 'Multiple sensors reporting elevated particulate matter',
			startTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
		}
	])

	const alertRules = ref([
		{
			id: '1',
			name: 'High Temperature Alert',
			condition: 'Temperature > 35°C',
			enabled: true
		},
		{
			id: '2',
			name: 'Poor Air Quality',
			condition: 'AQI > 150',
			enabled: true
		},
		{
			id: '3',
			name: 'Device Offline',
			condition: 'No data for 10 minutes',
			enabled: false
		}
	])

	const alertTrendOptions = computed(() => ({
		chart: {
			type: 'area',
			toolbar: { show: false },
			background: 'transparent'
		},
		theme: {
			mode: theme.global.current.value.dark ? 'dark' : 'light'
		},
		stroke: {
			curve: 'smooth',
			width: 2
		},
		xaxis: {
			type: 'datetime',
			labels: { show: false }
		},
		yaxis: {
			labels: { show: false }
		},
		grid: { show: false },
		legend: { show: false },
		series: [{
			name: 'Alerts',
			data: generateAlertTrendData()
		}]
	}))

	// Methods
	const getTrendIcon = (direction: string) => {
		switch (direction) {
			case 'up': return 'mdi-trending-up'
			case 'down': return 'mdi-trending-down'
			default: return 'mdi-trending-neutral'
		}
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

	const getDeviceName = (deviceId: string) => {
		const device = deviceStore.devices.find(d => d.id === deviceId)
		return device?.name || 'Unknown Device'
	}

	const formatTimestamp = (timestamp: string) => {
		return formatDistanceToNow(new Date(timestamp), { addSuffix: true })
	}

	const generateAlertTrendData = () => {
		const data = []
		const now = new Date()

		for (let i = 23; i >= 0; i--) {
			const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000)
			data.push([
				timestamp.getTime(),
				Math.floor(Math.random() * 10) + 1
			])
		}

		return data
	}

	const selectAlert = (alert: any) => {
		selectedAlertDetails.value = alert
		alertDetailDialog.value = true

		// Mark as read when viewed
		if (!alert.isRead) {
			markAsRead(alert.id)
		}
	}

	const markAsRead = async (alertId: string) => {
		try {
			await alertStore.markAlertAsRead(alertId)
		} catch (error) {
			console.error('Failed to mark alert as read:', error)
		}
	}

	const markAllAsRead = async () => {
		try {
			await alertStore.markAllAlertsAsRead()
		} catch (error) {
			console.error('Failed to mark all alerts as read:', error)
		}
	}

	const acknowledgeAlert = async (alertId: string) => {
		try {
			await alertStore.acknowledgeAlert(alertId)
			alertDetailDialog.value = false
		} catch (error) {
			console.error('Failed to acknowledge alert:', error)
		}
	}

	const deleteAlert = async (alertId: string) => {
		try {
			await alertStore.deleteAlert(alertId)
			alertDetailDialog.value = false
		} catch (error) {
			console.error('Failed to delete alert:', error)
		}
	}

	const refreshAlerts = async () => {
		loading.value = true

		try {
			await alertStore.fetchAlerts()
		} catch (error) {
			console.error('Failed to refresh alerts:', error)
		} finally {
			loading.value = false
		}
	}

	const viewAlertDetails = (alert: any) => {
		selectAlert(alert)
	}

	const toggleRule = (ruleId: string, enabled: boolean) => {
		console.log(`Toggle rule ${ruleId}: ${enabled}`)
	}

	const createAlert = () => {
		console.log('Create new alert')
	}

	const openAlertSettings = () => {
		console.log('Open alert settings')
	}

	const manageRules = () => {
		console.log('Manage alert rules')
	}

	// Lifecycle
	onMounted(() => {
		// Initial data load
		if (alertStore.alerts.length === 0) {
			refreshAlerts()
		}
	})
</script>

<style scoped>
	.alerts-page {
		padding: 24px;
	}

	.stat-card {
		height: 100%;
		transition: all 0.3s ease;
	}

	.stat-card:hover {
		transform: translateY(-2px);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	}

	.stat-critical {
		border-left: 4px solid rgb(var(--v-theme-error));
	}

	.alert-unread {
		background: rgba(var(--v-theme-primary), 0.05);
		border-left: 4px solid rgb(var(--v-theme-primary));
	}

	.alert-critical {
		background: rgba(var(--v-theme-error), 0.05);
		border-left: 4px solid rgb(var(--v-theme-error));
	}

	.details-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 16px;
	}

	.detail-item {
		padding: 12px;
		background: rgba(var(--v-theme-surface), 0.5);
		border-radius: 8px;
		border: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.chart-container {
		position: relative;
		min-height: 200px;
	}

	/* Responsive design */
	@media (max-width: 960px) {
		.alerts-page {
			padding: 16px;
		}

		.details-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 600px) {
		.chart-container {
			min-height: 150px;
		}
	}
</style>
