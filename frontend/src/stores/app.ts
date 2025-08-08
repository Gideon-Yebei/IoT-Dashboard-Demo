import type { Socket } from 'socket.io-client'
// Utilities
import { defineStore } from 'pinia'
import { io } from 'socket.io-client'

export interface Device {
  id: string
  name: string
  location: {
    name: string
    coordinates: { lat: number, lng: number }
  }
  status: 'online' | 'offline'
  batteryLevel: number
  lastSeen: string
  type: string
}

export interface SensorData {
  deviceId: string
  deviceName: string
  location: any
  timestamp: string
  status: string
  batteryLevel: number
  measurements: {
    pm25: number
    pm10: number
    co2: number
    co: number
    no2: number
    o3: number
    so2: number
    temperature: number
    humidity: number
    pressure: number
    voc: number
    aqi: number
  }
  analytics: {
    healthIndex: {
      score: number
      category: string
      primaryConcerns: string[]
    }
    recommendations: string[]
    trends: Record<string, any>
  }
}

export interface Alert {
  id: string
  deviceId: string
  deviceName: string
  severity: 'critical' | 'warning' | 'error' | 'info'
  message: string
  timestamp: string
  status: 'active' | 'acknowledged' | 'resolved'
  metric: string
  value: number
  threshold: number
}

export interface ChartDataPoint {
  time: Date
  deviceId: string
  pm25: number
  pm10: number
  co2: number
  aqi: number
  temperature: number
  humidity: number
}

