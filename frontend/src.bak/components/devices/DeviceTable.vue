<template>
	<v-data-table :headers="headers" :items="devices" :search="search" :loading="loading" class="device-table"
		item-value="id" hover @click:row="handleRowClick">
		<!-- Search slot -->
		<template #top>
			<v-toolbar flat>
				<v-toolbar-title>Devices</v-toolbar-title>
				<v-divider class="mx-4" inset vertical />
				<v-text-field v-model="search" prepend-inner-icon="mdi-magnify" label="Search devices..." single-line
					hide-details clearable class="mr-4" />
				<v-btn color="primary" @click="$emit('add-device')">
					<v-icon start>mdi-plus</v-icon>
					Add Device
				</v-btn>
			</v-toolbar>
			<v-divider />
		</template>

		<!-- Status column -->
		<template #item.status="{ item }">
			<v-chip :color="item.isOnline ? 'success' : 'error'" size="small" variant="flat">
				<v-icon start size="12">mdi-circle</v-icon>
				{{ item.isOnline ? 'Online' : 'Offline' }}
			</v-chip>
		</template>

		<!-- Battery column -->
		<template #item.batteryLevel="{ item }">
			<div class="d-flex align-center">
				<v-progress-linear :model-value="item.batteryLevel" :color="getBatteryColor(item.batteryLevel)" height="6"
					rounded class="mr-2" style="width: 60px;" />
				<span class="text-caption">{{ item.batteryLevel }}%</span>
			</div>
		</template>

		<!-- Signal strength column -->
		<template #item.signalStrength="{ item }">
			<div class="d-flex align-center">
				<v-icon :color="getSignalColor(item.signalStrength)" size="16" class="mr-1">
					{{ getSignalIcon(item.signalStrength) }}
				</v-icon>
				<span class="text-caption">{{ item.signalStrength }}%</span>
			</div>
		</template>

		<!-- Last seen column -->
		<template #item.lastSeen="{ item }">
			<span class="text-body-2">
				{{ formatLastSeen(item.lastSeen) }}
			</span>
		</template>

		<!-- Location column -->
		<template #item.location="{ item }">
			<div>
				<div class="text-body-2">{{ item.location?.name || 'Unknown' }}</div>
				<div v-if="item.location?.coordinates" class="text-caption text-medium-emphasis">
					{{ item.location.coordinates.lat.toFixed(4) }}, {{ item.location.coordinates.lng.toFixed(4) }}
				</div>
			</div>
		</template>

		<!-- Actions column -->
		<template #item.actions="{ item }">
			<div class="d-flex gap-1">
				<v-btn size="small" variant="text" icon @click.stop="$emit('view-details', item)">
					<v-icon>mdi-eye</v-icon>
					<v-tooltip activator="parent">View Details</v-tooltip>
				</v-btn>

				<v-btn v-if="item.isOnline" size="small" variant="text" icon @click.stop="$emit('configure', item)">
					<v-icon>mdi-cog</v-icon>
					<v-tooltip activator="parent">Configure</v-tooltip>
				</v-btn>

				<v-menu>
					<template #activator="{ props }">
						<v-btn size="small" variant="text" icon v-bind="props" @click.stop>
							<v-icon>mdi-dots-vertical</v-icon>
						</v-btn>
					</template>

					<v-list>
						<v-list-item @click="$emit('edit', item)">
							<template #prepend>
								<v-icon>mdi-pencil</v-icon>
							</template>
							<v-list-item-title>Edit</v-list-item-title>
						</v-list-item>

						<v-list-item @click="$emit('restart', item)">
							<template #prepend>
								<v-icon>mdi-restart</v-icon>
							</template>
							<v-list-item-title>Restart</v-list-item-title>
						</v-list-item>

						<v-list-item @click="$emit('export-data', item)">
							<template #prepend>
								<v-icon>mdi-download</v-icon>
							</template>
							<v-list-item-title>Export Data</v-list-item-title>
						</v-list-item>

						<v-divider />

						<v-list-item @click="$emit('delete', item)" class="text-error">
							<template #prepend>
								<v-icon color="error">mdi-delete</v-icon>
							</template>
							<v-list-item-title>Delete</v-list-item-title>
						</v-list-item>
					</v-list>
				</v-menu>
			</div>
		</template>

		<!-- Expanded row content -->
		<template #expanded-row="{ item }">
			<tr>
				<td :colspan="headers.length">
					<v-container>
						<v-row>
							<v-col cols="12" md="6">
								<h4 class="text-h6 mb-3">Recent Measurements</h4>
								<div v-if="item.lastMeasurement" class="measurement-grid">
									<div v-for="(value, key) in item.lastMeasurement" :key="key"
										class="measurement-item d-flex justify-space-between">
										<span class="text-body-2">{{ formatMetricName(key) }}</span>
										<span class="text-body-2 font-weight-medium">
											{{ formatMetricValue(key, value) }}
										</span>
									</div>
								</div>
								<div v-else class="text-body-2 text-medium-emphasis">
									No recent measurements available
								</div>
							</v-col>

							<v-col cols="12" md="6">
								<h4 class="text-h6 mb-3">Device Information</h4>
								<div class="device-info">
									<div class="info-item d-flex justify-space-between mb-2">
										<span class="text-body-2">Device ID</span>
										<span class="text-body-2 font-weight-medium font-mono">{{ item.id }}</span>
									</div>
									<div class="info-item d-flex justify-space-between mb-2">
										<span class="text-body-2">Type</span>
										<span class="text-body-2 font-weight-medium">{{ item.type || 'Air Quality Sensor' }}</span>
									</div>
									<div class="info-item d-flex justify-space-between mb-2">
										<span class="text-body-2">Firmware</span>
										<span class="text-body-2 font-weight-medium">{{ item.firmware || 'v1.2.3' }}</span>
									</div>
									<div class="info-item d-flex justify-space-between">
										<span class="text-body-2">Uptime</span>
										<span class="text-body-2 font-weight-medium">{{ formatUptime(item.uptime) }}</span>
									</div>
								</div>
							</v-col>
						</v-row>
					</v-container>
				</td>
			</tr>
		</template>
	</v-data-table>
