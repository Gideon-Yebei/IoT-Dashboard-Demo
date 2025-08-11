import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { io, Socket } from 'socket.io-client'

interface SystemStats {
	totalDevices: number
	onlineDevices: number
	totalDataPoints: number
	dataPointsLast24h: number
	totalAlerts: number
	alertsLast24h: number
	activeAlerts: number
	oldestDataPoint: string | null
	newestDataPoint: string | null
}

interface HealthData {
	status: string
	timestamp: string
	server: {
		uptime: number
		nodeVersion: string
		environment: string
		memoryUsage: {
			rss: string
			heapTotal: string
			heapUsed: string
		}
	}
	websocket: {
		connectedClients: number
		totalConnections: number
	}
	data: SystemStats
	performance: {
		averageResponseTime: number
		requestsPerMinute: number
		errorRate: number
	}
}

export const useSystemStore = defineStore('system', () => {
	// State
	const connectionStatus = ref<'connected' | 'disconnected' | 'connecting'>('disconnected')
	const socket = ref<Socket | null>(null)
	const realTimeEnabled = ref(true)
	const globalLoading = ref(false)
	const loadingMessage = ref('')

	// System data
	const healthData = ref<HealthData | null>(null)
	const systemStats = ref<SystemStats>({
		totalDevices: 0,
		onlineDevices: 0,
		totalDataPoints: 0,
		dataPointsLast24h: 0,
		totalAlerts: 0,
		alertsLast24h: 0,
		activeAlerts: 0,
		oldestDataPoint: null,
		newestDataPoint: null
	})

	// Computed
	const totalDevices = computed(() => systemStats.value.totalDevices)
	const onlineDevices = computed(() => systemStats.value.onlineDevices)
	const activeAlerts = computed(() => systemStats.value.activeAlerts)
	const systemHealth = computed(() => healthData.value?.status || 'unknown')
	const uptime = computed(() => healthData.value?.server.uptime || 0)

	// Actions
	const initializeConnection = async () => {
		if (socket.value?.connected) return

		connectionStatus.value = 'connecting'

		try {
			// Connect to WebSocket
			socket.value = io('http://localhost:5000', {
				transports: ['websocket', 'polling'],
				timeout: 20000,
				retries: 3
			})

			socket.value.on('connect', () => {
				connectionStatus.value = 'connected'
				console.log('Connected to IoT server')
			})

			socket.value.on('disconnect', () => {
				connectionStatus.value = 'disconnected'
				console.log('Disconnected from IoT server')
			})

			socket.value.on('connection_error', (error) => {
				connectionStatus.value = 'disconnected'
				console.error('Connection error:', error)
			})

			// Listen for real-time data
			socket.value.on('sensor_data', (data) => {
				if (realTimeEnabled.value) {
					// Handle incoming sensor data
					handleSensorData(data)
				}
			})

			socket.value.on('new_alert', (data) => {
				// Handle new alerts
				handleNewAlert(data)
			})

			// Fetch initial data
			await fetchSystemStats()
			await fetchHealthData()

		} catch (error) {
			connectionStatus.value = 'disconnected'
			console.error('Failed to initialize connection:', error)
		}
	}

	const fetchSystemStats = async () => {
		try {
			const response = await fetch('http://localhost:5000/api/analytics')
			if (response.ok) {
				const data = await response.json()
				systemStats.value = data.system
			}
		} catch (error) {
			console.error('Failed to fetch system stats:', error)
		}
	}

	const fetchHealthData = async () => {
		try {
			const response = await fetch('http://localhost:5000/api/health')
			if (response.ok) {
				const data = await response.json()
				healthData.value = data
				systemStats.value = data.data
			}
		} catch (error) {
			console.error('Failed to fetch health data:', error)
		}
	}

	const toggleRealTimeData = () => {
		realTimeEnabled.value = !realTimeEnabled.value

		if (socket.value) {
			if (realTimeEnabled.value) {
				// Resume real-time updates
				console.log('Real-time data resumed')
			} else {
				// Pause real-time updates
				console.log('Real-time data paused')
			}
		}
	}

	const setGlobalLoading = (loading: boolean, message = '') => {
		globalLoading.value = loading
		loadingMessage.value = message
	}

	const showNotification = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
		// Will be handled by notification store
		console.log(`[${type.toUpperCase()}] ${message}`)
	}

	const handleSensorData = (data: any) => {
		// Process incoming sensor data
		// Update relevant stores and trigger UI updates
		console.log('Received sensor data:', data)
	}

	const handleNewAlert = (data: any) => {
		// Process new alerts
		console.log('Received new alert:', data)
		showNotification(`New ${data.alert.severity} alert: ${data.alert.message}`, 'warning')
	}

	const disconnect = () => {
		if (socket.value) {
			socket.value.disconnect()
			socket.value = null
			connectionStatus.value = 'disconnected'
		}
	}

	return {
		// State
		connectionStatus,
		realTimeEnabled,
		globalLoading,
		loadingMessage,
		healthData,
		systemStats,

		// Computed
		totalDevices,
		onlineDevices,
		activeAlerts,
		systemHealth,
		uptime,

		// Actions
		initializeConnection,
		fetchSystemStats,
		fetchHealthData,
		toggleRealTimeData,
		setGlobalLoading,
		showNotification,
		disconnect
	}
})
