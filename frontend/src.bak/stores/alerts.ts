import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

interface Alert {
	id: string
	deviceId: string
	deviceName?: string
	timestamp: string
	severity: 'critical' | 'warning' | 'error' | 'info'
	status: 'active' | 'acknowledged' | 'resolved'
	message: string
	metric: string
	value: number
	threshold: number
	acknowledgedAt?: string
	acknowledgment?: {
		reason: string
		userId: string
		timestamp: string
	}
	age: number
	isActive: boolean
	isAcknowledged: boolean
	isResolved: boolean
}

export const useAlertStore = defineStore('alerts', () => {
	// State
	const alerts = ref<Alert[]>([])
	const loading = ref(false)
	const error = ref<string | null>(null)
	const lastUpdated = ref<Date | null>(null)

	// Filters
	const selectedSeverity = ref<string | null>(null)
	const selectedStatus = ref<string | null>(null)
	const selectedDeviceId = ref<string | null>(null)
	const searchQuery = ref('')

	// Computed
	const activeAlerts = computed(() => alerts.value.filter(alert => alert.isActive))
	const acknowledgedAlerts = computed(() => alerts.value.filter(alert => alert.isAcknowledged))
	const resolvedAlerts = computed(() => alerts.value.filter(alert => alert.isResolved))

	const criticalAlerts = computed(() => alerts.value.filter(alert => alert.severity === 'critical'))
	const warningAlerts = computed(() => alerts.value.filter(alert => alert.severity === 'warning'))
	const errorAlerts = computed(() => alerts.value.filter(alert => alert.severity === 'error'))
	const infoAlerts = computed(() => alerts.value.filter(alert => alert.severity === 'info'))

	const alertStats = computed(() => ({
		total: alerts.value.length,
		active: activeAlerts.value.length,
		acknowledged: acknowledgedAlerts.value.length,
		resolved: resolvedAlerts.value.length,
		critical: criticalAlerts.value.length,
		warning: warningAlerts.value.length,
		error: errorAlerts.value.length,
		info: infoAlerts.value.length
	}))

	const filteredAlerts = computed(() => {
		let filtered = alerts.value

		// Apply severity filter
		if (selectedSeverity.value) {
			filtered = filtered.filter(alert => alert.severity === selectedSeverity.value)
		}

		// Apply status filter
		if (selectedStatus.value) {
			const isActive = selectedStatus.value === 'active'
			const isAcknowledged = selectedStatus.value === 'acknowledged'
			const isResolved = selectedStatus.value === 'resolved'

			filtered = filtered.filter(alert => {
				if (isActive) return alert.isActive
				if (isAcknowledged) return alert.isAcknowledged
				if (isResolved) return alert.isResolved
				return true
			})
		}

		// Apply device filter
		if (selectedDeviceId.value) {
			filtered = filtered.filter(alert => alert.deviceId === selectedDeviceId.value)
		}

		// Apply search query
		if (searchQuery.value.trim()) {
			const query = searchQuery.value.toLowerCase()
			filtered = filtered.filter(alert =>
				alert.message.toLowerCase().includes(query) ||
				alert.deviceName?.toLowerCase().includes(query) ||
				alert.metric.toLowerCase().includes(query) ||
				alert.id.toLowerCase().includes(query)
			)
		}

		return filtered
	})

	const recentAlerts = computed(() => {
		// Get alerts from last 24 hours, sorted by timestamp
		const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
		return alerts.value
			.filter(alert => new Date(alert.timestamp) >= twentyFourHoursAgo)
			.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
	})

	const alertsByDevice = computed(() => {
		const deviceMap = new Map<string, Alert[]>()
		alerts.value.forEach(alert => {
			const deviceId = alert.deviceId
			if (!deviceMap.has(deviceId)) {
				deviceMap.set(deviceId, [])
			}
			deviceMap.get(deviceId)!.push(alert)
		})
		return Object.fromEntries(deviceMap)
	})

	// Actions
	const fetchAlerts = async () => {
		loading.value = true
		error.value = null

		try {
			const response = await fetch('http://localhost:5000/api/alerts?limit=1000')
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`)
			}

			const data = await response.json()
			alerts.value = data
			lastUpdated.value = new Date()
		} catch (err) {
			error.value = err instanceof Error ? err.message : 'Failed to fetch alerts'
			console.error('Error fetching alerts:', err)
		} finally {
			loading.value = false
		}
	}

	const acknowledgeAlert = async (alertId: string, reason?: string, userId = 'admin') => {
		try {
			const response = await fetch(`http://localhost:5000/api/alerts/${alertId}/acknowledge`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ reason, userId })
			})

			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`)
			}

			const data = await response.json()

			// Update local alert
			const alertIndex = alerts.value.findIndex(a => a.id === alertId)
			if (alertIndex !== -1) {
				alerts.value[alertIndex] = { ...data.alert }
			}

			return data.alert
		} catch (err) {
			console.error(`Error acknowledging alert ${alertId}:`, err)
			throw err
		}
	}

	const addAlert = (newAlert: Alert) => {
		// Add to beginning of array (most recent first)
		alerts.value.unshift(newAlert)

		// Keep only last 1000 alerts to prevent memory issues
		if (alerts.value.length > 1000) {
			alerts.value = alerts.value.slice(0, 1000)
		}
	}

	const updateAlert = (updatedAlert: Alert) => {
		const index = alerts.value.findIndex(a => a.id === updatedAlert.id)
		if (index !== -1) {
			alerts.value[index] = updatedAlert
		}
	}

	const removeAlert = (alertId: string) => {
		const index = alerts.value.findIndex(a => a.id === alertId)
		if (index !== -1) {
			alerts.value.splice(index, 1)
		}
	}

	const clearFilters = () => {
		selectedSeverity.value = null
		selectedStatus.value = null
		selectedDeviceId.value = null
		searchQuery.value = ''
	}

	const setSeverityFilter = (severity: string | null) => {
		selectedSeverity.value = severity
	}

	const setStatusFilter = (status: string | null) => {
		selectedStatus.value = status
	}

	const setDeviceFilter = (deviceId: string | null) => {
		selectedDeviceId.value = deviceId
	}

	const setSearchQuery = (query: string) => {
		searchQuery.value = query
	}

	const getAlertsForDevice = (deviceId: string): Alert[] => {
		return alerts.value.filter(alert => alert.deviceId === deviceId)
	}

	const getActiveAlertsForDevice = (deviceId: string): Alert[] => {
		return alerts.value.filter(alert =>
			alert.deviceId === deviceId && alert.isActive
		)
	}

	const markAsResolved = (alertId: string) => {
		const alert = alerts.value.find(a => a.id === alertId)
		if (alert) {
			alert.status = 'resolved'
			alert.isResolved = true
			alert.isActive = false
			alert.isAcknowledged = false
		}
	}

	const bulkAcknowledge = async (alertIds: string[], reason?: string, userId = 'admin') => {
		const results = await Promise.allSettled(
			alertIds.map(id => acknowledgeAlert(id, reason, userId))
		)

		const successful = results.filter(r => r.status === 'fulfilled').length
		const failed = results.filter(r => r.status === 'rejected').length

		return { successful, failed, total: alertIds.length }
	}

	const getAlertSummary = (timeRange: 'hour' | 'day' | 'week' | 'month' = 'day') => {
		const now = new Date()
		let startTime: Date

		switch (timeRange) {
			case 'hour':
				startTime = new Date(now.getTime() - 60 * 60 * 1000)
				break
			case 'day':
				startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000)
				break
			case 'week':
				startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
				break
			case 'month':
				startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				break
		}

		const timeRangeAlerts = alerts.value.filter(alert =>
			new Date(alert.timestamp) >= startTime
		)

		return {
			total: timeRangeAlerts.length,
			critical: timeRangeAlerts.filter(a => a.severity === 'critical').length,
			warning: timeRangeAlerts.filter(a => a.severity === 'warning').length,
			error: timeRangeAlerts.filter(a => a.severity === 'error').length,
			info: timeRangeAlerts.filter(a => a.severity === 'info').length,
			active: timeRangeAlerts.filter(a => a.isActive).length,
			acknowledged: timeRangeAlerts.filter(a => a.isAcknowledged).length,
			resolved: timeRangeAlerts.filter(a => a.isResolved).length
		}
	}

	return {
		// State
		alerts,
		loading,
		error,
		lastUpdated,
		selectedSeverity,
		selectedStatus,
		selectedDeviceId,
		searchQuery,

		// Computed
		activeAlerts,
		acknowledgedAlerts,
		resolvedAlerts,
		criticalAlerts,
		warningAlerts,
		errorAlerts,
		infoAlerts,
		alertStats,
		filteredAlerts,
		recentAlerts,
		alertsByDevice,

		// Actions
		fetchAlerts,
		acknowledgeAlert,
		addAlert,
		updateAlert,
		removeAlert,
		clearFilters,
		setSeverityFilter,
		setStatusFilter,
		setDeviceFilter,
		setSearchQuery,
		getAlertsForDevice,
		getActiveAlertsForDevice,
		markAsResolved,
		bulkAcknowledge,
		getAlertSummary
	}
})
