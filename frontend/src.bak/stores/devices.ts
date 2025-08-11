import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

interface Device {
	id: string
	name: string
	location: {
		name: string
		coordinates: { lat: number; lng: number }
		altitude: number
		indoor: boolean
	}
	status: 'online' | 'offline'
	batteryLevel: number
	type: string
	manufacturer: string
	model: string
	firmware: string
	lastSeen: string
	isOnline: boolean
	lastSeenAgo: number | null
	batteryStatus: 'normal' | 'low' | 'critical'
	metadata?: {
		sensorVersion: string
		calibrationDate: string
		dataQuality: 'excellent' | 'good' | 'fair' | 'poor' | 'critical'
		operationalHours: number
		nextMaintenanceDate: string
		sensorAge: number
		signalStrength: number
	}
}

interface SensorData {
	deviceId: string
	deviceName: string
	timestamp: string
	measurements: {
		pm25?: number
		pm10?: number
		co2?: number
		co?: number
		no2?: number
		o3?: number
		so2?: number
		temperature?: number
		humidity?: number
		pressure?: number
		voc?: number
		noise?: number
		waterLevel?: number
		aqi?: number
		heatIndex?: number
		dewPoint?: number
	}
	metadata: {
		dataQuality: string
		signalStrength: number
	}
}

