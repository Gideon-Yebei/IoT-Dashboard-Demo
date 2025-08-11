<template>
	<div class="real-time-chart" :style="{ height: `${height}px` }">
		<div class="chart-header d-flex align-center justify-space-between mb-3">
			<div>
				<h4 class="text-subtitle-1 font-weight-bold">{{ chartTitle }}</h4>
				<p class="text-caption text-medium-emphasis mb-0">
					Last updated: {{ formattedLastUpdate }}
				</p>
			</div>

			<div class="d-flex align-center ga-2">
				<v-chip :color="dataQualityColor" size="small" variant="flat">
					<v-icon start size="14">{{ dataQualityIcon }}</v-icon>
					{{ dataQuality }}
				</v-chip>

				<v-btn icon variant="text" size="small" @click="refreshData" :loading="loading">
					<v-icon>mdi-refresh</v-icon>
				</v-btn>
			</div>
		</div>

		<div class="chart-container" ref="chartContainer">
			<apexchart v-if="chartOptions && chartSeries.length > 0" type="line" :options="chartOptions" :series="chartSeries"
				:height="chartHeight" />

			<!-- Loading State -->
			<div v-else-if="loading" class="d-flex align-center justify-center" :style="{ height: `${chartHeight}px` }">
				<v-progress-circular indeterminate color="primary" />
			</div>

			<!-- Empty State -->
			<div v-else class="d-flex flex-column align-center justify-center text-center"
				:style="{ height: `${chartHeight}px` }">
				<v-icon size="48" color="grey-lighten-1" class="mb-2">
					mdi-chart-line-variant
				</v-icon>
				<h4 class="text-h6 mb-1">No Data Available</h4>
				<p class="text-body-2 text-medium-emphasis">
					{{ noDataMessage }}
				</p>
				<v-btn variant="outlined" color="primary" @click="refreshData" class="mt-2">
					<v-icon start>mdi-refresh</v-icon>
					Retry
				</v-btn>
			</div>
		</div>
	</div>
</template>

