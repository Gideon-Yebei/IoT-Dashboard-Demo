import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

interface Notification {
	id: string
	title: string
	message: string
	type: 'success' | 'error' | 'warning' | 'info'
	timestamp: Date
	read: boolean
	persistent?: boolean
	action?: {
		label: string
		handler: () => void
	}
	duration?: number
}

export const useNotificationStore = defineStore('notifications', () => {
	// State
	const notifications = ref<Notification[]>([])
	const panelOpen = ref(false)
	const maxNotifications = ref(100)
	const defaultDuration = ref(5000)

	// Computed
	const unreadCount = computed(() =>
		notifications.value.filter(n => !n.read).length
	)

	const recentNotifications = computed(() =>
		notifications.value
			.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
			.slice(0, 20)
	)

	const notificationsByType = computed(() => ({
		success: notifications.value.filter(n => n.type === 'success').length,
		error: notifications.value.filter(n => n.type === 'error').length,
		warning: notifications.value.filter(n => n.type === 'warning').length,
		info: notifications.value.filter(n => n.type === 'info').length
	}))

	// Actions
	const addNotification = (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
		const newNotification: Notification = {
			id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
			timestamp: new Date(),
			read: false,
			duration: defaultDuration.value,
			...notification
		}

		notifications.value.unshift(newNotification)

		// Remove oldest notifications if exceeding max
		if (notifications.value.length > maxNotifications.value) {
			notifications.value = notifications.value.slice(0, maxNotifications.value)
		}

		// Auto-remove non-persistent notifications after duration
		if (!newNotification.persistent && newNotification.duration) {
			setTimeout(() => {
				removeNotification(newNotification.id)
			}, newNotification.duration)
		}

		return newNotification.id
	}

	const removeNotification = (id: string) => {
		const index = notifications.value.findIndex(n => n.id === id)
		if (index !== -1) {
			notifications.value.splice(index, 1)
		}
	}

	const markAsRead = (id: string) => {
		const notification = notifications.value.find(n => n.id === id)
		if (notification) {
			notification.read = true
		}
	}

	const markAllAsRead = () => {
		notifications.value.forEach(n => n.read = true)
	}

	const clearAll = () => {
		notifications.value = []
	}

	const clearByType = (type: Notification['type']) => {
		notifications.value = notifications.value.filter(n => n.type !== type)
	}

	const togglePanel = () => {
		panelOpen.value = !panelOpen.value
	}

	const openPanel = () => {
		panelOpen.value = true
	}

	const closePanel = () => {
		panelOpen.value = false
	}

	// Convenience methods for different notification types
	const showSuccess = (title: string, message: string, options?: Partial<Notification>) => {
		return addNotification({
			title,
			message,
			type: 'success',
			...options
		})
	}

	const showError = (title: string, message: string, options?: Partial<Notification>) => {
		return addNotification({
			title,
			message,
			type: 'error',
			persistent: true, // Errors should be persistent by default
			...options
		})
	}

	const showWarning = (title: string, message: string, options?: Partial<Notification>) => {
		return addNotification({
			title,
			message,
			type: 'warning',
			duration: 8000, // Warnings should stay longer
			...options
		})
	}

	const showInfo = (title: string, message: string, options?: Partial<Notification>) => {
		return addNotification({
			title,
			message,
			type: 'info',
			...options
		})
	}

	// System notification handlers
	const handleSystemAlert = (alert: any) => {
		const severity = alert.severity || 'info'
		const title = `${severity.toUpperCase()} Alert`
		const message = `${alert.deviceName}: ${alert.message}`

		const notificationMap = {
			critical: showError,
			error: showError,
			warning: showWarning,
			info: showInfo
		}

		const notificationHandler = notificationMap[severity as keyof typeof notificationMap] || showInfo

		return notificationHandler(title, message, {
			action: {
				label: 'View Details',
				handler: () => {
					// Navigate to alerts page or show alert details
					console.log('Navigate to alert details:', alert.id)
				}
			}
		})
	}

	const handleDeviceStatus = (device: any, status: 'online' | 'offline') => {
		const title = status === 'online' ? 'Device Online' : 'Device Offline'
		const message = `${device.name} is now ${status}`

		if (status === 'offline') {
			showWarning(title, message, {
				action: {
					label: 'Check Device',
					handler: () => {
						console.log('Navigate to device details:', device.id)
					}
				}
			})
		} else {
			showSuccess(title, message)
		}
	}

	const handleDataQualityChange = (device: any, quality: string) => {
		if (quality === 'poor' || quality === 'critical') {
			showWarning(
				'Data Quality Alert',
				`${device.name} data quality is ${quality}`,
				{
					action: {
						label: 'View Device',
						handler: () => {
							console.log('Navigate to device details:', device.id)
						}
					}
				}
			)
		}
	}

	const handleSystemStatus = (status: string, message: string) => {
		if (status === 'error') {
			showError('System Error', message)
		} else if (status === 'warning') {
			showWarning('System Warning', message)
		} else {
			showInfo('System Status', message)
		}
	}

	return {
		// State
		notifications,
		panelOpen,
		maxNotifications,
		defaultDuration,

		// Computed
		unreadCount,
		recentNotifications,
		notificationsByType,

		// Actions
		addNotification,
		removeNotification,
		markAsRead,
		markAllAsRead,
		clearAll,
		clearByType,
		togglePanel,
		openPanel,
		closePanel,

		// Convenience methods
		showSuccess,
		showError,
		showWarning,
		showInfo,

		// System handlers
		handleSystemAlert,
		handleDeviceStatus,
		handleDataQualityChange,
		handleSystemStatus
	}
})