export const useDeviceStore = defineStore('devices', () => {
	// State
	const devices = ref<Device[]>([])
	const selectedDeviceId = ref<string | null>(null)
	const loading = ref(false)
	const error = ref<string | null>(null)
	const lastUpdated = ref<Date | null>(null)

	// Real-time sensor data
	const sensorData = ref<Map<string, SensorData[]>>(new Map())
	const latestReadings = ref<Map<string, SensorData>>(new Map())

	// Computed
	const onlineDevices = computed(() => devices.value.filter(d => d.isOnline))
	const offlineDevices = computed(() => devices.value.filter(d => !d.isOnline))
	const criticalBatteryDevices = computed(() =>
		devices.value.filter(d => d.batteryStatus === 'critical')
	)
	const lowBatteryDevices = computed(() =>
		devices.value.filter(d => d.batteryStatus === 'low')
	)

	const selectedDevice = computed(() =>
		selectedDeviceId.value ? devices.value.find(d => d.id === selectedDeviceId.value) : null
	)

	const devicesByLocation = computed(() => {
		const locations = new Map<string, Device[]>()
		devices.value.forEach(device => {
			const locationName = device.location.name
			if (!locations.has(locationName)) {
				locations.set(locationName, [])
			}
			locations.get(locationName)!.push(device)
		})
		return Object.fromEntries(locations)
	})

	const deviceStats = computed(() => ({
		total: devices.value.length,
		online: onlineDevices.value.length,
		offline: offlineDevices.value.length,
		criticalBattery: criticalBatteryDevices.value.length,
		lowBattery: lowBatteryDevices.value.length,
		averageBatteryLevel: devices.value.length > 0
			? Math.round(devices.value.reduce((sum, d) => sum + d.batteryLevel, 0) / devices.value.length)
			: 0
	}))

	// Actions
	const fetchDevices = async () => {
		loading.value = true
		error.value = null

		try {
			const response = await fetch('http://localhost:5000/api/devices')
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`)
			}

			const data = await response.json()
			devices.value = data
			lastUpdated.value = new Date()
		} catch (err) {
			error.value = err instanceof Error ? err.message : 'Failed to fetch devices'
			console.error('Error fetching devices:', err)
		} finally {
			loading.value = false
		}
	}

	const fetchDeviceHistory = async (deviceId: string, hours = 24) => {
		try {
			const response = await fetch(
				`http://localhost:5000/api/historical/${deviceId}?hours=${hours}&limit=1000`
			)
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`)
			}

			const data = await response.json()
			sensorData.value.set(deviceId, data)

			// Update latest reading
			if (data.length > 0) {
				latestReadings.value.set(deviceId, data[data.length - 1])
			}

			return data
		} catch (err) {
			console.error(`Error fetching history for device ${deviceId}:`, err)
			throw err
		}
	}

	const selectDevice = (deviceId: string | null) => {
		selectedDeviceId.value = deviceId
	}

	const updateDeviceData = (sensorUpdate: SensorData) => {
		// Update latest readings
		latestReadings.value.set(sensorUpdate.deviceId, sensorUpdate)

		// Add to historical data (keep last 100 readings per device)
		const deviceHistory = sensorData.value.get(sensorUpdate.deviceId) || []
		deviceHistory.push(sensorUpdate)

		// Keep only last 100 readings
		if (deviceHistory.length > 100) {
			deviceHistory.splice(0, deviceHistory.length - 100)
		}

		sensorData.value.set(sensorUpdate.deviceId, deviceHistory)

		// Update device status if needed
		const device = devices.value.find(d => d.id === sensorUpdate.deviceId)
		if (device) {
			device.lastSeen = sensorUpdate.timestamp
			device.isOnline = true
			device.lastSeenAgo = 0
		}
	}

	const getDeviceHistory = (deviceId: string, limit?: number): SensorData[] => {
		const history = sensorData.value.get(deviceId) || []
		return limit ? history.slice(-limit) : history
	}

	const getLatestReading = (deviceId: string): SensorData | null => {
		return latestReadings.value.get(deviceId) || null
	}

	const refreshDevice = async (deviceId: string) => {
		const device = devices.value.find(d => d.id === deviceId)
		if (!device) return

		try {
			// Refresh device info and recent data
			await Promise.all([
				fetchDevices(),
				fetchDeviceHistory(deviceId, 1)
			])
		} catch (err) {
			console.error(`Error refreshing device ${deviceId}:`, err)
			throw err
		}
	}

	const refreshAllDevices = async () => {
		await fetchDevices()

		// Fetch recent data for all devices
		const fetchPromises = devices.value.map(device =>
			fetchDeviceHistory(device.id, 1).catch(err =>
				console.error(`Failed to fetch data for ${device.id}:`, err)
			)
		)

		await Promise.allSettled(fetchPromises)
	}

	const searchDevices = (query: string): Device[] => {
		if (!query.trim()) return devices.value

		const lowerQuery = query.toLowerCase()
		return devices.value.filter(device =>
			device.name.toLowerCase().includes(lowerQuery) ||
			device.id.toLowerCase().includes(lowerQuery) ||
			device.location.name.toLowerCase().includes(lowerQuery) ||
			device.type.toLowerCase().includes(lowerQuery)
		)
	}

	const filterDevices = (filters: {
		status?: 'online' | 'offline'
		batteryStatus?: 'normal' | 'low' | 'critical'
		type?: string
		location?: string
	}): Device[] => {
		return devices.value.filter(device => {
			if (filters.status && device.status !== filters.status) return false
			if (filters.batteryStatus && device.batteryStatus !== filters.batteryStatus) return false
			if (filters.type && device.type !== filters.type) return false
			if (filters.location && device.location.name !== filters.location) return false
			return true
		})
	}

	const getDevicesByType = (type: string): Device[] => {
		return devices.value.filter(device => device.type === type)
	}

	const getDevicesByLocation = (locationName: string): Device[] => {
		return devices.value.filter(device => device.location.name === locationName)
	}

	return {
		// State
		devices,
		selectedDeviceId,
		loading,
		error,
		lastUpdated,
		sensorData,
		latestReadings,

		// Computed
		onlineDevices,
		offlineDevices,
		criticalBatteryDevices,
		lowBatteryDevices,
		selectedDevice,
		devicesByLocation,
		deviceStats,

		// Actions
		fetchDevices,
		fetchDeviceHistory,
		selectDevice,
		updateDeviceData,
		getDeviceHistory,
		getLatestReading,
		refreshDevice,
		refreshAllDevices,
		searchDevices,
		filterDevices,
		getDevicesByType,
		getDevicesByLocation
	}
})
