<template>
	<div class="historical-chart">
		<div class="chart-header d-flex align-center justify-space-between mb-4">
			<h4 class="text-subtitle-1 font-weight-bold">{{ title }}</h4>

			<div class="d-flex align-center ga-2">
				<v-select v-model="selectedTimeRange" :items="timeRangeOptions" variant="outlined" density="compact"
					hide-details style="min-width: 120px" />

				<v-btn icon variant="text" size="small" @click="refreshData" :loading="loading">
					<v-icon>mdi-refresh</v-icon>
				</v-btn>
			</div>
		</div>

		<div class="chart-container" :style="{ height: `${height}px` }">
			<apexchart v-if="chartOptions.series.length > 0" :options="chartOptions" :series="chartOptions.series"
				:height="height" />

			<div v-else class="chart-placeholder">
				<v-icon size="64" color="disabled">mdi-chart-timeline-variant</v-icon>
				<p class="text-body-1 text-medium-emphasis mt-4">No historical data available</p>
			</div>

			<!-- Loading overlay -->
			<v-overlay v-model="loading" contained class="align-center justify-center">
				<v-progress-circular indeterminate color="primary" />
			</v-overlay>
		</div>
	</div>
</template>

<script lang="ts" setup>
	import { ref, computed, onMounted, watch } from 'vue'
	import { useTheme } from 'vuetify'

	// Props
	interface Props {
		title?: string
		height?: number
		deviceId?: string
		metric?: string
	}

	const props = withDefaults(defineProps<Props>(), {
		title: 'Historical Data',
		height: 300,
		metric: 'aqi'
	})

	const emit = defineEmits<{
		'data-point-click': [data: any]
	}>()

	// Composables
	const theme = useTheme()

	// Local state
	const selectedTimeRange = ref('24h')
	const loading = ref(false)

	// Options
	const timeRangeOptions = [
		{ title: 'Last 6 Hours', value: '6h' },
		{ title: 'Last 24 Hours', value: '24h' },
		{ title: 'Last 7 Days', value: '7d' },
		{ title: 'Last 30 Days', value: '30d' }
	]

	// Computed properties
	const chartOptions = computed(() => ({
		chart: {
			type: 'line',
			toolbar: { show: true },
			background: 'transparent',
			events: {
				dataPointSelection: (event: any, chartContext: any, config: any) => {
					const dataPoint = {
						seriesIndex: config.seriesIndex,
						dataPointIndex: config.dataPointIndex,
						value: config.w.config.series[config.seriesIndex].data[config.dataPointIndex]
					}
					emit('data-point-click', dataPoint)
				}
			}
		},
		theme: {
			mode: theme.global.current.value.dark ? 'dark' : 'light'
		},
		stroke: {
			curve: 'smooth',
			width: 3
		},
		colors: ['#1976d2', '#388e3c', '#f57c00', '#d32f2f'],
		xaxis: {
			type: 'datetime',
			labels: {
				style: {
					colors: theme.global.current.value.colors.onSurface
				},
				datetimeFormatter: {
					year: 'yyyy',
					month: 'MMM \'yy',
					day: 'dd MMM',
					hour: 'HH:mm'
				}
			}
		},
		yaxis: {
			labels: {
				style: {
					colors: theme.global.current.value.colors.onSurface
				}
			},
			title: {
				text: getMetricUnit(props.metric),
				style: {
					color: theme.global.current.value.colors.onSurface
				}
			}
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
			theme: theme.global.current.value.dark ? 'dark' : 'light',
			x: {
				format: 'dd MMM yyyy HH:mm'
			},
			y: {
				formatter: (value: number) => `${value.toFixed(2)} ${getMetricUnit(props.metric)}`
			}
		},
		series: generateHistoricalData()
	}))

	// Methods
	const getMetricUnit = (metric: string) => {
		const units = {
			aqi: 'AQI',
			temperature: '°C',
			humidity: '%',
			pm25: 'µg/m³',
			pm10: 'µg/m³',
			co2: 'ppm',
			pressure: 'hPa',
			noise: 'dB'
		}
		return units[metric as keyof typeof units] || ''
	}

	const generateHistoricalData = () => {
		// Generate sample historical data based on time range
		const now = new Date()
		const data = []

		const ranges = {
			'6h': { hours: 6, interval: 10 * 60 * 1000 }, // 10 minutes
			'24h': { hours: 24, interval: 60 * 60 * 1000 }, // 1 hour
			'7d': { hours: 24 * 7, interval: 6 * 60 * 60 * 1000 }, // 6 hours
			'30d': { hours: 24 * 30, interval: 24 * 60 * 60 * 1000 } // 1 day
		}

		const range = ranges[selectedTimeRange.value as keyof typeof ranges]
		const totalPoints = Math.floor((range.hours * 60 * 60 * 1000) / range.interval)

		for (let i = totalPoints; i >= 0; i--) {
			const timestamp = new Date(now.getTime() - i * range.interval)

			// Generate realistic values based on metric type
			let value = 0
			switch (props.metric) {
				case 'aqi':
					value = Math.random() * 100 + 25 // 25-125
					break
				case 'temperature':
					value = Math.random() * 15 + 18 // 18-33°C
					break
				case 'humidity':
					value = Math.random() * 40 + 40 // 40-80%
					break
				case 'pm25':
					value = Math.random() * 50 + 10 // 10-60 µg/m³
					break
				case 'co2':
					value = Math.random() * 800 + 400 // 400-1200 ppm
					break
				default:
					value = Math.random() * 100
			}

			data.push([timestamp.getTime(), Math.round(value * 100) / 100])
		}

		return [{
			name: getMetricDisplayName(props.metric),
			data: data
		}]
	}

	const getMetricDisplayName = (metric: string) => {
		const names = {
			aqi: 'Air Quality Index',
			temperature: 'Temperature',
			humidity: 'Humidity',
			pm25: 'PM2.5',
			pm10: 'PM10',
			co2: 'CO2',
			pressure: 'Pressure',
			noise: 'Noise Level'
		}
		return names[metric as keyof typeof names] || metric.toUpperCase()
	}

	const refreshData = async () => {
		loading.value = true

		try {
			// Simulate API call
			await new Promise(resolve => setTimeout(resolve, 1000))

			// In a real app, you would fetch data from an API here
			console.log(`Refreshing historical data for ${props.metric} over ${selectedTimeRange.value}`)
		} catch (error) {
			console.error('Failed to refresh historical data:', error)
		} finally {
			loading.value = false
		}
	}

	// Watchers
	watch([selectedTimeRange], () => {
		refreshData()
	})

	// Lifecycle
	onMounted(() => {
		// Initial data load
		refreshData()
	})
</script>

<style scoped>
	.historical-chart {
		position: relative;
	}

	.chart-container {
		position: relative;
		border-radius: 8px;
		overflow: hidden;
	}

	.chart-placeholder {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
		background: rgba(var(--v-theme-surface), 0.5);
		border: 1px dashed rgba(var(--v-border-color), 0.3);
		border-radius: 8px;
	}

	/* Responsive design */
	@media (max-width: 768px) {
		.chart-header {
			flex-direction: column;
			gap: 16px;
			align-items: stretch;
		}
	}
</style>