export const useAppStore = defineStore('app', {
  state: () => ({
    // Connection
    socket: null as Socket | null,
    connected: false,
    loading: false,
    error: null as string | null,

    // Data
    devices: [] as Device[],
    sensorData: new Map<string, SensorData>(),
    chartData: [] as ChartDataPoint[],
    alerts: [] as Alert[],

    // UI State
    selectedDevice: '',
    sidebarOpen: true,
    darkTheme: true,
    autoRefresh: true,
    refreshInterval: 2000,

    // Filters
    selectedTimeRange: '1h',
    selectedMetrics: ['pm25', 'aqi', 'co2'] as string[],

    // Settings
    notifications: {
      enabled: true,
      sound: true,
      desktop: true,
      email: false,
    },

    // Performance
    maxDataPoints: 100,
    maxAlerts: 50,
  }),

  getters: {
    onlineDevices: state => state.devices.filter(d => d.status === 'online'),

    offlineDevices: state => state.devices.filter(d => d.status === 'offline'),

    activeAlerts: state => state.alerts.filter(a => a.status === 'active'),

    criticalAlerts: state => state.alerts.filter(a => a.severity === 'critical' && a.status === 'active'),

    selectedDeviceData: state => {
      return state.selectedDevice ? state.sensorData.get(state.selectedDevice) : null
    },

    averageAQI: state => {
      const values = Array.from(state.sensorData.values())
      if (values.length === 0) {
        return 0
      }
      return Math.round(values.reduce((sum, data) => sum + data.measurements.aqi, 0) / values.length)
    },

    averagePM25: state => {
      const values = Array.from(state.sensorData.values())
      if (values.length === 0) {
        return 0
      }
      return Math.round(values.reduce((sum, data) => sum + data.measurements.pm25, 0) / values.length)
    },

    chartDataForDevice: state => {
      return (deviceId: string) => state.chartData.filter(point => point.deviceId === deviceId)
    },

    recentChartData: state => {
      const now = new Date()
      const timeRangeMs = {
        '15m': 15 * 60 * 1000,
        '1h': 60 * 60 * 1000,
        '6h': 6 * 60 * 60 * 1000,
        '24h': 24 * 60 * 60 * 1000,
      }[state.selectedTimeRange] || 60 * 60 * 1000

      const cutoff = new Date(now.getTime() - timeRangeMs)
      return state.chartData.filter(point => point.time >= cutoff)
    },
  },

  actions: {
    async initializeApp() {
      try {
        this.loading = true
        this.error = null
        await this.connectWebSocket()
        await this.loadInitialData()
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Failed to initialize application'
        console.error('Failed to initialize app:', error)
      } finally {
        this.loading = false
      }
    },

    connectWebSocket() {
      if (this.socket) {
        this.socket.disconnect()
      }

      this.socket = io('http://localhost:5000')

      this.socket.on('connect', () => {
        this.connected = true
        console.log('Connected to IoT backend')
      })

      this.socket.on('disconnect', () => {
        this.connected = false
        console.log('Disconnected from IoT backend')
      })

      this.socket.on('sensor_data', (data: SensorData) => {
        this.updateSensorData(data)
      })

      this.socket.on('new_alert', (alert: Alert) => {
        this.addAlert(alert)
        if (this.notifications.enabled) {
          this.showNotification(alert)
        }
      })

      this.socket.on('alert_acknowledged', (alert: Alert) => {
        this.updateAlert(alert)
      })
    },

    async loadInitialData() {
      try {
        // Load devices
        const devicesResponse = await fetch('http://localhost:5000/api/devices')
        this.devices = await devicesResponse.json()

        // Select first online device by default
        if (!this.selectedDevice && this.devices.length > 0) {
          const onlineDevice = this.devices.find(d => d.status === 'online')
          this.selectedDevice = onlineDevice?.id || this.devices[0].id
        }

        // Load alerts (both active and resolved)
        const alertsResponse = await fetch('http://localhost:5000/api/alerts?active=false')
        this.alerts = await alertsResponse.json()

        // Load historical data for selected device
        if (this.selectedDevice) {
          await this.loadHistoricalData(this.selectedDevice)
        }
      } catch (error) {
        console.error('Failed to load initial data:', error)
      }
    },

    async loadHistoricalData(deviceId: string, hours = 1) {
      try {
        const response = await fetch(`http://localhost:5000/api/historical/${deviceId}?hours=${hours}`)
        const historicalData = await response.json()

        // Convert to chart data format
        const chartPoints: ChartDataPoint[] = historicalData.map((data: SensorData) => ({
          time: new Date(data.timestamp),
          deviceId: data.deviceId,
          pm25: data.measurements.pm25,
          pm10: data.measurements.pm10,
          co2: data.measurements.co2,
          aqi: data.measurements.aqi,
          temperature: data.measurements.temperature,
          humidity: data.measurements.humidity,
        }))

        // Replace chart data for this device
        this.chartData = this.chartData.filter(point => point.deviceId !== deviceId)
        this.chartData.push(...chartPoints)
        this.chartData.sort((a, b) => a.time.getTime() - b.time.getTime())
      } catch (error) {
        console.error('Failed to load historical data:', error)
      }
    },

    updateSensorData(data: SensorData) {
      this.sensorData.set(data.deviceId, data)

      // Add to chart data
      const chartPoint: ChartDataPoint = {
        time: new Date(data.timestamp),
        deviceId: data.deviceId,
        pm25: data.measurements.pm25,
        pm10: data.measurements.pm10,
        co2: data.measurements.co2,
        aqi: data.measurements.aqi,
        temperature: data.measurements.temperature,
        humidity: data.measurements.humidity,
      }

      this.chartData.push(chartPoint)

      // Limit chart data size
      if (this.chartData.length > this.maxDataPoints * this.devices.length) {
        this.chartData = this.chartData.slice(-this.maxDataPoints * this.devices.length)
      }

      // Update device status
      this.updateDeviceStatus(data)
    },

    updateDeviceStatus(data: SensorData) {
      const device = this.devices.find(d => d.id === data.deviceId)
      if (device) {
        device.status = data.status as 'online' | 'offline'
        device.batteryLevel = data.batteryLevel
        device.lastSeen = data.timestamp
      }
    },

    addAlert(alert: Alert) {
      this.alerts.unshift(alert)

      // Limit alerts size
      if (this.alerts.length > this.maxAlerts) {
        this.alerts = this.alerts.slice(0, this.maxAlerts)
      }
    },

    updateAlert(alert: Alert) {
      const index = this.alerts.findIndex(a => a.id === alert.id)
      if (index !== -1) {
        this.alerts[index] = alert
      }
    },

    async acknowledgeAlert(alertId: string) {
      try {
        await fetch(`http://localhost:5000/api/alerts/${alertId}/acknowledge`, {
          method: 'POST',
        })
      } catch (error) {
        console.error('Failed to acknowledge alert:', error)
      }
    },

    selectDevice(deviceId: string) {
      if (this.selectedDevice) {
        this.socket?.emit('unsubscribe_device', this.selectedDevice)
      }

      this.selectedDevice = deviceId
      this.socket?.emit('subscribe_device', deviceId)

      // Load historical data for the new device
      this.loadHistoricalData(deviceId)
    },

    setTimeRange(range: string) {
      this.selectedTimeRange = range
      if (this.selectedDevice) {
        const hours = {
          '15m': 0.25,
          '1h': 1,
          '6h': 6,
          '24h': 24,
        }[range] || 1

        this.loadHistoricalData(this.selectedDevice, hours)
      }
    },

    toggleSidebar() {
      this.sidebarOpen = !this.sidebarOpen
    },

    toggleTheme() {
      this.darkTheme = !this.darkTheme
    },

    showNotification(alert: Alert) {
      if (this.notifications.desktop && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(`${alert.deviceName} - ${alert.severity.toUpperCase()}`, {
          body: alert.message,
          icon: '/favicon.ico',
          tag: alert.id,
        })
      }

      if (this.notifications.sound) {
        // Play notification sound
        const audio = new Audio('/notification.mp3')
        audio.play().catch(() => {
          // Ignore errors if audio can't be played
        })
      }
    },

    async requestNotificationPermission() {
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission()
      }
    },

    disconnect() {
      if (this.socket) {
        this.socket.disconnect()
        this.socket = null
        this.connected = false
      }
    },
  },
})