<script lang="ts" setup>
	import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
	import { useSystemStore } from '@/stores/system'
	import { useDeviceStore } from '@/stores/devices'
	import { useThemeStore } from '@/stores/theme'
	import { format } from 'date-fns'

	// Props
	interface Props {
		metric: 'aqi' | 'pm25' | 'pm10' | 'temperature' | 'humidity' | 'co2'
		height?: number
		deviceIds?: string[]
		timeRange?: number // in minutes
		refreshInterval?: number // in milliseconds
	}

	const props = withDefaults(defineProps<Props>(), {
		height: 300,
		deviceIds: () => [],
		timeRange: 60, // 1 hour
		refreshInterval: 30000 // 30 seconds
	})

	// Stores
	const systemStore = useSystemStore()
	const deviceStore = useDeviceStore()
	const themeStore = useThemeStore()

	// Local state
	const chartContainer = ref<HTMLElement>()
	const loading = ref(false)
	const lastUpdate = ref<Date>(new Date())
	const realTimeData = ref<Map<string, any[]>>(new Map())

	// Auto-refresh timer
	let refreshTimer: NodeJS.Timeout | null = null

	// Computed properties
	const chartHeight = computed(() => props.height - 60) // Account for header

	const chartTitle = computed(() => {
		const metricNames = {
			aqi: 'Air Quality Index',
			pm25: 'PM2.5 Concentration',
			pm10: 'PM10 Concentration',
			temperature: 'Temperature',
			humidity: 'Humidity',
			co2: 'CO2 Levels'
		}
		return metricNames[props.metric] || 'Sensor Data'
	})

	const formattedLastUpdate = computed(() => {
		return format(lastUpdate.value, 'HH:mm:ss')
	})

	const dataQuality = computed(() => {
		// Calculate overall data quality from all devices
		const devices = getRelevantDevices()
		if (devices.length === 0) return 'Unknown'

		const qualities = devices.map(d => d.metadata?.dataQuality).filter(Boolean)
		if (qualities.length === 0) return 'Unknown'

		// Return the worst quality among all devices
		const qualityOrder = ['excellent', 'good', 'fair', 'poor', 'critical']
		const worstIndex = Math.max(...qualities.map(q => qualityOrder.indexOf(q)))
		return qualityOrder[worstIndex] || 'Unknown'
	})

	const dataQualityColor = computed(() => {
		const colorMap = {
			excellent: 'success',
			good: 'success',
			fair: 'warning',
			poor: 'error',
			critical: 'error'
		}
		return colorMap[dataQuality.value as keyof typeof colorMap] || 'grey'
	})

	const dataQualityIcon = computed(() => {
		const iconMap = {
			excellent: 'mdi-check-circle',
			good: 'mdi-check',
			fair: 'mdi-alert',
			poor: 'mdi-alert-circle',
			critical: 'mdi-close-circle'
		}
		return iconMap[dataQuality.value as keyof typeof iconMap] || 'mdi-help'
	})

	const noDataMessage = computed(() => {
		if (deviceStore.devices.length === 0) {
			return 'No devices available. Please check your device connections.'
		}
		return 'No data available for the selected time range. Try refreshing or selecting a different time period.'
	})

	// Chart configuration
	const chartOptions = computed(() => {
		const isDark = themeStore.isDark

		return {
			chart: {
				type: 'line',
				animations: {
					enabled: !themeStore.animations ? false : true,
					easing: 'easeinout',
					speed: 800,
					animateGradually: {
						enabled: true,
						delay: 150
					},
					dynamicAnimation: {
						enabled: true,
						speed: 350
					}
				},
				toolbar: {
					show: true,
					tools: {
						download: true,
						selection: true,
						zoom: true,
						zoomin: true,
						zoomout: true,
						pan: true,
						reset: true
					}
				},
				zoom: {
					enabled: true,
					type: 'x'
				},
				background: 'transparent'
			},
			theme: {
				mode: isDark ? 'dark' : 'light'
			},
			colors: [
				themeStore.currentTheme.primary,
				themeStore.currentTheme.secondary,
				themeStore.currentTheme.success,
				themeStore.currentTheme.warning,
				themeStore.currentTheme.error,
				themeStore.currentTheme.info
			],
			stroke: {
				curve: 'smooth',
				width: 2
			},
			markers: {
				size: 4,
				hover: {
					size: 6
				}
			},
			grid: {
				borderColor: isDark ? '#333' : '#e0e0e0',
				strokeDashArray: 5
			},
			xaxis: {
				type: 'datetime',
				labels: {
					format: 'HH:mm',
					style: {
						colors: isDark ? '#999' : '#666'
					}
				},
				axisBorder: {
					color: isDark ? '#333' : '#e0e0e0'
				},
				axisTicks: {
					color: isDark ? '#333' : '#e0e0e0'
				}
			},
			yaxis: {
				title: {
					text: getYAxisTitle(),
					style: {
						color: isDark ? '#999' : '#666'
					}
				},
				labels: {
					style: {
						colors: isDark ? '#999' : '#666'
					},
					formatter: (value: number) => {
						return formatYAxisValue(value)
					}
				}
			},
			tooltip: {
				theme: isDark ? 'dark' : 'light',
				x: {
					format: 'dd MMM yyyy HH:mm'
				},
				y: {
					formatter: (value: number, opts: any) => {
						return `${formatYAxisValue(value)} ${getUnit()}`
					}
				}
			},
			legend: {
				position: 'top',
				labels: {
					colors: isDark ? '#999' : '#666'
				}
			},
			dataLabels: {
				enabled: false
			}
		}
	})

	const chartSeries = computed(() => {
		const devices = getRelevantDevices()

		return devices.map(device => {
			const deviceData = realTimeData.value.get(device.id) || []
			const data = deviceData.map(point => ({
				x: new Date(point.timestamp).getTime(),
				y: getValue(point, props.metric)
			})).filter(point => point.y !== null && point.y !== undefined)

			return {
				name: device.name,
				data: data
			}
		})
	})

	// Methods
	const getRelevantDevices = () => {
		if (props.deviceIds.length > 0) {
			return deviceStore.devices.filter(d => props.deviceIds.includes(d.id))
		}

		// Return devices that have the selected metric
		return deviceStore.devices.filter(device => {
			const latestReading = deviceStore.getLatestReading(device.id)
			return latestReading?.measurements?.[props.metric] !== undefined
		})
	}

	const getValue = (dataPoint: any, metric: string) => {
		return dataPoint.measurements?.[metric] || null
	}

	const getYAxisTitle = () => {
		const titles = {
			aqi: 'Air Quality Index',
			pm25: 'PM2.5 (µg/m³)',
			pm10: 'PM10 (µg/m³)',
			temperature: 'Temperature (°C)',
			humidity: 'Humidity (%)',
			co2: 'CO2 (ppm)'
		}
		return titles[props.metric] || 'Value'
	}

	const getUnit = () => {
		const units = {
			aqi: '',
			pm25: 'µg/m³',
			pm10: 'µg/m³',
			temperature: '°C',
			humidity: '%',
			co2: 'ppm'
		}
		return units[props.metric] || ''
	}

	const formatYAxisValue = (value: number) => {
		if (value >= 1000) {
			return (value / 1000).toFixed(1) + 'K'
		}
		return value.toFixed(1)
	}

	const refreshData = async () => {
		loading.value = true

		try {
			// Fetch latest data for relevant devices
			const devices = getRelevantDevices()
			const fetchPromises = devices.map(device =>
				deviceStore.fetchDeviceHistory(device.id, 1) // Get last hour of data
			)

			await Promise.all(fetchPromises)

			// Update real-time data
			devices.forEach(device => {
				const history = deviceStore.getDeviceHistory(device.id, 60) // Last 60 readings
				realTimeData.value.set(device.id, history)
			})

			lastUpdate.value = new Date()
		} catch (error) {
			console.error('Failed to refresh chart data:', error)
		} finally {
			loading.value = false
		}
	}

	const startAutoRefresh = () => {
		if (refreshTimer) return

		refreshTimer = setInterval(() => {
			if (systemStore.realTimeEnabled) {
				refreshData()
			}
		}, props.refreshInterval)
	}

	const stopAutoRefresh = () => {
		if (refreshTimer) {
			clearInterval(refreshTimer)
			refreshTimer = null
		}
	}

	// Watch for device data updates
	watch(() => deviceStore.latestReadings, () => {
		// Update real-time data when new readings come in
		const devices = getRelevantDevices()
		devices.forEach(device => {
			const latestReading = deviceStore.getLatestReading(device.id)
			if (latestReading) {
				const deviceData = realTimeData.value.get(device.id) || []

				// Add new reading and keep only recent data
				deviceData.push(latestReading)

				// Keep only data from the last time range
				const cutoffTime = new Date(Date.now() - props.timeRange * 60 * 1000)
				const filteredData = deviceData.filter(point =>
					new Date(point.timestamp) >= cutoffTime
				)

				realTimeData.value.set(device.id, filteredData.slice(-100)) // Max 100 points
			}
		})

		lastUpdate.value = new Date()
	}, { deep: true })

	// Watch for real-time toggle
	watch(() => systemStore.realTimeEnabled, (enabled) => {
		if (enabled) {
			startAutoRefresh()
		} else {
			stopAutoRefresh()
		}
	})

	// Lifecycle
	onMounted(async () => {
		await nextTick()

		// Initial data load
		await refreshData()

		// Start auto-refresh if real-time is enabled
		if (systemStore.realTimeEnabled) {
			startAutoRefresh()
		}
	})

	onUnmounted(() => {
		stopAutoRefresh()
	})
</script>

<style scoped>
	.real-time-chart {
		position: relative;
		background: rgb(var(--v-theme-surface));
		border-radius: 8px;
	}

	.chart-header {
		padding: 0 8px;
	}

	.chart-container {
		position: relative;
		overflow: hidden;
		border-radius: 0 0 8px 8px;
	}

	/* ApexCharts customizations */
	:deep(.apexcharts-canvas) {
		background: transparent !important;
	}

	:deep(.apexcharts-gridline) {
		opacity: 0.3;
	}

	:deep(.apexcharts-tooltip) {
		backdrop-filter: blur(8px);
		border: 1px solid rgba(var(--v-border-color), 0.2);
		box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
	}

	:deep(.apexcharts-toolbar) {
		top: 8px !important;
		right: 8px !important;
	}

	/* Responsive design */
	@media (max-width: 768px) {
		.chart-header {
			flex-direction: column;
			align-items: flex-start;
			gap: 8px;
		}

		:deep(.apexcharts-toolbar) {
			display: none;
		}
	}
</style>
