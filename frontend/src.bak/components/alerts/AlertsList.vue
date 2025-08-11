<template>
	<div class="alerts-list">
		<!-- Header with filters -->
		<div v-if="showHeader" class="d-flex align-center justify-space-between mb-4">
			<h3 class="text-h6 font-weight-bold">Recent Alerts</h3>

			<div class="d-flex align-center ga-2">
				<v-select v-model="severityFilter" :items="severityOptions" label="Severity" variant="outlined"
					density="compact" hide-details clearable style="min-width: 120px" />

				<v-btn icon variant="text" size="small" @click="refreshAlerts" :loading="alertStore.loading">
					<v-icon>mdi-refresh</v-icon>
				</v-btn>
			</div>
		</div>

		<!-- Alerts List -->
		<div class="alerts-container">
			<v-list class="pa-0" density="comfortable">
				<template v-for="(alert, index) in displayedAlerts" :key="alert.id">
					<v-list-item class="alert-item pa-3" :class="{
						'alert-critical': alert.severity === 'critical',
						'alert-warning': alert.severity === 'warning',
						'alert-error': alert.severity === 'error',
						'alert-info': alert.severity === 'info',
						'alert-unread': alert.isActive
					}" @click="selectAlert(alert)">
						<template #prepend>
							<v-avatar :color="getSeverityColor(alert.severity)" size="32" class="me-3">
								<v-icon :icon="getSeverityIcon(alert.severity)" size="18" color="white" />
							</v-avatar>
						</template>

						<v-list-item-title class="font-weight-bold">
							{{ alert.message }}
						</v-list-item-title>

						<v-list-item-subtitle class="d-flex align-center justify-space-between mt-1">
							<span>{{ alert.deviceName || alert.deviceId }}</span>
							<span class="text-caption">{{ formatTime(alert.timestamp) }}</span>
						</v-list-item-subtitle>

						<template #append>
							<div class="d-flex flex-column align-end ga-1">
								<v-chip :color="getStatusColor(alert.status)" size="x-small" variant="flat">
									{{ alert.status.toUpperCase() }}
								</v-chip>

								<v-chip :color="getSeverityColor(alert.severity)" size="x-small" variant="outlined">
									{{ alert.severity.toUpperCase() }}
								</v-chip>
							</div>
						</template>
					</v-list-item>

					<v-divider v-if="index < displayedAlerts.length - 1" />
				</template>
			</v-list>

			<!-- Empty State -->
			<div v-if="displayedAlerts.length === 0 && !alertStore.loading" class="empty-state text-center pa-6">
				<v-icon size="48" color="grey-lighten-1" class="mb-2">
					mdi-shield-check
				</v-icon>
				<h4 class="text-h6 mb-1">No Alerts</h4>
				<p class="text-body-2 text-medium-emphasis">
					{{ emptyMessage }}
				</p>
			</div>

			<!-- Loading State -->
			<div v-if="alertStore.loading" class="d-flex align-center justify-center pa-6">
				<v-progress-circular indeterminate color="primary" />
				<span class="ml-3">Loading alerts...</span>
			</div>
		</div>

		<!-- Show More Button -->
		<div v-if="showMore && hasMoreAlerts" class="text-center mt-4">
			<v-btn variant="outlined" color="primary" @click="loadMore" :loading="loadingMore">
				Load More Alerts
			</v-btn>
		</div>

		<!-- View All Link -->
		<div v-if="showViewAll" class="text-center mt-4">
			<v-btn variant="text" color="primary" to="/alerts" append-icon="mdi-arrow-right">
				View All Alerts
			</v-btn>
		</div>
	</div>
</template>

