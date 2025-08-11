<template>
	<div class="devices-page pa-4">
		<!-- Page Header -->
		<div class="d-flex align-center justify-space-between mb-6">
			<div>
				<h1 class="text-h4 font-weight-bold mb-2">
					<v-icon class="me-2" size="32" color="primary">mdi-devices</v-icon>
					Device Management
				</h1>
				<p class="text-subtitle-1 text-medium-emphasis">
					Monitor and manage your IoT devices
				</p>
			</div>

			<div class="d-flex align-center ga-2">
				<v-btn variant="outlined" @click="refreshDevices" :loading="deviceStore.loading">
					<v-icon start>mdi-refresh</v-icon>
					Refresh
				</v-btn>

				<v-btn color="primary" variant="flat" @click="showAddDevice = true">
					<v-icon start>mdi-plus</v-icon>
					Add Device
				</v-btn>
			</div>
		</div>

		<!-- Quick Stats -->
		<v-row class="mb-6">
			<v-col cols="12" sm="6" lg="3">
				<StatsCard title="Total Devices" :value="deviceStore.deviceStats.total" icon="mdi-devices" color="primary" />
			</v-col>
			<v-col cols="12" sm="6" lg="3">
				<StatsCard title="Online" :value="deviceStore.deviceStats.online" icon="mdi-check-circle" color="success"
					:subtitle="`${Math.round((deviceStore.deviceStats.online / deviceStore.deviceStats.total) * 100)}% uptime`" />
			</v-col>
			<v-col cols="12" sm="6" lg="3">
				<StatsCard title="Critical Battery" :value="deviceStore.deviceStats.criticalBattery" icon="mdi-battery-alert"
					color="error" />
			</v-col>
			<v-col cols="12" sm="6" lg="3">
				<StatsCard title="Avg Battery" :value="`${deviceStore.deviceStats.averageBatteryLevel}%`" icon="mdi-battery"
					color="info" />
			</v-col>
		</v-row>

		<!-- Filters and Search -->
		<v-card class="mb-6">
			<v-card-text>
				<v-row align="center">
					<v-col cols="12" md="4">
						<v-text-field v-model="searchQuery" label="Search devices..." prepend-inner-icon="mdi-magnify"
							variant="outlined" density="compact" hide-details clearable />
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="statusFilter" :items="statusOptions" label="Status" variant="outlined" density="compact"
							hide-details clearable />
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="typeFilter" :items="deviceTypes" label="Type" variant="outlined" density="compact"
							hide-details clearable />
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="locationFilter" :items="locations" label="Location" variant="outlined" density="compact"
							hide-details clearable />
					</v-col>

					<v-col cols="12" md="2">
						<v-btn-toggle v-model="viewMode" variant="outlined" mandatory class="d-flex">
							<v-btn value="grid" size="small">
								<v-icon>mdi-view-grid</v-icon>
							</v-btn>
							<v-btn value="list" size="small">
								<v-icon>mdi-view-list</v-icon>
							</v-btn>
						</v-btn-toggle>
					</v-col>
				</v-row>
			</v-card-text>
		</v-card>

		<!-- Device Grid/List -->
		<div v-if="viewMode === 'grid'">
			<v-row>
				<v-col v-for="device in filteredDevices" :key="device.id" cols="12" sm="6" lg="4" xl="3">
					<DeviceCard :device="device" @click="selectDevice(device)" @refresh="refreshDevice(device.id)" />
				</v-col>
			</v-row>
		</div>

		<div v-else>
			<DeviceTable :devices="filteredDevices" @select="selectDevice" @refresh="refreshDevice" />
		</div>

		<!-- Empty State -->
		<v-empty-state v-if="filteredDevices.length === 0 && !deviceStore.loading" headline="No devices found"
			title="No devices match your current filters"
			text="Try adjusting your search criteria or add a new device to get started." icon="mdi-devices">
			<template #actions>
				<v-btn color="primary" variant="flat" @click="clearFilters">
					Clear Filters
				</v-btn>
			</template>
		</v-empty-state>

		<!-- Device Detail Dialog -->
		<DeviceDetailDialog v-model="showDeviceDetail" :device="selectedDevice" @close="selectedDevice = null"
			@refresh="refreshDevice" />

		<!-- Add Device Dialog -->
		<AddDeviceDialog v-model="showAddDevice" @added="handleDeviceAdded" />

		<!-- Loading Overlay -->
		<v-overlay v-model="deviceStore.loading" contained class="align-center justify-center">
			<v-progress-circular indeterminate size="64" color="primary" />
			<div class="text-h6 mt-4">Loading devices...</div>
		</v-overlay>
	</div>
