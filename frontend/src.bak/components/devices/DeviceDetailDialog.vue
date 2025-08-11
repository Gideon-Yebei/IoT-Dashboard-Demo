<template>
	<v-dialog v-model="dialog" max-width="800px" scrollable @update:model-value="handleDialogChange">
		<v-card>
			<v-card-title class="d-flex align-center justify-space-between">
				<div class="d-flex align-center">
					<v-icon class="mr-3" size="24">mdi-memory</v-icon>
					<span>{{ device?.name || 'Device Details' }}</span>
				</div>
				<v-btn icon variant="text" @click="closeDialog">
					<v-icon>mdi-close</v-icon>
				</v-btn>
			</v-card-title>

			<v-card-text v-if="device" class="pa-0">
				<v-container>
					<!-- Device Status Header -->
					<v-row class="mb-4">
						<v-col cols="12">
							<v-card variant="outlined">
								<v-card-text>
									<div class="d-flex align-center justify-space-between mb-3">
										<div>
											<h3 class="text-h5">{{ device.name }}</h3>
											<p class="text-body-1 text-medium-emphasis mb-0">
												{{ device.location?.name || 'Unknown Location' }}
											</p>
										</div>
										<v-chip :color="device.isOnline ? 'success' : 'error'" size="large" variant="flat">
											<v-icon start>mdi-circle</v-icon>
											{{ device.isOnline ? 'Online' : 'Offline' }}
										</v-chip>
									</div>

									<v-row>
										<v-col cols="12" md="4">
											<div class="metric-card">
												<div class="metric-label">Battery Level</div>
												<div class="d-flex align-center">
													<v-progress-circular :model-value="device.batteryLevel"
														:color="getBatteryColor(device.batteryLevel)" size="50" width="6" class="mr-3">
														<span class="text-caption">{{ device.batteryLevel }}%</span>
													</v-progress-circular>
													<div>
														<div class="text-body-2 font-weight-medium">
															{{ getBatteryStatus(device.batteryLevel) }}
														</div>
														<div class="text-caption text-medium-emphasis">
															{{ getBatteryTimeRemaining(device.batteryLevel) }}
														</div>
													</div>
												</div>
											</div>
										</v-col>

										<v-col cols="12" md="4">
											<div class="metric-card">
												<div class="metric-label">Signal Strength</div>
												<div class="d-flex align-center">
													<v-icon :color="getSignalColor(device.signalStrength)" size="32" class="mr-3">
														{{ getSignalIcon(device.signalStrength) }}
													</v-icon>
													<div>
														<div class="text-body-2 font-weight-medium">
															{{ device.signalStrength }}%
														</div>
														<div class="text-caption text-medium-emphasis">
															{{ getSignalStatus(device.signalStrength) }}
														</div>
													</div>
												</div>
											</div>
										</v-col>

										<v-col cols="12" md="4">
											<div class="metric-card">
												<div class="metric-label">Last Communication</div>
												<div>
													<div class="text-body-2 font-weight-medium">
														{{ formatLastSeen(device.lastSeen) }}
													</div>
													<div class="text-caption text-medium-emphasis">
														{{ device.lastSeen ? new Date(device.lastSeen).toLocaleString() : 'Never' }}
													</div>
												</div>
											</div>
										</v-col>
									</v-row>
								</v-card-text>
							</v-card>
						</v-col>
					</v-row>

					<!-- Tabs for Different Sections -->
					<v-row>
						<v-col cols="12">
							<v-tabs v-model="activeTab" bg-color="transparent">
								<v-tab value="measurements">
									<v-icon start>mdi-chart-line</v-icon>
									Measurements
								</v-tab>
								<v-tab value="configuration">
									<v-icon start>mdi-cog</v-icon>
									Configuration
								</v-tab>
								<v-tab value="alerts">
									<v-icon start>mdi-alert</v-icon>
									Alerts
								</v-tab>
								<v-tab value="history">
									<v-icon start>mdi-history</v-icon>
									History
								</v-tab>
							</v-tabs>

							<v-window v-model="activeTab" class="mt-4">
								<!-- Measurements Tab -->
								<v-window-item value="measurements">
									<v-card variant="outlined">
										<v-card-title>
											<v-icon start>mdi-thermometer</v-icon>
											Current Measurements
										</v-card-title>
										<v-card-text>
											<div v-if="device.lastMeasurement" class="measurements-grid">
												<div v-for="(value, key) in device.lastMeasurement" :key="key" class="measurement-card">
													<div class="measurement-icon">
														<v-icon :color="getMeasurementColor(key, value)" size="24">
															{{ getMeasurementIcon(key) }}
														</v-icon>
													</div>
													<div class="measurement-content">
														<div class="measurement-label">{{ formatMetricName(key) }}</div>
														<div class="measurement-value">{{ formatMetricValue(key, value) }}</div>
														<div class="measurement-status">{{ getMeasurementStatus(key, value) }}</div>
													</div>
												</div>
											</div>
											<div v-else class="text-center pa-4">
												<v-icon size="48" color="grey">mdi-database-off</v-icon>
												<p class="text-body-1 text-medium-emphasis mt-2">
													No measurement data available
												</p>
											</div>
										</v-card-text>
									</v-card>
								</v-window-item>

								<!-- Configuration Tab -->
								<v-window-item value="configuration">
									<v-card variant="outlined">
										<v-card-title>
											<v-icon start>mdi-cog</v-icon>
											Device Configuration
										</v-card-title>
										<v-card-text>
											<v-row>
												<v-col cols="12" md="6">
													<v-text-field v-model="deviceConfig.name" label="Device Name" prepend-icon="mdi-tag"
														variant="outlined" />
												</v-col>
												<v-col cols="12" md="6">
													<v-text-field v-model="deviceConfig.location" label="Location" prepend-icon="mdi-map-marker"
														variant="outlined" />
												</v-col>
												<v-col cols="12" md="6">
													<v-text-field v-model="deviceConfig.measurementInterval"
														label="Measurement Interval (seconds)" type="number" prepend-icon="mdi-timer"
														variant="outlined" />
												</v-col>
												<v-col cols="12" md="6">
													<v-text-field v-model="deviceConfig.reportingInterval" label="Reporting Interval (seconds)"
														type="number" prepend-icon="mdi-upload" variant="outlined" />
												</v-col>
												<v-col cols="12">
													<v-switch v-model="deviceConfig.lowPowerMode" label="Low Power Mode"
														prepend-icon="mdi-battery" color="primary" />
												</v-col>
											</v-row>

											<v-divider class="my-4" />

											<div class="d-flex gap-2">
												<v-btn color="primary" @click="saveConfiguration">
													<v-icon start>mdi-content-save</v-icon>
													Save Configuration
												</v-btn>
												<v-btn variant="outlined" @click="resetConfiguration">
													<v-icon start>mdi-restore</v-icon>
													Reset to Defaults
												</v-btn>
											</div>
										</v-card-text>
									</v-card>
								</v-window-item>

								<!-- Alerts Tab -->
								<v-window-item value="alerts">
									<v-card variant="outlined">
										<v-card-title>
											<v-icon start>mdi-alert</v-icon>
											Device Alerts
										</v-card-title>
										<v-card-text>
											<div v-if="deviceAlerts.length > 0">
												<v-list>
													<v-list-item v-for="alert in deviceAlerts" :key="alert.id" class="mb-2">
														<template #prepend>
															<v-icon
																:color="alert.severity === 'critical' ? 'error' : alert.severity === 'warning' ? 'warning' : 'info'">
																{{ alert.severity === 'critical' ? 'mdi-alert-circle' : alert.severity === 'warning' ? 'mdi-alert' : 'mdi-information' }}
															</v-icon>
														</template>

														<v-list-item-title>{{ alert.message }}</v-list-item-title>
														<v-list-item-subtitle>
															{{ formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true }) }}
														</v-list-item-subtitle>

														<template #append>
															<v-chip :color="alert.status === 'active' ? 'error' : 'success'" size="small"
																variant="flat">
																{{ alert.status }}
															</v-chip>
														</template>
													</v-list-item>
												</v-list>
											</div>
											<div v-else class="text-center pa-4">
												<v-icon size="48" color="success">mdi-check-circle</v-icon>
												<p class="text-body-1 text-medium-emphasis mt-2">
													No alerts for this device
												</p>
											</div>
										</v-card-text>
									</v-card>
								</v-window-item>

								<!-- History Tab -->
								<v-window-item value="history">
									<v-card variant="outlined">
										<v-card-title>
											<v-icon start>mdi-history</v-icon>
											Device History
										</v-card-title>
										<v-card-text>
											<div class="mb-4">
												<v-btn-toggle v-model="historyPeriod" variant="outlined" divided>
													<v-btn value="24h">24 Hours</v-btn>
													<v-btn value="7d">7 Days</v-btn>
													<v-btn value="30d">30 Days</v-btn>
												</v-btn-toggle>
											</div>

											<div class="history-placeholder text-center pa-8">
												<v-icon size="64" color="grey">mdi-chart-line</v-icon>
												<p class="text-h6 text-medium-emphasis mt-4">
													Historical Chart Component
												</p>
												<p class="text-body-2 text-medium-emphasis">
													Chart showing device measurements over {{ historyPeriod }}
												</p>
											</div>
										</v-card-text>
									</v-card>
								</v-window-item>
							</v-window>
						</v-col>
					</v-row>
				</v-container>
			</v-card-text>

			<v-card-actions>
				<v-spacer />
				<v-btn variant="text" @click="closeDialog">Close</v-btn>
				<v-btn v-if="device?.isOnline" color="primary" variant="flat" @click="$emit('restart-device', device)">
					<v-icon start>mdi-restart</v-icon>
					Restart Device
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script setup lang="ts">
	import { ref, computed, watch } from 'vue'
	import { formatDistanceToNow } from 'date-fns'

	interface Device {
		id: string
		name: string
		location?: {
			name: string
			coordinates?: {
				lat: number
				lng: number
			}
		}
		isOnline: boolean
		batteryLevel: number
		signalStrength: number
		lastSeen?: string
		lastMeasurement?: Record<string, any>
		type?: string
		firmware?: string
	}

	interface Alert {
		id: string
		message: string
		severity: 'critical' | 'warning' | 'info'
		status: 'active' | 'resolved'
		timestamp: string
	}

	interface Props {
		modelValue: boolean
		device: Device | null
		alerts?: Alert[]
	}

	const props = withDefaults(defineProps<Props>(), {
		alerts: () => []
	})

	const emit = defineEmits<{
		'update:modelValue': [value: boolean]
		'restart-device': [device: Device]
		'save-configuration': [device: Device, config: any]
	}>()

	const dialog = computed({
		get: () => props.modelValue,
		set: (value) => emit('update:modelValue', value)
	})

	const activeTab = ref('measurements')
	const historyPeriod = ref('24h')

	const deviceConfig = ref({
		name: '',
		location: '',
		measurementInterval: 60,
		reportingInterval: 300,
		lowPowerMode: false
	})

	const deviceAlerts = computed(() => {
		return props.alerts.filter(alert => alert.deviceId === props.device?.id) || []
	})

	// Initialize device config when device changes
	watch(() => props.device, (newDevice) => {
		if (newDevice) {
			deviceConfig.value = {
				name: newDevice.name,
				location: newDevice.location?.name || '',
				measurementInterval: 60,
				reportingInterval: 300,
				lowPowerMode: false
			}
		}
	}, { immediate: true })

	const handleDialogChange = (value: boolean) => {
		if (!value) {
			// Reset tab when closing
			activeTab.value = 'measurements'
		}
	}

	const closeDialog = () => {
		dialog.value = false
	}

	const getBatteryColor = (level: number) => {
		if (level > 60) return 'success'
		if (level > 30) return 'warning'
		return 'error'
	}

	const getBatteryStatus = (level: number) => {
		if (level > 80) return 'Excellent'
		if (level > 60) return 'Good'
		if (level > 30) return 'Low'
		return 'Critical'
	}

	const getBatteryTimeRemaining = (level: number) => {
		const hoursRemaining = Math.floor(level / 5) // Rough estimate
		if (hoursRemaining > 24) return `~${Math.floor(hoursRemaining / 24)} days`
		if (hoursRemaining > 0) return `~${hoursRemaining} hours`
		return 'Replace soon'
	}

	const getSignalColor = (strength: number) => {
		if (strength > 70) return 'success'
		if (strength > 40) return 'warning'
		return 'error'
	}

	const getSignalIcon = (strength: number) => {
		if (strength > 70) return 'mdi-wifi'
		if (strength > 40) return 'mdi-wifi-strength-2'
		return 'mdi-wifi-strength-1'
	}

	const getSignalStatus = (strength: number) => {
		if (strength > 70) return 'Excellent'
		if (strength > 40) return 'Good'
		return 'Poor'
	}

	const formatLastSeen = (lastSeen?: string) => {
		if (!lastSeen) return 'Never'
		try {
			return formatDistanceToNow(new Date(lastSeen), { addSuffix: true })
		} catch {
			return 'Unknown'
		}
	}

	const getMeasurementIcon = (key: string) => {
		const icons: Record<string, string> = {
			temperature: 'mdi-thermometer',
			humidity: 'mdi-water-percent',
			pm25: 'mdi-smoke',
			pm10: 'mdi-smoke',
			co2: 'mdi-molecule-co2',
			pressure: 'mdi-gauge',
			signalStrength: 'mdi-wifi'
		}
		return icons[key] || 'mdi-chart-line'
	}

	const getMeasurementColor = (key: string, value: any) => {
		if (typeof value !== 'number') return 'grey'

		// Define thresholds for different measurements
		const thresholds: Record<string, { good: number, warning: number }> = {
			temperature: { good: 25, warning: 35 },
			humidity: { good: 60, warning: 80 },
			pm25: { good: 35, warning: 75 },
			pm10: { good: 50, warning: 100 },
			co2: { good: 1000, warning: 2000 }
		}

		const threshold = thresholds[key]
		if (!threshold) return 'primary'

		if (value <= threshold.good) return 'success'
		if (value <= threshold.warning) return 'warning'
		return 'error'
	}

	const getMeasurementStatus = (key: string, value: any) => {
		if (typeof value !== 'number') return ''

		const color = getMeasurementColor(key, value)
		const statusMap = {
			success: 'Good',
			warning: 'Moderate',
			error: 'Poor',
			primary: 'Normal'
		}

		return statusMap[color as keyof typeof statusMap] || ''
	}

	const formatMetricName = (key: string) => {
		const names: Record<string, string> = {
			temperature: 'Temperature',
			humidity: 'Humidity',
			pm25: 'PM2.5',
			pm10: 'PM10',
			co2: 'CO₂',
			pressure: 'Pressure',
			signalStrength: 'Signal Strength'
		}
		return names[key] || key.replace(/([A-Z])/g, ' $1').trim()
	}

	const formatMetricValue = (key: string, value: any) => {
		if (value === null || value === undefined) return 'N/A'

		const units: Record<string, string> = {
			temperature: '°C',
			humidity: '%',
			pm25: 'µg/m³',
			pm10: 'µg/m³',
			co2: 'ppm',
			pressure: 'hPa',
			signalStrength: '%'
		}

		if (typeof value === 'number') {
			return `${value.toFixed(1)}${units[key] || ''}`
		}

		return String(value)
	}

	const saveConfiguration = () => {
		if (props.device) {
			emit('save-configuration', props.device, deviceConfig.value)
		}
	}

	const resetConfiguration = () => {
		if (props.device) {
			deviceConfig.value = {
				name: props.device.name,
				location: props.device.location?.name || '',
				measurementInterval: 60,
				reportingInterval: 300,
				lowPowerMode: false
			}
		}
	}