<script lang="ts" setup>
	import { ref, computed, onMounted } from 'vue'
	import { useAlertStore } from '@/stores/alerts'
	import { formatDistanceToNow } from 'date-fns'

	// Props
	interface Props {
		limit?: number
		showHeader?: boolean
		showMore?: boolean
		showViewAll?: boolean
		severityFilter?: string[]
		statusFilter?: string[]
	}

	const props = withDefaults(defineProps<Props>(), {
		limit: 10,
		showHeader: true,
		showMore: false,
		showViewAll: true,
		severityFilter: () => [],
		statusFilter: () => []
	})

	const emit = defineEmits<{
		select: [alert: any]
	}>()

	// Store
	const alertStore = useAlertStore()

	// Local state
	const severityFilter = ref<string | null>(null)
	const displayLimit = ref(props.limit)
	const loadingMore = ref(false)

	// Filter options
	const severityOptions = [
		{ title: 'Critical', value: 'critical' },
		{ title: 'Error', value: 'error' },
		{ title: 'Warning', value: 'warning' },
		{ title: 'Info', value: 'info' }
	]

	// Computed properties
	const filteredAlerts = computed(() => {
		let alerts = alertStore.recentAlerts

		// Apply severity filter
		if (severityFilter.value) {
			alerts = alerts.filter(alert => alert.severity === severityFilter.value)
		}

		// Apply prop filters
		if (props.severityFilter.length > 0) {
			alerts = alerts.filter(alert => props.severityFilter.includes(alert.severity))
		}

		if (props.statusFilter.length > 0) {
			alerts = alerts.filter(alert => props.statusFilter.includes(alert.status))
		}

		return alerts
	})

	const displayedAlerts = computed(() => {
		return filteredAlerts.value.slice(0, displayLimit.value)
	})

	const hasMoreAlerts = computed(() => {
		return filteredAlerts.value.length > displayLimit.value
	})

	const emptyMessage = computed(() => {
		if (severityFilter.value) {
			return `No ${severityFilter.value} alerts found.`
		}
		return 'All clear! No alerts at this time.'
	})

	// Methods
	const getSeverityColor = (severity: string) => {
		const colors = {
			critical: 'error',
			error: 'error',
			warning: 'warning',
			info: 'info'
		}
		return colors[severity as keyof typeof colors] || 'grey'
	}

	const getSeverityIcon = (severity: string) => {
		const icons = {
			critical: 'mdi-alert-circle',
			error: 'mdi-close-circle',
			warning: 'mdi-alert',
			info: 'mdi-information'
		}
		return icons[severity as keyof typeof icons] || 'mdi-information'
	}

	const getStatusColor = (status: string) => {
		const colors = {
			active: 'error',
			acknowledged: 'warning',
			resolved: 'success'
		}
		return colors[status as keyof typeof colors] || 'grey'
	}

	const formatTime = (timestamp: string) => {
		try {
			return formatDistanceToNow(new Date(timestamp), { addSuffix: true })
		} catch (error) {
			return 'Unknown time'
		}
	}

	const selectAlert = (alert: any) => {
		emit('select', alert)
	}

	const refreshAlerts = async () => {
		await alertStore.fetchAlerts()
	}

	const loadMore = async () => {
		loadingMore.value = true

		try {
			// Simulate loading delay
			await new Promise(resolve => setTimeout(resolve, 500))
			displayLimit.value += props.limit
		} finally {
			loadingMore.value = false
		}
	}

	// Lifecycle
	onMounted(() => {
		// Load alerts if not already loaded
		if (alertStore.alerts.length === 0) {
			alertStore.fetchAlerts()
		}
	})
</script>

<style scoped>
	.alerts-list {
		height: 100%;
		display: flex;
		flex-direction: column;
	}

	.alerts-container {
		flex-grow: 1;
		overflow-y: auto;
		max-height: 400px;
	}

	.alert-item {
		border-radius: 8px;
		margin-bottom: 4px;
		transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		cursor: pointer;
	}

	.alert-item:hover {
		background: rgba(var(--v-theme-surface-variant), 0.5);
		transform: translateX(4px);
	}

	.alert-critical {
		border-left: 4px solid rgb(var(--v-theme-error));
		background: rgba(var(--v-theme-error), 0.05);
	}

	.alert-warning {
		border-left: 4px solid rgb(var(--v-theme-warning));
		background: rgba(var(--v-theme-warning), 0.05);
	}

	.alert-error {
		border-left: 4px solid rgb(var(--v-theme-error));
		background: rgba(var(--v-theme-error), 0.05);
	}

	.alert-info {
		border-left: 4px solid rgb(var(--v-theme-info));
		background: rgba(var(--v-theme-info), 0.05);
	}

	.alert-unread {
		font-weight: 600;
	}

	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 200px;
	}

	/* Scrollbar styling */
	.alerts-container::-webkit-scrollbar {
		width: 6px;
	}

	.alerts-container::-webkit-scrollbar-track {
		background: transparent;
	}

	.alerts-container::-webkit-scrollbar-thumb {
		background-color: rgba(var(--v-theme-on-surface), 0.2);
		border-radius: 3px;
	}

	.alerts-container::-webkit-scrollbar-thumb:hover {
		background-color: rgba(var(--v-theme-on-surface), 0.3);
	}

	/* Animation for new alerts */
	@keyframes slideInLeft {
		from {
			opacity: 0;
			transform: translateX(-20px);
		}

		to {
			opacity: 1;
			transform: translateX(0);
		}
	}

	.alert-item {
		animation: slideInLeft 0.4s ease-out;
	}

	/* Dark theme adjustments */
	.v-theme--dark .alert-critical,
	.v-theme--dark .alert-error {
		background: rgba(var(--v-theme-error), 0.1);
	}

	.v-theme--dark .alert-warning {
		background: rgba(var(--v-theme-warning), 0.1);
	}

	.v-theme--dark .alert-info {
		background: rgba(var(--v-theme-info), 0.1);
	}
</style>
