<template>
	<div class="analytics-page">
		<!-- Page Header -->
		<v-row class="align-center mb-6">
			<v-col>
				<h2 class="text-h4 font-weight-bold">Analytics & Insights</h2>
				<p class="text-subtitle-1 text-medium-emphasis mt-1">
					Advanced data analysis and environmental trends
				</p>
			</v-col>

			<v-col cols="auto">
				<div class="d-flex ga-2">
					<v-btn variant="outlined" @click="exportReport" :loading="exportLoading">
						<v-icon start>mdi-file-export</v-icon>
						Export Report
					</v-btn>

					<v-btn color="primary" @click="generateInsights" :loading="insightsLoading">
						<v-icon start>mdi-chart-line</v-icon>
						Generate Insights
					</v-btn>
				</div>
			</v-col>
		</v-row>

		<!-- Time Range & Filters -->
		<v-card class="mb-6">
			<v-card-text>
				<v-row class="align-center">
					<v-col cols="12" md="3">
						<v-select v-model="selectedTimeRange" :items="timeRangeOptions" label="Time Range" variant="outlined"
							density="compact" hide-details />
					</v-col>

					<v-col cols="12" md="3">
						<v-autocomplete v-model="selectedDevices" :items="deviceOptions" label="Devices" variant="outlined"
							density="compact" multiple chips closable-chips hide-details />
					</v-col>

					<v-col cols="12" md="3">
						<v-select v-model="selectedMetrics" :items="metricOptions" label="Metrics" variant="outlined"
							density="compact" multiple chips closable-chips hide-details />
					</v-col>

					<v-col cols="12" md="3">
						<v-select v-model="groupBy" :items="groupByOptions" label="Group By" variant="outlined" density="compact"
							hide-details />
					</v-col>
				</v-row>
			</v-card-text>
		</v-card>

		<!-- Key Insights Cards -->
		<v-row class="mb-6">
			<v-col v-for="insight in keyInsights" :key="insight.title" cols="12" md="6" lg="3">
				<v-card class="insight-card" :class="{ 'insight-critical': insight.critical }">
					<v-card-text>
						<div class="d-flex align-center justify-space-between mb-2">
							<v-icon :color="insight.color" size="24">
								{{ insight.icon }}
							</v-icon>

							<v-chip v-if="insight.trend"
								:color="insight.trend.direction === 'up' ? 'success' : insight.trend.direction === 'down' ? 'error' : 'warning'"
								size="small" variant="elevated">
								<v-icon start size="12">
									{{ getTrendIcon(insight.trend.direction) }}
								</v-icon>
								{{ insight.trend.value }}%
							</v-chip>
						</div>

						<h4 class="text-h5 mb-1">{{ insight.value }}</h4>
						<p class="text-body-2 text-medium-emphasis mb-0">{{ insight.title }}</p>

						<v-divider class="my-3" />

						<p class="text-caption text-medium-emphasis">{{ insight.description }}</p>
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>

		<!-- Charts Section -->
		<v-row>
			<!-- Trend Analysis -->
			<v-col cols="12" lg="8">
				<v-card class="mb-6">
					<v-card-title class="d-flex align-center justify-space-between">
						<span>Trend Analysis</span>

						<div class="d-flex align-center ga-2">
							<v-btn-toggle v-model="chartType" variant="outlined" divided density="compact">
								<v-btn value="line" size="small">
									<v-icon>mdi-chart-line</v-icon>
								</v-btn>
								<v-btn value="area" size="small">
									<v-icon>mdi-chart-areaspline</v-icon>
								</v-btn>
								<v-btn value="bar" size="small">
									<v-icon>mdi-chart-bar</v-icon>
								</v-btn>
							</v-btn-toggle>

							<v-btn icon variant="text" size="small" @click="refreshChartData">
								<v-icon>mdi-refresh</v-icon>
							</v-btn>
						</div>
					</v-card-title>

					<v-card-text>
						<div class="chart-container">
							<apexchart v-if="trendChartOptions.series.length > 0" :options="trendChartOptions"
								:series="trendChartOptions.series" height="400" />

							<div v-else class="chart-placeholder">
								<v-icon size="64" color="disabled">mdi-chart-line-variant</v-icon>
								<p class="text-body-1 text-medium-emphasis mt-4">No data available for selected filters</p>
							</div>
						</div>
					</v-card-text>
				</v-card>

				<!-- Correlation Matrix -->
				<v-card>
					<v-card-title>Metric Correlations</v-card-title>

					<v-card-text>
						<div class="correlation-matrix">
							<v-table density="compact">
								<thead>
									<tr>
										<th></th>
										<th v-for="metric in correlationMetrics" :key="metric" class="text-center">
											{{ formatMetricName(metric) }}
										</th>
									</tr>
								</thead>
								<tbody>
									<tr v-for="(row, rowIndex) in correlationData" :key="rowIndex">
										<td class="font-weight-bold">{{ formatMetricName(correlationMetrics[rowIndex]) }}</td>
										<td v-for="(value, colIndex) in row" :key="colIndex" class="text-center">
											<v-chip :color="getCorrelationColor(value)" size="small" variant="elevated">
												{{ value.toFixed(2) }}
											</v-chip>
										</td>
									</tr>
								</tbody>
							</v-table>
						</div>
					</v-card-text>
				</v-card>
			</v-col>

			<!-- Side Panel -->
			<v-col cols="12" lg="4">
				<!-- Distribution Chart -->
				<v-card class="mb-6">
					<v-card-title>Value Distribution</v-card-title>

					<v-card-text>
						<div class="mb-4">
							<v-select v-model="distributionMetric" :items="metricOptions" label="Metric" variant="outlined"
								density="compact" hide-details />
						</div>

						<div class="chart-container">
							<apexchart v-if="distributionChartOptions.series.length > 0" :options="distributionChartOptions"
								:series="distributionChartOptions.series" height="300" />
						</div>
					</v-card-text>
				</v-card>

				<!-- Top Alerts -->
				<v-card class="mb-6">
					<v-card-title>Alert Analysis</v-card-title>

					<v-card-text>
						<div class="alert-stats">
							<div v-for="stat in alertStats" :key="stat.type"
								class="alert-stat-item d-flex align-center justify-space-between mb-3">
								<div class="d-flex align-center">
									<v-icon :color="stat.color" class="me-2">
										{{ stat.icon }}
									</v-icon>
									<span class="text-body-2">{{ stat.label }}</span>
								</div>

								<div class="text-right">
									<div class="text-h6">{{ stat.count }}</div>
									<div class="text-caption text-medium-emphasis">
										{{ stat.percentage }}%
									</div>
								</div>
							</div>
						</div>

						<v-divider class="my-4" />

						<div class="recent-alerts">
							<h4 class="text-subtitle-2 mb-3">Recent Critical Alerts</h4>

							<div v-for="alert in recentCriticalAlerts" :key="alert.id" class="alert-item mb-2 pa-2"
								style="background: rgba(var(--v-theme-surface), 0.5); border-radius: 8px;">
								<div class="text-body-2 font-weight-bold">{{ alert.deviceName }}</div>
								<div class="text-caption text-medium-emphasis">{{ alert.message }}</div>
							</div>
						</div>
					</v-card-text>
				</v-card>

				<!-- Performance Metrics -->
				<v-card>
					<v-card-title>System Performance</v-card-title>

					<v-card-text>
						<div class="performance-metrics">
							<div v-for="metric in performanceMetrics" :key="metric.name" class="performance-item mb-4">
								<div class="d-flex align-center justify-space-between mb-1">
									<span class="text-body-2">{{ metric.name }}</span>
									<span class="text-body-2 font-weight-bold">{{ metric.value }}{{ metric.unit }}</span>
								</div>

								<v-progress-linear :model-value="metric.progress" :color="metric.color" height="8" rounded />

								<div class="text-caption text-medium-emphasis mt-1">
									{{ metric.description }}
								</div>
							</div>
						</div>
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>
	</div>