</script>

<style scoped>
	.metric-card {
		padding: 16px;
		border: 1px solid rgba(var(--v-theme-outline), 0.12);
		border-radius: 8px;
		height: 100%;
	}

	.metric-label {
		font-size: 0.875rem;
		color: rgba(var(--v-theme-on-surface), 0.6);
		margin-bottom: 8px;
	}

	.measurements-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 16px;
	}

	.measurement-card {
		display: flex;
		align-items: center;
		padding: 16px;
		border: 1px solid rgba(var(--v-theme-outline), 0.12);
		border-radius: 8px;
		transition: all 0.3s ease;
	}

	.measurement-card:hover {
		transform: translateY(-2px);
		box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
	}

	.measurement-icon {
		margin-right: 16px;
	}

	.measurement-content {
		flex: 1;
	}

	.measurement-label {
		font-size: 0.875rem;
		color: rgba(var(--v-theme-on-surface), 0.6);
		margin-bottom: 4px;
	}

	.measurement-value {
		font-size: 1.25rem;
		font-weight: 600;
		margin-bottom: 4px;
	}

	.measurement-status {
		font-size: 0.75rem;
		color: rgba(var(--v-theme-on-surface), 0.6);
	}

	.history-placeholder {
		border: 2px dashed rgba(var(--v-theme-outline), 0.3);
		border-radius: 8px;
	}
</style>