</template>

<script setup lang="ts">
	import { ref, computed } from 'vue'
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
		uptime?: number
	}

	interface Props {
		devices: Device[]
		loading?: boolean
	}

	const props = withDefaults(defineProps<Props>(), {
		loading: false
	})

	const emit = defineEmits<{
		'view-details': [device: Device]
		'configure': [device: Device]
		'edit': [device: Device]
		'restart': [device: Device]
		'delete': [device: Device]
		'export-data': [device: Device]
		'add-device': []
	}>()

	const search = ref('')

	const headers = [
		{ title: 'Name', key: 'name', sortable: true },
		{ title: 'Status', key: 'status', sortable: false },
		{ title: 'Location', key: 'location', sortable: false },
		{ title: 'Battery', key: 'batteryLevel', sortable: true },
		{ title: 'Signal', key: 'signalStrength', sortable: true },
		{ title: 'Last Seen', key: 'lastSeen', sortable: true },
		{ title: 'Actions', key: 'actions', sortable: false, width: '120px' }
	]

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

	const formatLastSeen = (lastSeen?: string) => {
		if (!lastSeen) return 'Never'
		try {
			return formatDistanceToNow(new Date(lastSeen), { addSuffix: true })
		} catch {
			return 'Unknown'
		}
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

	const formatUptime = (uptime?: number) => {
		if (!uptime) return 'Unknown'

		const days = Math.floor(uptime / (24 * 60 * 60))
		const hours = Math.floor((uptime % (24 * 60 * 60)) / (60 * 60))
		const minutes = Math.floor((uptime % (60 * 60)) / 60)

		if (days > 0) {
			return `${days}d ${hours}h ${minutes}m`
		} else if (hours > 0) {
			return `${hours}h ${minutes}m`
		} else {
			return `${minutes}m`
		}
	}

	const handleRowClick = (event: any, { item }: { item: Device }) => {
		emit('view-details', item)
	}
</script>

<style scoped>
	.device-table :deep(.v-data-table__tr) {
		cursor: pointer;
	}

	.device-table :deep(.v-data-table__tr:hover) {
		background-color: rgba(var(--v-theme-primary), 0.05);
	}

	.measurement-grid {
		display: grid;
		gap: 8px;
	}

	.measurement-item {
		padding: 4px 0;
		border-bottom: 1px solid rgba(var(--v-theme-outline), 0.12);
	}

	.measurement-item:last-child {
		border-bottom: none;
	}

	.device-info .info-item {
		padding: 4px 0;
	}

	.font-mono {
		font-family: 'Roboto Mono', monospace;
	}
</style>
