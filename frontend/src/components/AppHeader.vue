<template>
	<v-app-bar color="surface" :height="64" flat class="app-header">
		<!-- Menu toggle -->
		<v-btn icon="mdi-menu" variant="text" @click="appStore.toggleSidebar" class="me-2"></v-btn>

		<!-- Breadcrumb -->
		<div class="d-flex align-center">
			<v-icon icon="mdi-home" class="me-2 text-medium-emphasis"></v-icon>
			<v-breadcrumbs :items="breadcrumbItems" density="compact" class="pa-0">
				<template v-slot:divider>
					<v-icon icon="mdi-chevron-right" size="16"></v-icon>
				</template>
			</v-breadcrumbs>
		</div>

		<v-spacer></v-spacer>

		<!-- Real-time indicator -->
		<v-chip :color="appStore.connected ? 'success' : 'error'" size="small" class="me-3">
			<v-icon :icon="appStore.connected ? 'mdi-wifi' : 'mdi-wifi-off'" start></v-icon>
			{{ appStore.connected ? 'Live' : 'Offline' }}
		</v-chip>

		<!-- Current device indicator -->
		<v-chip v-if="currentDevice" color="primary" variant="tonal" size="small" class="me-3">
			<v-icon icon="mdi-antenna" start></v-icon>
			{{ currentDevice.name }}
		</v-chip>

		<!-- Time range selector -->
		<v-select v-model="appStore.selectedTimeRange" :items="timeRangeOptions" variant="outlined" density="compact"
			hide-details style="width: 120px" class="me-3"></v-select>

		<!-- Quick actions -->
		<div class="d-flex align-center">
			<!-- Notifications -->
			<v-menu>
				<template v-slot:activator="{ props }">
					<v-btn icon variant="text" v-bind="props" class="me-2">
						<v-badge :content="appStore.activeAlerts.length" :model-value="appStore.activeAlerts.length > 0"
							color="error">
							<v-icon icon="mdi-bell"></v-icon>
						</v-badge>
					</v-btn>
				</template>

				<v-card width="400" max-height="500" class="notification-card">
					<v-card-title class="d-flex align-center justify-space-between">
						<span>Alerts</span>
						<v-chip v-if="appStore.activeAlerts.length > 0" color="error" size="small"
							:text="appStore.activeAlerts.length.toString()"></v-chip>
					</v-card-title>

					<v-divider></v-divider>

					<v-card-text class="pa-0" style="max-height: 400px; overflow-y: auto;">
						<v-list v-if="appStore.activeAlerts.length > 0" density="compact">
							<v-list-item v-for="alert in appStore.activeAlerts.slice(0, 10)" :key="alert.id" class="alert-item">
								<template v-slot:prepend>
									<v-icon :icon="getSeverityIcon(alert.severity)" :color="getSeverityColor(alert.severity)"
										size="20"></v-icon>
								</template>

								<v-list-item-title class="text-subtitle-2">
									{{ alert.deviceName }}
								</v-list-item-title>

								<v-list-item-subtitle class="text-caption">
									{{ alert.message }}
								</v-list-item-subtitle>

								<template v-slot:append>
									<div class="text-right">
										<div class="text-caption text-medium-emphasis">
											{{ formatTime(alert.timestamp) }}
										</div>
										<v-btn icon="mdi-check" size="x-small" variant="text"
											@click="appStore.acknowledgeAlert(alert.id)"></v-btn>
									</div>
								</template>
							</v-list-item>
						</v-list>

						<div v-else class="text-center pa-6 text-medium-emphasis">
							<v-icon icon="mdi-check-circle" size="48" class="mb-2"></v-icon>
							<div>No active alerts</div>
						</div>
					</v-card-text>

					<v-divider></v-divider>

					<v-card-actions>
						<v-spacer></v-spacer>
						<v-btn text="View All" variant="text" color="primary" to="/alerts"></v-btn>
					</v-card-actions>
				</v-card>
			</v-menu>

			<!-- Export data -->
			<v-btn icon="mdi-download" variant="text" @click="exportData" class="me-2"></v-btn>

			<!-- Refresh -->
			<v-btn icon="mdi-refresh" variant="text" @click="refreshData" :loading="refreshing" class="me-2"></v-btn>

			<!-- Settings -->
			<v-btn icon="mdi-cog" variant="text" @click="openSettings"></v-btn>
		</div>
	</v-app-bar>
</template>

<script lang="ts" setup>
	import { computed, ref } from 'vue'
	import { useRoute } from 'vue-router'
	import { useAppStore } from '~/stores/app'

	const appStore = useAppStore()
	const route = useRoute()
	const refreshing = ref(false)

	const timeRangeOptions = [
		{ title: '15 minutes', value: '15m' },
		{ title: '1 hour', value: '1h' },
		{ title: '6 hours', value: '6h' },
		{ title: '24 hours', value: '24h' },
	]

	const breadcrumbItems = computed(() => {
		const items = [{ title: 'Dashboard', disabled: false }]

		if (route.path !== '/') {
			const pathSegments = route.path.split('/').filter(Boolean)
			pathSegments.forEach(segment => {
				items.push({
					title: segment.charAt(0).toUpperCase() + segment.slice(1),
					disabled: false
				})
			})
		}

		return items
	})

	const currentDevice = computed(() => {
		return appStore.devices.find(d => d.id === appStore.selectedDevice)
	})

	const getSeverityIcon = (severity: string) => {
		const icons = {
			critical: 'mdi-alert-circle',
			warning: 'mdi-alert',
			error: 'mdi-close-circle',
			info: 'mdi-information'
		}
		return icons[severity as keyof typeof icons] || 'mdi-alert'
	}

	const getSeverityColor = (severity: string) => {
		const colors = {
			critical: 'error',
			warning: 'warning',
			error: 'error',
			info: 'info'
		}
		return colors[severity as keyof typeof colors] || 'grey'
	}

	const formatTime = (timestamp: string) => {
		return new Date(timestamp).toLocaleTimeString()
	}

	const refreshData = async () => {
		refreshing.value = true
		try {
			await appStore.loadInitialData()
		} finally {
			refreshing.value = false
		}
	}

	const exportData = () => {
		// Implement data export functionality
		console.log('Exporting data...')
	}

	const openSettings = () => {
		// Implement settings dialog
		console.log('Opening settings...')
	}
</script>

<style scoped>
	.app-header {
		backdrop-filter: blur(10px);
		border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
	}

	.notification-card {
		box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
	}

	.alert-item {
		border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
	}

	.alert-item:last-child {
		border-bottom: none;
	}
</style>
