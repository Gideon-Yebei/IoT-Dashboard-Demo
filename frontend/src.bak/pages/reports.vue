<template>
	<div class="reports-page">
		<!-- Page Header -->
		<div class="page-header pa-6">
			<div class="d-flex align-center justify-space-between">
				<div>
					<h1 class="text-h4 font-weight-bold mb-2">Reports & Analytics</h1>
					<p class="text-body-1 text-medium-emphasis">
						Generate comprehensive reports from your IoT device data
					</p>
				</div>
				<v-btn color="primary" size="large" prepend-icon="mdi-file-pdf-box" @click="generatePDF"
					:loading="generatingPDF">
					Export as PDF
				</v-btn>
			</div>
		</div>

		<v-container fluid class="pa-6">
			<v-row>
				<!-- Report Configuration -->
				<v-col cols="12" lg="4">
					<v-card class="report-config">
						<v-card-title class="d-flex align-center">
							<v-icon class="mr-3">mdi-cog</v-icon>
							Report Configuration
						</v-card-title>

						<v-card-text>
							<v-form ref="reportForm" v-model="formValid">
								<!-- Report Type -->
								<v-select v-model="reportConfig.type" :items="reportTypes" label="Report Type"
									prepend-inner-icon="mdi-file-chart" variant="outlined" class="mb-4" />

								<!-- Date Range -->
								<v-row>
									<v-col cols="6">
										<v-text-field v-model="reportConfig.startDate" label="Start Date" type="date"
											prepend-inner-icon="mdi-calendar-start" variant="outlined" />
									</v-col>
									<v-col cols="6">
										<v-text-field v-model="reportConfig.endDate" label="End Date" type="date"
											prepend-inner-icon="mdi-calendar-end" variant="outlined" />
									</v-col>
								</v-row>

								<!-- Device Selection -->
								<v-autocomplete v-model="reportConfig.selectedDevices" :items="availableDevices" item-title="name"
									item-value="id" label="Select Devices" prepend-inner-icon="mdi-devices" variant="outlined" multiple
									chips closable-chips class="mb-4" />

								<!-- Metrics Selection -->
								<v-autocomplete v-model="reportConfig.selectedMetrics" :items="availableMetrics" label="Select Metrics"
									prepend-inner-icon="mdi-chart-line" variant="outlined" multiple chips closable-chips class="mb-4" />

								<!-- Report Options -->
								<v-expansion-panels variant="accordion">
									<v-expansion-panel title="Advanced Options">
										<v-expansion-panel-text>
											<v-switch v-model="reportConfig.includeCharts" label="Include Charts" color="primary"
												class="mb-2" />
											<v-switch v-model="reportConfig.includeSummary" label="Include Summary Statistics" color="primary"
												class="mb-2" />
											<v-switch v-model="reportConfig.includeAlerts" label="Include Alert History" color="primary"
												class="mb-2" />
											<v-switch v-model="reportConfig.groupByDevice" label="Group by Device" color="primary" />
										</v-expansion-panel-text>
									</v-expansion-panel>
								</v-expansion-panels>

								<v-btn block color="secondary" variant="flat" size="large" class="mt-4" @click="generateReport"
									:loading="generatingReport">
									<v-icon start>mdi-chart-box</v-icon>
									Generate Report
								</v-btn>
							</v-form>
						</v-card-text>
					</v-card>

					<!-- Quick Reports -->
					<v-card class="mt-6">
						<v-card-title>Quick Reports</v-card-title>
						<v-card-text>
							<v-btn v-for="quickReport in quickReports" :key="quickReport.type" block variant="outlined" class="mb-2"
								@click="generateQuickReport(quickReport)">
								<v-icon start>{{ quickReport.icon }}</v-icon>
								{{ quickReport.title }}
							</v-btn>
						</v-card-text>
					</v-card>
				</v-col>

				<!-- Report Preview -->
				<v-col cols="12" lg="8">
					<v-card class="report-preview" ref="reportContent">
						<v-card-title class="d-flex align-center justify-space-between">
							<div class="d-flex align-center">
								<v-icon class="mr-3">mdi-file-document</v-icon>
								Report Preview
							</div>
							<v-chip v-if="reportData" color="success" variant="flat">
								{{ reportData.totalDataPoints }} data points
							</v-chip>
						</v-card-title>

						<v-card-text v-if="!reportData" class="text-center py-12">
							<v-icon size="64" color="grey-lighten-2">mdi-file-document-outline</v-icon>
							<p class="text-h6 text-medium-emphasis mt-4">
								Configure and generate a report to see preview
							</p>
						</v-card-text>

						<v-card-text v-else>
							<!-- Report Header -->
							<div class="report-header mb-6">
								<h2 class="text-h5 mb-2">{{ reportData.title }}</h2>
								<div class="report-meta d-flex flex-wrap gap-4 mb-4">
									<v-chip variant="outlined">
										<v-icon start>mdi-calendar</v-icon>
										{{ formatDateRange(reportConfig.startDate, reportConfig.endDate) }}
									</v-chip>
									<v-chip variant="outlined">
										<v-icon start>mdi-devices</v-icon>
										{{ reportConfig.selectedDevices.length }} devices
									</v-chip>
									<v-chip variant="outlined">
										<v-icon start>mdi-chart-line</v-icon>
										{{ reportConfig.selectedMetrics.length }} metrics
									</v-chip>
								</div>
							</div>

							<!-- Summary Statistics -->
							<div v-if="reportConfig.includeSummary && reportData.summary" class="summary-section mb-6">
								<h3 class="text-h6 mb-4">Summary Statistics</h3>
								<v-row>
									<v-col v-for="stat in reportData.summary" :key="stat.metric" cols="12" sm="6" md="3">
										<v-card variant="outlined">
											<v-card-text class="text-center">
												<div class="text-h6 font-weight-bold">{{ stat.value }}</div>
												<div class="text-body-2 text-medium-emphasis">{{ stat.metric }}</div>
												<div v-if="stat.change" class="text-caption">
													<v-icon :color="stat.change > 0 ? 'success' : 'error'" size="16">
														{{ stat.change > 0 ? 'mdi-trending-up' : 'mdi-trending-down' }}
													</v-icon>
													{{ Math.abs(stat.change).toFixed(1) }}%
												</div>
											</v-card-text>
										</v-card>
									</v-col>
								</v-row>
							</div>

							<!-- Charts Section -->
							<div v-if="reportConfig.includeCharts && reportData.charts" class="charts-section mb-6">
								<h3 class="text-h6 mb-4">Data Visualization</h3>
								<div v-for="chart in reportData.charts" :key="chart.title" class="chart-container mb-6">
									<h4 class="text-subtitle-1 mb-3">{{ chart.title }}</h4>
									<div class="chart-placeholder"
										style="height: 300px; border: 2px dashed #ccc; display: flex; align-items: center; justify-content: center;">
										<div class="text-center">
											<v-icon size="48" color="grey">mdi-chart-line</v-icon>
											<p class="text-body-2 text-medium-emphasis mt-2">
												{{ chart.description }}
											</p>
										</div>
									</div>
								</div>
							</div>

							<!-- Data Table -->
							<div v-if="reportData.tableData" class="data-section mb-6">
								<h3 class="text-h6 mb-4">Detailed Data</h3>
								<v-data-table :headers="reportData.tableHeaders" :items="reportData.tableData" :items-per-page="10"
									class="elevation-1" />
							</div>

							<!-- Alerts Section -->
							<div v-if="reportConfig.includeAlerts && reportData.alerts" class="alerts-section mb-6">
								<h3 class="text-h6 mb-4">Alert History</h3>
								<v-timeline density="compact">
									<v-timeline-item v-for="alert in reportData.alerts.slice(0, 10)" :key="alert.id"
										:dot-color="getAlertColor(alert.severity)" size="small">
										<template #opposite>
											<span class="text-caption">{{ formatDateTime(alert.timestamp) }}</span>
										</template>
										<v-card variant="outlined">
											<v-card-text>
												<div class="d-flex align-center mb-2">
													<v-chip :color="getAlertColor(alert.severity)" size="small" variant="flat" class="mr-2">
														{{ alert.severity }}
													</v-chip>
													<span class="font-weight-medium">{{ alert.deviceName }}</span>
												</div>
												<p class="text-body-2 mb-0">{{ alert.message }}</p>
											</v-card-text>
										</v-card>
									</v-timeline-item>
								</v-timeline>
							</div>

							<!-- Report Footer -->
							<div class="report-footer mt-8 pt-4" style="border-top: 1px solid #e0e0e0;">
								<div class="d-flex justify-space-between align-center text-caption text-medium-emphasis">
									<span>Generated on {{ new Date().toLocaleString() }}</span>
									<span>IoT Dashboard - NodeWave Analytics</span>
								</div>
							</div>
						</v-card-text>
					</v-card>
				</v-col>
			</v-row>
		</v-container>
	</div>
