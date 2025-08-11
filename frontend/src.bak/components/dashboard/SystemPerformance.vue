<template>
	<div class="system-performance">
		<div class="performance-header d-flex align-center justify-space-between mb-4">
			<h4 class="text-subtitle-1 font-weight-bold">System Performance</h4>

			<div class="d-flex align-center ga-2">
				<v-chip :color="overallStatus.color" size="small" variant="elevated">
					<v-icon start size="12">{{ overallStatus.icon }}</v-icon>
					{{ overallStatus.text }}
				</v-chip>

				<v-btn icon variant="text" size="small" @click="refreshMetrics" :loading="loading">
					<v-icon>mdi-refresh</v-icon>
				</v-btn>
			</div>
		</div>

		<v-row>
			<!-- Performance Metrics -->
			<v-col v-for="metric in performanceMetrics" :key="metric.name" cols="12" sm="6" md="3">
				<v-card class="performance-metric-card">
					<v-card-text class="text-center pa-4">
						<div class="d-flex align-center justify-center mb-3">
							<v-progress-circular :model-value="metric.value" :color="metric.color" :size="60" :width="6" class="me-3">
								<span class="text-caption font-weight-bold">{{ metric.value }}%</span>
							</v-progress-circular>

							<div class="text-left">
								<v-icon :color="metric.color" size="24" class="mb-1">
									{{ metric.icon }}
								</v-icon>
								<div class="text-h6 font-weight-bold">{{ metric.displayValue }}</div>
							</div>
						</div>

						<h4 class="text-subtitle-2 mb-1">{{ metric.name }}</h4>
						<p class="text-caption text-medium-emphasis mb-0">{{ metric.description }}</p>

						<!-- Trend indicator -->
						<div class="mt-2">
							<v-chip v-if="metric.trend" :color="metric.trend.direction === 'up' ?
								(metric.trend.isGood ? 'success' : 'error') :
								(metric.trend.isGood ? 'error' : 'success')" size="x-small" variant="elevated">
								<v-icon start size="10">
									{{ getTrendIcon(metric.trend.direction) }}
								</v-icon>
								{{ metric.trend.value }}%
							</v-chip>
						</div>
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>

		<!-- Detailed Metrics -->
		<v-row class="mt-4">
			<v-col cols="12" lg="8">
				<v-card>
					<v-card-title>Resource Usage Trends</v-card-title>

					<v-card-text>
						<div class="chart-container">
							<apexchart v-if="chartOptions.series.length > 0" :options="chartOptions" :series="chartOptions.series"
								height="300" />
						</div>
					</v-card-text>
				</v-card>
			</v-col>

			<v-col cols="12" lg="4">
				<!-- System Information -->
				<v-card class="mb-4">
					<v-card-title>System Information</v-card-title>

					<v-card-text>
						<div class="system-info">
							<div v-for="info in systemInfo" :key="info.label" class="info-item d-flex justify-space-between mb-2">
								<span class="text-body-2">{{ info.label }}:</span>
								<span class="text-body-2 font-weight-bold">{{ info.value }}</span>
							</div>
						</div>
					</v-card-text>
				</v-card>

				<!-- Active Processes -->
				<v-card>
					<v-card-title>Top Processes</v-card-title>

					<v-card-text>
						<div class="processes-list">
							<div v-for="process in topProcesses" :key="process.name"
								class="process-item d-flex align-center justify-space-between mb-3">
								<div class="d-flex align-center">
									<v-icon :color="process.color" size="16" class="me-2">
										{{ process.icon }}
									</v-icon>
									<span class="text-body-2">{{ process.name }}</span>
								</div>

								<div class="text-right">
									<div class="text-body-2 font-weight-bold">{{ process.cpu }}%</div>
									<div class="text-caption text-medium-emphasis">{{ process.memory }}</div>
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
	import { ref, computed, onMounted, onUnmounted } from 'vue'
	import { useTheme } from 'vuetify'

	// Composables
	const theme = useTheme()

	// Local state
	const loading = ref(false)
	const updateInterval = ref<NodeJS.Timeout>()

	// Sample data - in a real app, this would come from system monitoring APIs
	const performanceMetrics = ref([
		{
			name: 'CPU Usage',
			value: 45,
			displayValue: '45%',
			icon: 'mdi-chip',
			color: 'info',
			description: 'Current processor utilization',
			trend: { direction: 'up', value: 2.3, isGood: false }
		},
		{
			name: 'Memory',
			value: 68,
			displayValue: '2.7GB',
			icon: 'mdi-memory',
			color: 'warning',
			description: 'RAM usage of 4GB total',
			trend: { direction: 'down', value: 1.2, isGood: true }
		},
		{
			name: 'Disk I/O',
			value: 23,
			displayValue: '125MB/s',
			icon: 'mdi-harddisk',
			color: 'success',
			description: 'Read/write operations',
			trend: { direction: 'up', value: 5.7, isGood: true }
		},
		{
			name: 'Network',
			value: 35,
			displayValue: '2.1MB/s',
			icon: 'mdi-network',
			color: 'primary',
			description: 'Data transfer rate',
			trend: { direction: 'stable', value: 0.1, isGood: true }
		}
	])

	const systemInfo = ref([
		{ label: 'Uptime', value: '7d 14h 23m' },
		{ label: 'Load Average', value: '1.24' },
		{ label: 'Active Devices', value: '12' },
		{ label: 'Data Points/min', value: '1,247' },
		{ label: 'Storage Used', value: '2.4GB' },
		{ label: 'Database Size', value: '1.8GB' }
	])

	const topProcesses = ref([
		{
			name: 'Node.js Server',
			cpu: 15.2,
			memory: '256MB',
			icon: 'mdi-nodejs',
			color: 'success'
		},
		{
			name: 'MongoDB',
			cpu: 8.7,
			memory: '512MB',
			icon: 'mdi-database',
			color: 'green'
		},
		{
			name: 'Socket.IO',
			cpu: 5.3,
			memory: '128MB',
			icon: 'mdi-web-sync',
			color: 'info'
		},
		{
			name: 'Data Processor',
			cpu: 3.9,
			memory: '64MB',
			icon: 'mdi-cog',
			color: 'primary'
		}
	])

	// Computed properties
	const overallStatus = computed(() => {
		const avgCpu = performanceMetrics.value[0].value
		const avgMemory = performanceMetrics.value[1].value

		if (avgCpu > 80 || avgMemory > 90) {
			return { color: 'error', icon: 'mdi-alert-circle', text: 'Critical' }
		} else if (avgCpu > 60 || avgMemory > 75) {
			return { color: 'warning', icon: 'mdi-alert', text: 'Warning' }
		} else {
			return { color: 'success', icon: 'mdi-check-circle', text: 'Healthy' }
		}
	})

	const chartOptions = computed(() => ({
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
		fill: {
			type: 'gradient',
			gradient: {
				shadeIntensity: 1,
				opacityFrom: 0.4,
				opacityTo: 0.1
			}
		},
		colors: ['#1976d2', '#388e3c', '#f57c00', '#7b1fa2'],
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
			},
			max: 100
		},
		grid: {
			borderColor: theme.global.current.value.colors.outline,
			strokeDashArray: 3
		},
		legend: {
			labels: {
				colors: theme.global.current.value.colors.onSurface
			}
		},
		tooltip: {
			theme: theme.global.current.value.dark ? 'dark' : 'light'
		},
		series: generateTrendData()
	}))

	// Methods
	const getTrendIcon = (direction: string) => {
		switch (direction) {
			case 'up': return 'mdi-trending-up'
			case 'down': return 'mdi-trending-down'
			default: return 'mdi-trending-neutral'
		}
	}

	const generateTrendData = () => {
		const now = new Date()
		const series = [
			{ name: 'CPU Usage', data: [] as [number, number][] },
			{ name: 'Memory', data: [] as [number, number][] },
			{ name: 'Disk I/O', data: [] as [number, number][] },
			{ name: 'Network', data: [] as [number, number][] }
		]

		// Generate last 24 hours of data
		for (let i = 23; i >= 0; i--) {
			const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000)

			series[0].data.push([timestamp.getTime(), Math.random() * 30 + 30]) // CPU 30-60%
			series[1].data.push([timestamp.getTime(), Math.random() * 20 + 50]) // Memory 50-70%
			series[2].data.push([timestamp.getTime(), Math.random() * 40 + 10]) // Disk 10-50%
			series[3].data.push([timestamp.getTime(), Math.random() * 50 + 20]) // Network 20-70%
		}

		return series
	}

	const updateMetrics = () => {
		// Simulate real-time metric updates
		performanceMetrics.value.forEach(metric => {
			const change = (Math.random() - 0.5) * 10 // ±5% change
			metric.value = Math.max(0, Math.min(100, metric.value + change))

			// Update display values based on metric type
			switch (metric.name) {
				case 'CPU Usage':
					metric.displayValue = `${Math.round(metric.value)}%`
					break
				case 'Memory':
					metric.displayValue = `${(metric.value * 4 / 100).toFixed(1)}GB`
					break
				case 'Disk I/O':
					metric.displayValue = `${Math.round(metric.value * 2)}MB/s`
					break
				case 'Network':
					metric.displayValue = `${(metric.value * 3 / 100).toFixed(1)}MB/s`
					break
			}
		})

		// Update system info
		const uptimeSeconds = Math.floor(Date.now() / 1000)
		const days = Math.floor(uptimeSeconds / 86400)
		const hours = Math.floor((uptimeSeconds % 86400) / 3600)
		const minutes = Math.floor((uptimeSeconds % 3600) / 60)

		systemInfo.value[0].value = `${days}d ${hours}h ${minutes}m`
		systemInfo.value[1].value = (Math.random() * 2 + 0.5).toFixed(2)
	}

	const refreshMetrics = async () => {
		loading.value = true

		try {
			// Simulate API call
			await new Promise(resolve => setTimeout(resolve, 1000))
			updateMetrics()
		} catch (error) {
			console.error('Failed to refresh metrics:', error)
		} finally {
			loading.value = false
		}
	}

	const startAutoUpdate = () => {
		updateInterval.value = setInterval(updateMetrics, 30000) // Update every 30 seconds
	}

	const stopAutoUpdate = () => {
		if (updateInterval.value) {
			clearInterval(updateInterval.value)
		}
	}

	// Lifecycle
	onMounted(() => {
		startAutoUpdate()
	})

	onUnmounted(() => {
		stopAutoUpdate()
	})
</script>

<style scoped>
	.system-performance {
		/* Main container styling */
	}

	.performance-metric-card {
		height: 100%;
		transition: all 0.3s ease;
	}

	.performance-metric-card:hover {
		transform: translateY(-2px);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	}

	.chart-container {
		position: relative;
		min-height: 300px;
	}

	.system-info .info-item {
		padding: 4px 0;
		border-bottom: 1px solid rgba(var(--v-border-color), 0.08);
	}

	.system-info .info-item:last-child {
		border-bottom: none;
	}

	.processes-list .process-item {
		padding: 8px;
		border-radius: 8px;
		background: rgba(var(--v-theme-surface), 0.5);
		border: 1px solid rgba(var(--v-border-color), 0.12);
	}

	/* Responsive design */
	@media (max-width: 768px) {
		.performance-header {
			flex-direction: column;
			gap: 16px;
			align-items: stretch;
		}
	}
</style>
