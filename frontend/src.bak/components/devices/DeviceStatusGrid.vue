<template>
	<div class="device-status-grid">
		<v-row>
			<v-col v-for="device in deviceStore.devices.slice(0, 6)" :key="device.id" cols="12" sm="6" md="4">
				<v-card class="device-status-card h-100" :class="{
					'device-online': device.isOnline,
					'device-offline': !device.isOnline
				}" variant="outlined" @click="selectDevice(device)">
					<v-card-text class="pa-3">
						<div class="d-flex align-center justify-space-between mb-2">
							<div class="d-flex align-center">
								<v-avatar :color="device.isOnline ? 'success' : 'error'" size="24" class="me-2">
									<v-icon :icon="getDeviceIcon(device.type)" size="14" color="white" />
								</v-avatar>
								<div>
									<div class="text-subtitle-2 font-weight-bold">
										{{ device.name }}
									</div>
									<div class="text-caption text-medium-emphasis">
										{{ device.location.name }}
									</div>
								</div>
							</div>

							<v-chip :color="device.isOnline ? 'success' : 'error'" size="x-small" variant="flat">
								{{ device.isOnline ? 'Online' : 'Offline' }}
							</v-chip>
						</div>

						<!-- Latest readings -->
						<div v-if="device.isOnline && latestReading" class="metrics-row">
							<div class="d-flex justify-space-between align-center">
								<div class="metric-item text-center">
									<div class="text-subtitle-2 font-weight-bold">
										{{ latestReading.measurements?.aqi || '--' }}
									</div>
									<div class="text-caption text-medium-emphasis">AQI</div>
								</div>

								<div class="metric-item text-center">
									<div class="text-subtitle-2 font-weight-bold">
										{{ latestReading.measurements?.temperature?.toFixed(1) || '--' }}°C
									</div>
									<div class="text-caption text-medium-emphasis">Temp</div>
								</div>

								<div class="metric-item text-center">
									<div class="text-subtitle-2 font-weight-bold">
										{{ device.batteryLevel }}%
									</div>
									<div class="text-caption text-medium-emphasis">Battery</div>
								</div>
							</div>
						</div>

						<!-- Battery indicator -->
						<div class="mt-2">
							<v-progress-linear :model-value="device.batteryLevel" :color="getBatteryColor(device.batteryLevel)"
								height="4" rounded />
							<div class="d-flex justify-space-between text-caption text-medium-emphasis mt-1">
								<span>Battery</span>
								<span>{{ device.batteryLevel }}%</span>
							</div>
						</div>
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>

		<!-- Show more devices link -->
		<div v-if="deviceStore.devices.length > 6" class="text-center mt-4">
			<v-btn variant="outlined" color="primary" to="/devices">
				View All {{ deviceStore.devices.length }} Devices
				<v-icon end>mdi-arrow-right</v-icon>
			</v-btn>
		</div>
	</div>
</template>

<script lang="ts" setup>
	import { computed } from 'vue'
	import { useDeviceStore } from '@/stores/devices'
	import { useRouter } from 'vue-router'

	// Store and router
	const deviceStore = useDeviceStore()
	const router = useRouter()

	// Methods
	const getDeviceIcon = (type: string) => {
		const icons = {
			air_quality: 'mdi-air-filter',
			temperature: 'mdi-thermometer',
			gas_sensor: 'mdi-gas-cylinder',
			noise_monitor: 'mdi-volume-high',
			water_leak: 'mdi-water-alert'
		}
		return icons[type as keyof typeof icons] || 'mdi-devices'
	}

	const getBatteryColor = (level: number) => {
		if (level > 50) return 'success'
		if (level > 20) return 'warning'
		return 'error'
	}

	const selectDevice = (device: any) => {
		router.push(`/devices?selected=${device.id}`)
	}

	// Get latest reading for each device
	const getLatestReading = (deviceId: string) => {
		return deviceStore.getLatestReading(deviceId)
	}

	// Create a computed property for the latest reading of the current device
	const latestReading = computed(() => {
		// This will be used in the template for each device
		return null // Placeholder
	})
</script>

<style scoped>
	.device-status-card {
		cursor: pointer;
		transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		border: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.device-status-card:hover {
		transform: translateY(-2px);
		box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
	}

	.device-online {
		border-left: 3px solid rgb(var(--v-theme-success));
	}

	.device-offline {
		border-left: 3px solid rgb(var(--v-theme-error));
		opacity: 0.7;
	}

	.metrics-row {
		padding: 8px 0;
		border-top: 1px solid rgba(var(--v-border-color), 0.08);
		border-bottom: 1px solid rgba(var(--v-border-color), 0.08);
		margin: 8px 0;
	}

	.metric-item {
		flex: 1;
		padding: 0 4px;
	}

	@media (max-width: 768px) {
		.device-status-card {
			margin-bottom: 8px;
		}
	}
</style>
