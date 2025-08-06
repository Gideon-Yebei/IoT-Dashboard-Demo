<template>
	<div class="alerts-page">
		<!-- Page Header -->
		<div class="page-header mb-6">
			<div class="d-flex align-center justify-space-between">
				<div>
					<h1 class="text-h4 font-weight-bold mb-2">Alert Management</h1>
					<p class="text-subtitle-1 text-medium-emphasis">
						Monitor and manage system alerts across all devices
					</p>
				</div>

				<div class="d-flex align-center ga-3">
					<v-chip :color="appStore.activeAlerts.length > 0 ? 'error' : 'success'" variant="tonal" size="large">
						<v-icon :icon="appStore.activeAlerts.length > 0 ? 'mdi-alert' : 'mdi-check-circle'" start></v-icon>
						{{ appStore.activeAlerts.length }} Active Alerts
					</v-chip>

					<v-btn prepend-icon="mdi-refresh" variant="outlined" @click="refreshAlerts" :loading="loading">
						Refresh
					</v-btn>
				</div>
			</div>
		</div>

		<!-- Alert Summary Cards -->
		<v-row class="mb-6">
			<v-col cols="12" sm="6" md="3">
				<v-card color="error" variant="tonal">
					<v-card-text class="text-center pa-6">
						<v-icon icon="mdi-alert-circle" size="40" class="mb-3"></v-icon>
						<div class="text-h3 font-weight-bold mb-1">
							{{ criticalAlerts.length }}
						</div>
						<div class="text-subtitle-1">Critical</div>
					</v-card-text>
				</v-card>
			</v-col>

			<v-col cols="12" sm="6" md="3">
				<v-card color="warning" variant="tonal">
					<v-card-text class="text-center pa-6">
						<v-icon icon="mdi-alert" size="40" class="mb-3"></v-icon>
						<div class="text-h3 font-weight-bold mb-1">
							{{ warningAlerts.length }}
						</div>
						<div class="text-subtitle-1">Warning</div>
					</v-card-text>
				</v-card>
			</v-col>

			<v-col cols="12" sm="6" md="3">
				<v-card color="info" variant="tonal">
					<v-card-text class="text-center pa-6">
						<v-icon icon="mdi-information" size="40" class="mb-3"></v-icon>
						<div class="text-h3 font-weight-bold mb-1">
							{{ infoAlerts.length }}
						</div>
						<div class="text-subtitle-1">Info</div>
					</v-card-text>
				</v-card>
			</v-col>

			<v-col cols="12" sm="6" md="3">
				<v-card color="success" variant="tonal">
					<v-card-text class="text-center pa-6">
						<v-icon icon="mdi-check-circle" size="40" class="mb-3"></v-icon>
						<div class="text-h3 font-weight-bold mb-1">
							{{ acknowledgedAlerts.length }}
						</div>
						<div class="text-subtitle-1">Acknowledged</div>
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>

		<!-- Enhanced Filters and Controls -->
		<v-card class="mb-6" variant="outlined">
			<v-card-text>
				<!-- Search and Primary Filters -->
				<v-row align="center" class="mb-4">
					<v-col cols="12" md="4">
						<v-text-field v-model="searchQuery" label="Search alerts..." prepend-inner-icon="mdi-magnify"
							variant="outlined" density="compact" clearable hide-details></v-text-field>
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="selectedSeverity" :items="severityOptions" label="Severity" variant="outlined"
							density="compact" clearable multiple chips hide-details></v-select>
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="selectedStatus" :items="statusOptions" label="Status" variant="outlined"
							density="compact" clearable hide-details></v-select>
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="selectedDevice" :items="deviceOptions" label="Device" variant="outlined"
							density="compact" clearable hide-details></v-select>
					</v-col>

					<v-col cols="12" md="2">
						<v-select v-model="selectedTimeFilter" :items="timeFilterOptions" label="Time Range" variant="outlined"
							density="compact" clearable hide-details></v-select>
					</v-col>
				</v-row>

				<!-- Advanced Filters Toggle -->
				<v-row>
					<v-col cols="12">
						<v-btn variant="text" size="small" @click="showAdvancedFilters = !showAdvancedFilters"
							prepend-icon="mdi-filter-cog">
							{{ showAdvancedFilters ? 'Hide' : 'Show' }} Advanced Filters
						</v-btn>
					</v-col>
				</v-row>

				<!-- Advanced Filters -->
				<v-expand-transition>
					<div v-show="showAdvancedFilters">
						<v-divider class="my-4"></v-divider>
						<v-row align="center">
							<v-col cols="12" md="3">
								<v-select v-model="selectedMetric" :items="metricOptions" label="Metric Type" variant="outlined"
									density="compact" clearable hide-details></v-select>
							</v-col>

							<v-col cols="12" md="3">
								<v-range-slider v-model="valueRange" :min="0" :max="1000" :step="10" label="Value Range"
									thumb-label="always" hide-details></v-range-slider>
							</v-col>

							<v-col cols="12" md="3">
								<v-select v-model="sortBy" :items="sortOptions" label="Sort By" variant="outlined"
									density="compact" hide-details></v-select>
							</v-col>

							<v-col cols="12" md="3">
								<v-switch v-model="sortDesc" label="Sort Descending" hide-details inset density="compact"></v-switch>
							</v-col>
						</v-row>
					</div>
				</v-expand-transition>

				<!-- Action Bar -->
				<v-row class="mt-4">
					<v-col cols="12">
						<div class="d-flex align-center justify-space-between">
							<div class="d-flex align-center ga-2">
								<v-btn size="small" variant="outlined" @click="clearAllFilters" prepend-icon="mdi-filter-off">
									Clear Filters
								</v-btn>

								<v-btn size="small" variant="outlined" @click="exportAlerts" prepend-icon="mdi-download">
									Export
								</v-btn>

								<v-btn size="small" variant="outlined" @click="refreshAlerts" :loading="loading"
									prepend-icon="mdi-refresh">
									Refresh
								</v-btn>
							</div>

							<div class="d-flex align-center ga-2">
								<v-checkbox v-model="selectAllVisible" @click="toggleSelectAll" hide-details density="compact"
									:indeterminate="selectedAlerts.length > 0 && selectedAlerts.length < paginatedAlerts.length">
									<template #label>
										<span class="text-caption">Select All</span>
									</template>
								</v-checkbox>

								<v-btn v-if="hasActiveAlerts" variant="tonal" color="success" @click="acknowledgeAll"
									prepend-icon="mdi-check-all" size="small">
									Acknowledge All Active
								</v-btn>
							</div>
						</div>
					</v-col>
				</v-row>

				<!-- Bulk Actions Bar -->
				<v-expand-transition>
					<v-row v-show="selectedAlerts.length > 0" class="mt-4">
						<v-col cols="12">
							<v-alert type="info" variant="tonal" class="d-flex align-center">
								<div class="flex-grow-1">
									<strong>{{ selectedAlerts.length }}</strong> alert(s) selected
								</div>
								<div class="d-flex ga-2">
									<v-btn size="small" variant="text" @click="bulkAcknowledge" :disabled="!canBulkAcknowledge">
										<v-icon icon="mdi-check" start></v-icon>
										Acknowledge
									</v-btn>
									<v-btn size="small" variant="text" @click="bulkMute" :disabled="!canBulkMute">
										<v-icon icon="mdi-volume-off" start></v-icon>
										Mute
									</v-btn>
									<v-btn size="small" variant="text" color="error" @click="bulkDelete" :disabled="!canBulkDelete">
										<v-icon icon="mdi-delete" start></v-icon>
										Delete
									</v-btn>
									<v-btn size="small" variant="text" @click="selectedAlerts = []">
										<v-icon icon="mdi-close" start></v-icon>
										Clear Selection
									</v-btn>
								</div>
							</v-alert>
						</v-col>
					</v-row>
				</v-expand-transition>
			</v-card-text>
		</v-card>

		<!-- Alerts List -->
		<v-card variant="elevated" elevation="2">
			<v-card-title class="d-flex align-center justify-space-between">
				<span>All Alerts</span>
				<v-chip v-if="filteredAlerts.length > 0" color="primary" size="small"
					:text="filteredAlerts.length.toString()"></v-chip>
			</v-card-title>

			<v-card-text v-if="filteredAlerts.length === 0" class="text-center py-8">
				<v-icon icon="mdi-check-circle" size="64" color="success" class="mb-4"></v-icon>
				<div class="text-h6 text-success">No alerts match your filters</div>
				<div class="text-subtitle-2 text-medium-emphasis">
					Try adjusting your filter criteria
				</div>
			</v-card-text>

			<v-list v-else density="comfortable">
				<v-list-item v-for="alert in paginatedAlerts" :key="alert.id" class="alert-list-item"
					:class="{ 'alert-critical': alert.severity === 'critical', 'alert-selected': selectedAlerts.includes(alert.id) }">

					<template v-slot:prepend>
						<v-checkbox v-model="selectedAlerts" :value="alert.id" hide-details density="compact" class="me-2"></v-checkbox>

						<v-avatar :color="getSeverityColor(alert.severity)" size="40" class="me-3">
							<v-icon :icon="getSeverityIcon(alert.severity)" size="20"></v-icon>
						</v-avatar>
					</template>

					<div class="flex-grow-1" @click="showAlertDetails(alert)" style="cursor: pointer;">
						<div class="d-flex align-center justify-space-between mb-2">
							<v-list-item-title class="text-h6 font-weight-medium">
								{{ alert.deviceName }}
							</v-list-item-title>

							<div class="d-flex align-center ga-2">
								<v-chip :color="getSeverityColor(alert.severity)" size="small"
									:text="alert.severity.toUpperCase()"></v-chip>

								<v-chip :color="getStatusColor(alert.status)" size="small" variant="outlined"
									:text="alert.status.toUpperCase()"></v-chip>

								<v-chip v-if="alert.muted" color="orange" size="small" variant="outlined">
									<v-icon icon="mdi-volume-off" start size="small"></v-icon>
									MUTED
								</v-chip>
							</div>
						</div>

						<v-list-item-subtitle class="text-subtitle-1 mb-2">
							{{ alert.message }}
						</v-list-item-subtitle>

						<div class="d-flex align-center justify-space-between">
							<div class="text-caption text-medium-emphasis">
								<v-icon icon="mdi-clock" size="14" class="me-1"></v-icon>
								{{ formatDateTime(alert.timestamp) }}
								<span class="ms-2">({{ getRelativeTime(alert.timestamp) }})</span>
							</div>

							<div class="d-flex align-center ga-2">
								<div class="text-caption text-medium-emphasis">
									{{ alert.metric }}:
									<span :class="{ 'text-error': alert.value > alert.threshold, 'text-success': alert.value <= alert.threshold }">
										{{ alert.value }}
									</span>
									(threshold: {{ alert.threshold }})
								</div>
							</div>
						</div>
					</div>

					<template v-slot:append>
						<div class="d-flex align-center ga-1" @click.stop>
							<v-btn v-if="alert.status === 'active'" icon="mdi-check" size="small" variant="tonal" color="success"
								@click="acknowledgeAlert(alert.id)">
								<v-icon icon="mdi-check"></v-icon>
								<v-tooltip activator="parent">Acknowledge Alert</v-tooltip>
							</v-btn>

							<v-btn v-if="!alert.muted" icon="mdi-volume-off" size="small" variant="tonal" color="orange"
								@click="muteAlert(alert.id)">
								<v-icon icon="mdi-volume-off"></v-icon>
								<v-tooltip activator="parent">Mute Alert</v-tooltip>
							</v-btn>

							<v-btn v-else icon="mdi-volume-high" size="small" variant="tonal" color="primary"
								@click="unmuteAlert(alert.id)">
								<v-icon icon="mdi-volume-high"></v-icon>
								<v-tooltip activator="parent">Unmute Alert</v-tooltip>
							</v-btn>

							<v-btn icon="mdi-information" size="small" variant="text" @click="showAlertDetails(alert)">
								<v-icon icon="mdi-information"></v-icon>
								<v-tooltip activator="parent">View Details</v-tooltip>
							</v-btn>

							<v-menu>
								<template v-slot:activator="{ props }">
									<v-btn icon="mdi-dots-vertical" size="small" variant="text" v-bind="props"></v-btn>
								</template>
								<v-list density="compact">
									<v-list-item @click="duplicateAlert(alert)">
										<template v-slot:prepend>
											<v-icon icon="mdi-content-copy"></v-icon>
										</template>
										<v-list-item-title>Duplicate</v-list-item-title>
									</v-list-item>
									<v-list-item @click="createRuleFromAlert(alert)">
										<template v-slot:prepend>
											<v-icon icon="mdi-plus-circle"></v-icon>
										</template>
										<v-list-item-title>Create Rule</v-list-item-title>
									</v-list-item>
									<v-divider></v-divider>
									<v-list-item @click="deleteAlert(alert.id)" class="text-error">
										<template v-slot:prepend>
											<v-icon icon="mdi-delete" color="error"></v-icon>
										</template>
										<v-list-item-title>Delete</v-list-item-title>
									</v-list-item>
								</v-list>
							</v-menu>
						</div>
					</template>
				</v-list-item>
			</v-list>

			<!-- Pagination -->
			<v-card-actions v-if="filteredAlerts.length > itemsPerPage">
				<v-spacer></v-spacer>
				<v-pagination v-model="currentPage" :length="totalPages" :total-visible="7"></v-pagination>
				<v-spacer></v-spacer>
			</v-card-actions>
		</v-card>

		<!-- Alert Details Dialog -->
		<v-dialog v-model="detailsDialog" max-width="600px">
			<v-card v-if="selectedAlert">
				<v-card-title class="d-flex align-center">
					<v-icon :icon="getSeverityIcon(selectedAlert.severity)" :color="getSeverityColor(selectedAlert.severity)"
						class="me-2"></v-icon>
					Alert Details
				</v-card-title>

				<v-card-text>
					<v-row dense>
						<v-col cols="12" sm="6">
							<div class="text-subtitle-2 text-medium-emphasis">Device</div>
							<div class="text-h6">{{ selectedAlert.deviceName }}</div>
						</v-col>

						<v-col cols="12" sm="6">
							<div class="text-subtitle-2 text-medium-emphasis">Severity</div>
							<v-chip :color="getSeverityColor(selectedAlert.severity)" size="small"
								:text="selectedAlert.severity.toUpperCase()"></v-chip>
						</v-col>

						<v-col cols="12">
							<div class="text-subtitle-2 text-medium-emphasis">Message</div>
							<div class="text-body-1">{{ selectedAlert.message }}</div>
						</v-col>

						<v-col cols="12" sm="6">
							<div class="text-subtitle-2 text-medium-emphasis">Metric</div>
							<div class="text-body-1">{{ selectedAlert.metric }}</div>
						</v-col>

						<v-col cols="12" sm="6">
							<div class="text-subtitle-2 text-medium-emphasis">Value / Threshold</div>
							<div class="text-body-1">{{ selectedAlert.value }} / {{ selectedAlert.threshold }}</div>
						</v-col>

						<v-col cols="12" sm="6">
							<div class="text-subtitle-2 text-medium-emphasis">Triggered</div>
							<div class="text-body-1">{{ formatDateTime(selectedAlert.timestamp) }}</div>
						</v-col>

						<v-col cols="12" sm="6">
							<div class="text-subtitle-2 text-medium-emphasis">Status</div>
							<v-chip :color="getStatusColor(selectedAlert.status)" size="small" variant="outlined"
								:text="selectedAlert.status.toUpperCase()"></v-chip>
						</v-col>
					</v-row>
				</v-card-text>

				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn text="Close" @click="detailsDialog = false"></v-btn>
					<v-btn v-if="selectedAlert.status === 'active'" color="success" text="Acknowledge"
						@click="acknowledgeAlert(selectedAlert.id); detailsDialog = false"></v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script lang="ts" setup>
	import { computed, ref } from 'vue'
	import type { Alert } from '~/stores/app'
	import { useAppStore } from '~/stores/app'
	import {
		formatDateTime,
		getRelativeTime,
		getSeverityColor,
		getSeverityIcon
	} from '~/utils'

	const appStore = useAppStore()

	// Reactive data
	const loading = ref(false)
	const selectedSeverity = ref<string[]>([])
	const selectedStatus = ref<string>('')
	const selectedDevice = ref<string>('')
	const currentPage = ref(1)
	const itemsPerPage = 10
	const detailsDialog = ref(false)
	const selectedAlert = ref<Alert | null>(null)

	// Options for filters
	const severityOptions = [
		{ title: 'Critical', value: 'critical' },
		{ title: 'Warning', value: 'warning' },
		{ title: 'Error', value: 'error' },
		{ title: 'Info', value: 'info' }
	]

	const statusOptions = [
		{ title: 'Active', value: 'active' },
		{ title: 'Acknowledged', value: 'acknowledged' },
		{ title: 'Resolved', value: 'resolved' }
	]

	const deviceOptions = computed(() => {
		return appStore.devices.map(device => ({
			title: device.name,
			value: device.id
		}))
	})

	// Computed properties
	const criticalAlerts = computed(() =>
		appStore.alerts.filter(alert => alert.severity === 'critical' && alert.status === 'active')
	)

	const warningAlerts = computed(() =>
		appStore.alerts.filter(alert => alert.severity === 'warning' && alert.status === 'active')
	)

	const infoAlerts = computed(() =>
		appStore.alerts.filter(alert => alert.severity === 'info' && alert.status === 'active')
	)

	const acknowledgedAlerts = computed(() =>
		appStore.alerts.filter(alert => alert.status === 'acknowledged')
	)

	const hasActiveAlerts = computed(() =>
		appStore.alerts.some(alert => alert.status === 'active')
	)

	const filteredAlerts = computed(() => {
		let alerts = [...appStore.alerts]

		// Filter by severity
		if (selectedSeverity.value.length > 0) {
			alerts = alerts.filter(alert => selectedSeverity.value.includes(alert.severity))
		}

		// Filter by status
		if (selectedStatus.value) {
			alerts = alerts.filter(alert => alert.status === selectedStatus.value)
		}

		// Filter by device
		if (selectedDevice.value) {
			alerts = alerts.filter(alert => alert.deviceId === selectedDevice.value)
		}

		// Sort by timestamp (newest first)
		return alerts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
	})

	const totalPages = computed(() => Math.ceil(filteredAlerts.value.length / itemsPerPage))

	const paginatedAlerts = computed(() => {
		const start = (currentPage.value - 1) * itemsPerPage
		const end = start + itemsPerPage
		return filteredAlerts.value.slice(start, end)
	})

	// Methods
	const refreshAlerts = async () => {
		loading.value = true
		try {
			await appStore.loadInitialData()
		} finally {
			loading.value = false
		}
	}

	const acknowledgeAlert = async (alertId: string) => {
		await appStore.acknowledgeAlert(alertId)
	}

	const acknowledgeAll = async () => {
		const activeAlerts = appStore.alerts.filter(alert => alert.status === 'active')
		for (const alert of activeAlerts) {
			await acknowledgeAlert(alert.id)
		}
	}

	const showAlertDetails = (alert: Alert) => {
		selectedAlert.value = alert
		detailsDialog.value = true
	}

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'active': return 'error'
			case 'acknowledged': return 'warning'
			case 'resolved': return 'success'
			default: return 'grey'
		}
	}
</script>

<style scoped>
	.alerts-page {
		padding: 24px;
		max-width: 1600px;
		margin: 0 auto;
	}

	.page-header {
		background: linear-gradient(135deg, rgba(var(--v-theme-primary), 0.1) 0%, rgba(var(--v-theme-secondary), 0.05) 100%);
		border-radius: 16px;
		padding: 24px;
		backdrop-filter: blur(10px);
	}

	.alert-list-item {
		border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
		transition: all 0.2s ease;
		padding: 16px;
	}

	.alert-list-item:hover {
		background: rgba(var(--v-theme-surface), 0.5);
	}

	.alert-list-item:last-child {
		border-bottom: none;
	}

	.alert-critical {
		border-left: 4px solid rgb(var(--v-theme-error));
		background: rgba(var(--v-theme-error), 0.05);
	}

	:deep(.v-card) {
		backdrop-filter: blur(10px);
		border: 1px solid rgba(var(--v-border-color), 0.1);
	}
</style>