</template>

<script lang="ts" setup>
	import { ref, computed, onMounted, watch } from 'vue'
	import { useDeviceStore } from '../stores/devices'
	import StatsCard from '../components/dashboard/StatsCard.vue'
	import DeviceCard from '../components/devices/DeviceCard.vue'
	import DeviceTable from '../components/devices/DeviceTable.vue'
	import DeviceDetailDialog from '../components/devices/DeviceDetailDialog.vue'
	import AddDeviceDialog from '../components/devices/AddDeviceDialog.vue'

	// Store
	const deviceStore = useDeviceStore()

	// Local state
	const searchQuery = ref('')
	const statusFilter = ref(null)
	const typeFilter = ref(null)
	const locationFilter = ref(null)
	const viewMode = ref('grid')
	const selectedDevice = ref(null)
	const showDeviceDetail = ref(false)
	const showAddDevice = ref(false)

	// Filter options
	const statusOptions = [
		{ title: 'Online', value: 'online' },
		{ title: 'Offline', value: 'offline' }
	]

	// Computed properties
	const deviceTypes = computed(() => {
		const types = [...new Set(deviceStore.devices.map(d => d.type))]
		return types.map(type => ({
			title: type.replace('_', ' ').toUpperCase(),
			value: type
		}))
	})

	const locations = computed(() => {
		const locs = [...new Set(deviceStore.devices.map(d => d.location.name))]
		return locs.map(location => ({
			title: location,
			value: location
		}))
	})

	const filteredDevices = computed(() => {
		let devices = deviceStore.devices

		// Apply search filter
		if (searchQuery.value) {
			devices = deviceStore.searchDevices(searchQuery.value)
		}

		// Apply other filters
		const filters: any = {}
		if (statusFilter.value) filters.status = statusFilter.value
		if (typeFilter.value) filters.type = typeFilter.value
		if (locationFilter.value) filters.location = locationFilter.value

		if (Object.keys(filters).length > 0) {
			devices = deviceStore.filterDevices(filters)
		}

		return devices
	})

	// Methods
	const refreshDevices = async () => {
		await deviceStore.refreshAllDevices()
	}

	const refreshDevice = async (deviceId: string) => {
		await deviceStore.refreshDevice(deviceId)
	}

	const selectDevice = (device: any) => {
		selectedDevice.value = device
		showDeviceDetail.value = true
	}

	const clearFilters = () => {
		searchQuery.value = ''
		statusFilter.value = null
		typeFilter.value = null
		locationFilter.value = null
	}

	const handleDeviceAdded = (device: any) => {
		// Refresh devices list after adding new device
		refreshDevices()
	}

	// Watch for device selection changes
	watch(selectedDevice, (device) => {
		if (device) {
			// Load additional device data if needed
			deviceStore.fetchDeviceHistory(device.id, 24)
		}
	})

	// Lifecycle
	onMounted(async () => {
		// Load devices if not already loaded
		if (deviceStore.devices.length === 0) {
			await deviceStore.fetchDevices()
		}
	})
</script>

<style scoped>
	.devices-page {
		min-height: 100vh;
		background: linear-gradient(135deg,
				rgba(var(--v-theme-primary), 0.02) 0%,
				rgba(var(--v-theme-surface), 1) 100%);
	}

	@media (max-width: 768px) {
		.devices-page {
			padding: 16px !important;
		}
	}
</style>