</template>

<script lang="ts" setup>
	import { ref, computed, onMounted, watch } from 'vue'
	import { useDeviceStore } from '@/stores/devices'
	import { useAlertStore } from '@/stores/alerts'
	import { useTheme } from 'vuetify'

	// Stores
	const deviceStore = useDeviceStore()
	const alertStore = useAlertStore()
	const theme = useTheme()

	// Local state
	const selectedTimeRange = ref('24h')
	const selectedDevices = ref<string[]>([])
	const selectedMetrics = ref(['aqi', 'temperature', 'humidity'])
	const groupBy = ref('hour')
	const chartType = ref('line')
	const distributionMetric = ref('aqi')
	const exportLoading = ref(false)
	const insightsLoading = ref(false)

	// Options
	const timeRangeOptions = [
		{ title: 'Last 6 Hours', value: '6h' },
		{ title: 'Last 24 Hours', value: '24h' },
		{ title: 'Last 7 Days', value: '7d' },
		{ title: 'Last 30 Days', value: '30d' }
	]

	const metricOptions = [
		{ title: 'Air Quality Index', value: 'aqi' },
		{ title: 'Temperature', value: 'temperature' },
		{ title: 'Humidity', value: 'humidity' },
		{ title: 'PM2.5', value: 'pm25' },
		{ title: 'PM10', value: 'pm10' },
		{ title: 'CO2', value: 'co2' }
	]

	const groupByOptions = [
		{ title: 'Hourly', value: 'hour' },
		{ title: 'Daily', value: 'day' },
		{ title: 'Weekly', value: 'week' },
		{ title: 'Monthly', value: 'month' }
	]

	// Computed properties
	const deviceOptions = computed(() =>
		deviceStore.devices.map(device => ({
			title: device.name,
			value: device.id
		}))
	)

	const keyInsights = computed(() => [
		{
			title: 'Average AQI',
			value: '42.3',
			icon: 'mdi-air-filter',
			color: 'success',
			description: 'Good air quality maintained',
			trend: { direction: 'down', value: 5.2 }
		},
		{
			title: 'Peak Temperature',
			value: '28.5°C',
			icon: 'mdi-thermometer',
			color: 'warning',
			description: 'Highest recorded today',
			trend: { direction: 'up', value: 2.1 }
		},
		{
			title: 'Critical Alerts',
			value: '3',
			icon: 'mdi-alert',
			color: 'error',
			description: 'Require immediate attention',
			critical: true,
			trend: { direction: 'up', value: 12.5 }
		},
		{
			title: 'Device Uptime',
			value: '98.7%',
			icon: 'mdi-check-circle',
			color: 'success',
			description: 'Excellent connectivity',
			trend: { direction: 'stable', value: 0.3 }
		}
	])

	const correlationMetrics = ['aqi', 'temperature', 'humidity', 'pm25']

	const correlationData = computed(() => [
		[1.00, 0.42, -0.31, 0.87],
		[0.42, 1.00, 0.15, 0.38],
		[-0.31, 0.15, 1.00, -0.22],
		[0.87, 0.38, -0.22, 1.00]
	])

	const alertStats = computed(() => {
		const alerts = alertStore.alerts
		const total = alerts.length

		const critical = alerts.filter(a => a.severity === 'critical').length
		const warning = alerts.filter(a => a.severity === 'warning').length
		const info = alerts.filter(a => a.severity === 'info').length

		return [
			{
				type: 'critical',
				label: 'Critical',
				count: critical,
				percentage: total > 0 ? Math.round((critical / total) * 100) : 0,
				color: 'error',
				icon: 'mdi-alert-circle'
			},
			{
				type: 'warning',
				label: 'Warning',
				count: warning,
				percentage: total > 0 ? Math.round((warning / total) * 100) : 0,
				color: 'warning',
				icon: 'mdi-alert'
			},
			{
				type: 'info',
				label: 'Info',
				count: info,
				percentage: total > 0 ? Math.round((info / total) * 100) : 0,
				color: 'info',
				icon: 'mdi-information'
			}
		]
	})

	const recentCriticalAlerts = computed(() =>
		alertStore.alerts
			.filter(a => a.severity === 'critical' && a.isActive)
			.slice(0, 3)
			.map(alert => ({
				id: alert.id,
				deviceName: deviceStore.devices.find(d => d.id === alert.deviceId)?.name || 'Unknown Device',
				message: alert.message
			}))
	)

	const performanceMetrics = computed(() => [
		{
			name: 'Data Throughput',
			value: '1.2',
			unit: 'MB/s',
			progress: 75,
			color: 'success',
			description: 'Real-time data processing rate'
		},
		{
			name: 'Response Time',
			value: '145',
			unit: 'ms',
			progress: 60,
			color: 'info',
			description: 'Average API response time'
		},
		{
			name: 'Memory Usage',
			value: '68',
			unit: '%',
			progress: 68,
			color: 'warning',
			description: 'System memory utilization'
		},
		{
			name: 'Error Rate',
			value: '0.02',
			unit: '%',
			progress: 2,
			color: 'success',
			description: 'Failed operations percentage'
		}
	])

	const trendChartOptions = computed(() => ({
		chart: {
			type: chartType.value,
			toolbar: { show: true },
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
			labels: {
				style: {
					colors: theme.global.current.value.colors.onSurface
				}
			}
		},
		yaxis: {
			labels: {
				style: {
					colors: theme.global.current.value.colors.onSurface
				}
			}
		},
		legend: {
			labels: {
				colors: theme.global.current.value.colors.onSurface
			}
		},
		series: generateTrendData()
	}))

	const distributionChartOptions = computed(() => ({
		chart: {
			type: 'donut',
			background: 'transparent'
		},
		theme: {
			mode: theme.global.current.value.dark ? 'dark' : 'light'
		},
		labels: ['Excellent', 'Good', 'Moderate', 'Poor', 'Very Poor'],
		legend: {
			labels: {
				colors: theme.global.current.value.colors.onSurface
			}
		},
		series: [25, 35, 25, 10, 5] // Sample distribution data
	}))

	// Methods
	const getTrendIcon = (direction: string) => {
		switch (direction) {
			case 'up': return 'mdi-trending-up'
			case 'down': return 'mdi-trending-down'
			default: return 'mdi-trending-neutral'
		}
	}

	const formatMetricName = (metric: string) => {
		const names = {
			aqi: 'AQI',
			temperature: 'Temp',
			humidity: 'Humidity',
			pm25: 'PM2.5',
			pm10: 'PM10',
			co2: 'CO2'
		}
		return names[metric as keyof typeof names] || metric.toUpperCase()
	}

	const getCorrelationColor = (value: number) => {
		if (Math.abs(value) > 0.7) return 'error'
		if (Math.abs(value) > 0.5) return 'warning'
		if (Math.abs(value) > 0.3) return 'info'
		return 'success'
	}

	const generateTrendData = () => {
		// Generate sample trend data
		const now = new Date()
		const data = []

		for (let i = 23; i >= 0; i--) {
			const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000)
			data.push([
				timestamp.getTime(),
				Math.random() * 50 + 25 // Sample AQI values
			])
		}

		return [{
			name: 'Air Quality Index',
			data: data
		}]
	}

	const refreshChartData = () => {
		// Refresh chart data
		console.log('Refreshing chart data...')
	}

	const exportReport = async () => {
		exportLoading.value = true

		try {
			// Simulate export process
			await new Promise(resolve => setTimeout(resolve, 2000))
			console.log('Report exported successfully')
		} catch (error) {
			console.error('Export failed:', error)
		} finally {
			exportLoading.value = false
		}
	}

	const generateInsights = async () => {
		insightsLoading.value = true

		try {
			// Simulate AI insights generation
			await new Promise(resolve => setTimeout(resolve, 3000))
			console.log('Insights generated successfully')
		} catch (error) {
			console.error('Insights generation failed:', error)
		} finally {
			insightsLoading.value = false
		}
	}

	// Watchers
	watch([selectedTimeRange, selectedDevices, selectedMetrics], () => {
		refreshChartData()
	})

	// Lifecycle
	onMounted(() => {
		// Initialize with all devices if none selected
		if (selectedDevices.value.length === 0) {
			selectedDevices.value = deviceStore.devices.map(d => d.id)
		}
	})
</script>

<style scoped>
	.analytics-page {
		padding: 24px;
	}

	.insight-card {
		height: 100%;
		transition: all 0.3s ease;
	}

	.insight-card:hover {
		transform: translateY(-2px);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	}

	.insight-critical {
		border-left: 4px solid rgb(var(--v-theme-error));
	}

	.chart-container {
		position: relative;
		min-height: 300px;
	}

	.chart-placeholder {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 300px;
	}

	.correlation-matrix {
		overflow-x: auto;
	}

	.alert-stats {
		/* Alert stats styling */
	}

	.alert-stat-item {
		padding: 8px;
		border-radius: 8px;
		background: rgba(var(--v-theme-surface), 0.5);
	}

	.performance-metrics {
		/* Performance metrics styling */
	}

	.performance-item {
		/* Individual performance item styling */
	}

	/* Responsive design */
	@media (max-width: 960px) {
		.analytics-page {
			padding: 16px;
		}
	}

	@media (max-width: 600px) {
		.chart-container {
			min-height: 250px;
		}

		.chart-placeholder {
			height: 250px;
		}
	}
</style>