</template>

<script setup lang="ts">
	import { ref, computed, onMounted } from 'vue'
	import { useDeviceStore } from '../stores/devices'
	import { useAlertStore } from '../stores/alerts'
	import html2pdf from 'html2pdf.js'
	import { format, parseISO } from 'date-fns'

	// Stores
	const deviceStore = useDeviceStore()
	const alertStore = useAlertStore()

	// Reactive state
	const formValid = ref(false)
	const generatingReport = ref(false)
	const generatingPDF = ref(false)
	const reportContent = ref()
	const reportData = ref(null)

	// Report configuration
	const reportConfig = ref({
		type: 'comprehensive',
		startDate: format(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
		endDate: format(new Date(), 'yyyy-MM-dd'),
		selectedDevices: [],
		selectedMetrics: ['temperature', 'humidity', 'pm25', 'co2'],
		includeCharts: true,
		includeSummary: true,
		includeAlerts: true,
		groupByDevice: false
	})

	// Static data
	const reportTypes = [
		{ title: 'Comprehensive Report', value: 'comprehensive' },
		{ title: 'Air Quality Report', value: 'air_quality' },
		{ title: 'Device Performance Report', value: 'device_performance' },
		{ title: 'Alert Summary Report', value: 'alert_summary' },
		{ title: 'Custom Report', value: 'custom' }
	]

	const availableMetrics = [
		'temperature',
		'humidity',
		'pm25',
		'pm10',
		'co2',
		'pressure',
		'noise',
		'aqi'
	]

	const quickReports = [
		{
			type: 'daily',
			title: 'Daily Summary',
			icon: 'mdi-calendar-today'
		},
		{
			type: 'weekly',
			title: 'Weekly Overview',
			icon: 'mdi-calendar-week'
		},
		{
			type: 'monthly',
			title: 'Monthly Analysis',
			icon: 'mdi-calendar-month'
		},
		{
			type: 'alerts',
			title: 'Alert Report',
			icon: 'mdi-alert-circle'
		}
	]

	// Computed
	const availableDevices = computed(() => {
		return deviceStore.devices.map(device => ({
			id: device.id,
			name: device.name,
			location: device.location?.name
		}))
	})

	// Methods
	const generateReport = async () => {
		generatingReport.value = true

		try {
			// Simulate report generation
			await new Promise(resolve => setTimeout(resolve, 2000))

			// Mock report data
			reportData.value = {
				title: getReportTitle(),
				totalDataPoints: Math.floor(Math.random() * 10000) + 1000,
				summary: generateSummaryStats(),
				charts: generateChartData(),
				tableData: generateTableData(),
				tableHeaders: getTableHeaders(),
				alerts: alertStore.alerts.slice(0, 10)
			}
		} catch (error) {
			console.error('Error generating report:', error)
		} finally {
			generatingReport.value = false
		}
	}

	const generateQuickReport = async (quickReport) => {
		// Set quick report configuration
		const now = new Date()
		let startDate, endDate

		switch (quickReport.type) {
			case 'daily':
				startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000)
				endDate = now
				break
			case 'weekly':
				startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
				endDate = now
				break
			case 'monthly':
				startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				endDate = now
				break
			case 'alerts':
				startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
				endDate = now
				reportConfig.value.includeAlerts = true
				reportConfig.value.includeCharts = false
				break
		}

		reportConfig.value.startDate = format(startDate, 'yyyy-MM-dd')
		reportConfig.value.endDate = format(endDate, 'yyyy-MM-dd')
		reportConfig.value.selectedDevices = deviceStore.devices.slice(0, 5).map(d => d.id)

		await generateReport()
	}

	const generatePDF = async () => {
		if (!reportData.value) {
			alert('Please generate a report first')
			return
		}

		generatingPDF.value = true

		try {
			const element = reportContent.value.$el
			const options = {
				margin: 1,
				filename: `iot-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`,
				image: { type: 'jpeg', quality: 0.98 },
				html2canvas: { scale: 2 },
				jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
			}

			await html2pdf().set(options).from(element).save()
		} catch (error) {
			console.error('Error generating PDF:', error)
			alert('Error generating PDF. Please try again.')
		} finally {
			generatingPDF.value = false
		}
	}

	const getReportTitle = () => {
		const typeMap = {
			comprehensive: 'Comprehensive IoT Report',
			air_quality: 'Air Quality Analysis Report',
			device_performance: 'Device Performance Report',
			alert_summary: 'Alert Summary Report',
			custom: 'Custom Analysis Report'
		}
		return typeMap[reportConfig.value.type] || 'IoT Report'
	}

	const generateSummaryStats = () => {
		return [
			{
				metric: 'Avg Temperature',
				value: '23.5°C',
				change: 2.3
			},
			{
				metric: 'Avg Humidity',
				value: '45.2%',
				change: -1.1
			},
			{
				metric: 'Max PM2.5',
				value: '35.4 µg/m³',
				change: 5.7
			},
			{
				metric: 'Avg CO₂',
				value: '450 ppm',
				change: -3.2
			}
		]
	}

	const generateChartData = () => {
		return [
			{
				title: 'Temperature Trends Over Time',
				description: 'Average temperature readings from selected devices'
			},
			{
				title: 'Air Quality Index Distribution',
				description: 'AQI levels across different time periods'
			}
		]
	}

	const generateTableData = () => {
		const data = []
		for (let i = 0; i < 20; i++) {
			data.push({
				timestamp: format(new Date(Date.now() - i * 60 * 60 * 1000), 'yyyy-MM-dd HH:mm'),
				device: `Device ${i % 3 + 1}`,
				temperature: (20 + Math.random() * 10).toFixed(1),
				humidity: (40 + Math.random() * 20).toFixed(1),
				pm25: (Math.random() * 50).toFixed(1),
				co2: (400 + Math.random() * 200).toFixed(0)
			})
		}
		return data
	}

	const getTableHeaders = () => {
		return [
			{ title: 'Timestamp', key: 'timestamp' },
			{ title: 'Device', key: 'device' },
			{ title: 'Temperature (°C)', key: 'temperature' },
			{ title: 'Humidity (%)', key: 'humidity' },
			{ title: 'PM2.5 (µg/m³)', key: 'pm25' },
			{ title: 'CO₂ (ppm)', key: 'co2' }
		]
	}

	const formatDateRange = (start, end) => {
		return `${format(parseISO(start), 'MMM dd')} - ${format(parseISO(end), 'MMM dd, yyyy')}`
	}

	const formatDateTime = (timestamp) => {
		return format(new Date(timestamp), 'MMM dd, HH:mm')
	}

	const getAlertColor = (severity) => {
		const colors = {
			critical: 'error',
			warning: 'warning',
			info: 'info',
			error: 'error'
		}
		return colors[severity] || 'info'
	}

	// Lifecycle
	onMounted(async () => {
		await deviceStore.fetchDevices()
		await alertStore.fetchAlerts()

		// Set default selected devices (first 3)
		reportConfig.value.selectedDevices = deviceStore.devices.slice(0, 3).map(d => d.id)
	})
</script>

<style scoped>
	.reports-page {
		min-height: 100vh;
		background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
	}

	.page-header {
		background: rgba(255, 255, 255, 0.9);
		backdrop-filter: blur(10px);
		border-bottom: 1px solid rgba(0, 0, 0, 0.1);
	}

	.report-config {
		position: sticky;
		top: 20px;
	}

	.report-preview {
		min-height: 600px;
	}

	.chart-container {
		background: #f8f9fa;
		border-radius: 8px;
		padding: 16px;
	}

	.chart-placeholder {
		background: #ffffff;
		border-radius: 4px;
	}

	.report-header {
		border-bottom: 2px solid #e3f2fd;
		padding-bottom: 16px;
	}

	.summary-section,
	.charts-section,
	.data-section,
	.alerts-section {
		border-left: 4px solid #2196f3;
		padding-left: 16px;
	}

	@media print {

		.page-header,
		.report-config {
			display: none;
		}

		.report-preview {
			box-shadow: none !important;
			border: none !important;
		}
	}
</style>
