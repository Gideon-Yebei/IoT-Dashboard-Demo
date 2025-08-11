<template>
	<v-card class="device-card" :class="{ 'device-offline': !device.isOnline }" hover>
		<v-card-text>
			<div class="d-flex justify-space-between align-start mb-3">
				<div>
					<h3 class="text-h6 mb-1">{{ device.name }}</h3>
					<p class="text-body-2 text-medium-emphasis mb-0">{{ device.location?.name }}</p>
				</div>
				<v-chip :color="device.isOnline ? 'success' : 'error'" size="small" variant="flat">
					<v-icon start size="12">mdi-circle</v-icon>
					{{ device.isOnline ? 'Online' : 'Offline' }}
				</v-chip>
			</div>

			<div class="device-metrics">
				<div class="metric-row d-flex justify-space-between mb-2">
					<span class="text-body-2">Battery</span>
					<div class="d-flex align-center">
						<v-progress-linear :model-value="device.batteryLevel" :color="getBatteryColor(device.batteryLevel)"
							height="6" rounded class="mr-2" style="width: 60px;" />
						<span class="text-caption">{{ device.batteryLevel }}%</span>
					</div>
				</div>

				<div v-if="device.lastMeasurement" class="metric-row d-flex justify-space-between mb-2">
					<span class="text-body-2">Signal</span>
					<div class="d-flex align-center">
						<v-icon :color="getSignalColor(device.lastMeasurement.signalStrength)" size="16" class="mr-1">
							{{ getSignalIcon(device.lastMeasurement.signalStrength) }}
						</v-icon>
						<span class="text-caption">{{ device.lastMeasurement.signalStrength }}%</span>
					</div>
				</div>

				<div v-if="device.lastSeen" class="metric-row d-flex justify-space-between">
					<span class="text-body-2">Last Seen</span>
					<span class="text-caption">{{ formatLastSeen(device.lastSeen) }}</span>
				</div>
			</div>

			<v-divider class="my-3" />

			<div v-if="device.lastMeasurement" class="quick-metrics">
				<div class="metric-grid">
					<div v-for="(value, key) in getDisplayMetrics(device.lastMeasurement)" :key="key"
						class="metric-item text-center">
						<div class="text-caption text-medium-emphasis">{{ formatMetricName(key) }}</div>
						<div class="text-body-2 font-weight-medium">{{ formatMetricValue(key, value) }}</div>
					</div>
				</div>
			</div>
		</v-card-text>

		<v-card-actions>
			<v-btn variant="text" size="small" :to="`/devices/${device.id}`">
				<v-icon start>mdi-eye</v-icon>
				View Details
			</v-btn>

			<v-spacer />

			<v-btn v-if="device.isOnline" variant="text" size="small" @click="$emit('configure', device)">
				<v-icon start>mdi-cog</v-icon>
				Configure
			</v-btn>

			<v-menu>
				<template #activator="{ props }">
					<v-btn variant="text" size="small" icon v-bind="props">
						<v-icon>mdi-dots-vertical</v-icon>
					</v-btn>
				</template>

				<v-list>
					<v-list-item @click="$emit('edit', device)">
						<template #prepend>
							<v-icon>mdi-pencil</v-icon>
						</template>
						<v-list-item-title>Edit Device</v-list-item-title>
					</v-list-item>

					<v-list-item @click="$emit('restart', device)">
						<template #prepend>
							<v-icon>mdi-restart</v-icon>
						</template>
						<v-list-item-title>Restart</v-list-item-title>
					</v-list-item>

					<v-divider />

					<v-list-item @click="$emit('delete', device)" class="text-error">
						<template #prepend>
							<v-icon color="error">mdi-delete</v-icon>
						</template>
						<v-list-item-title>Delete Device</v-list-item-title>
					</v-list-item>
				</v-list>
			</v-menu>
		</v-card-actions>
	</v-card>
</template>

<script setup lang="ts">
	import { computed } from 'vue'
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
		lastSeen?: string
		lastMeasurement?: {
			signalStrength: number
			temperature?: number
			humidity?: number
			pm25?: number
			pm10?: number
			co2?: number
			pressure?: number
			[key: string]: any
		}
	}

	interface Props {
		device: Device
	}

	const props = defineProps<Props>()

	const emit = defineEmits<{
		'view-details': [device: Device]
		'configure': [device: Device]
		'edit': [device: Device]
		'restart': [device: Device]
		'delete': [device: Device]
	}>()

	const getBatteryColor = (level: number) => {
		if (level > 60) return 'success'
		if (level > 30) return 'warning'
		return 'error'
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

	const formatLastSeen = (lastSeen: string) => {
		try {
			return formatDistanceToNow(new Date(lastSeen), { addSuffix: true })
		} catch {
			return 'Unknown'
		}
	}

	const getDisplayMetrics = (measurement: any) => {
		const priority = ['temperature', 'humidity', 'pm25', 'co2']
		const result: Record<string, any> = {}

		priority.forEach(key => {
			if (measurement[key] !== undefined) {
				result[key] = measurement[key]
			}
		})

		return result
	}

	const formatMetricName = (key: string) => {
		const names: Record<string, string> = {
			temperature: 'Temp',
			humidity: 'Humidity',
			pm25: 'PM2.5',
			pm10: 'PM10',
			co2: 'CO₂',
			pressure: 'Pressure'
		}
		return names[key] || key
	}

	const formatMetricValue = (key: string, value: any) => {
		if (value === null || value === undefined) return 'N/A'

		const units: Record<string, string> = {
			temperature: '°C',
			humidity: '%',
			pm25: 'µg/m³',
			pm10: 'µg/m³',
			co2: 'ppm',
			pressure: 'hPa'
		}

		if (typeof value === 'number') {
			return `${value.toFixed(1)}${units[key] || ''}`
		}

		return String(value)
	}
</script>

<style scoped>
	.device-card {
		transition: all 0.3s ease;
	}

	.device-card:hover {
		transform: translateY(-2px);
	}

	.device-offline {
		opacity: 0.7;
	}

	.metric-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
		gap: 12px;
	}

	.metric-item {
		padding: 8px 4px;
		border-radius: 8px;
		background: rgba(var(--v-theme-surface-variant), 0.1);
	}
</style>
