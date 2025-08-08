import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAppStore } from './app'

export interface AnalyticsTimeRange {
  label: string
  value: string
  hours: number
}

export interface MetricTrend {
  metric: string
  current: number
  previous: number
  change: number
  changePercent: number
  trend: 'up' | 'down' | 'stable'
}

export interface DeviceAnalytics {
  deviceId: string
  deviceName: string
  uptime: number
  dataPoints: number
  avgResponseTime: number
  errorRate: number
  batteryTrend: number[]
  healthScore: number
  issues: string[]
}

export interface SystemAnalytics {
  totalDevices: number
  onlineDevices: number
  offlineDevices: number
  totalDataPoints: number
  avgDataQuality: number
  systemUptime: number
  responseTimeP95: number
  errorRate: number
}

export interface AirQualityTrends {
  aqi: MetricTrend
  pm25: MetricTrend
  pm10: MetricTrend
  co2: MetricTrend
  temperature: MetricTrend
  humidity: MetricTrend
}

export interface PredictionData {
  metric: string
  predictions: Array<{
    timestamp: string
    predicted: number
    confidence: number
  }>
  accuracy: number
  model: string
}

export interface AlertAnalytics {
  totalAlerts: number
  activeAlerts: number
  acknowledgedAlerts: number
  resolvedAlerts: number
  alertsByType: Record<string, number>
  alertsBySeverity: Record<string, number>
  averageResolutionTime: number
  topAlertSources: Array<{
    deviceId: string
    deviceName: string
    count: number
  }>
}

export interface PerformanceMetrics {
  cpuUsage: number[]
  memoryUsage: number[]
  networkLatency: number[]
  diskUsage: number
  timestamps: string[]
}

export const useAnalyticsStore = defineStore('analytics', () => {
  const appStore = useAppStore()

  // State
  const timeRanges: AnalyticsTimeRange[] = [
    { label: 'Last Hour', value: '1h', hours: 1 },
    { label: 'Last 6 Hours', value: '6h', hours: 6 },
    { label: 'Last 24 Hours', value: '24h', hours: 24 },
    { label: 'Last 7 Days', value: '7d', hours: 168 },
    { label: 'Last 30 Days', value: '30d', hours: 720 }
  ]

  const selectedTimeRange = ref<string>('24h')
  const loading = ref(false)
  const systemAnalytics = ref<SystemAnalytics | null>(null)
  const deviceAnalytics = ref<DeviceAnalytics[]>([])
  const airQualityTrends = ref<AirQualityTrends | null>(null)
  const predictions = ref<PredictionData[]>([])
  const alertAnalytics = ref<AlertAnalytics | null>(null)
  const performanceMetrics = ref<PerformanceMetrics | null>(null)
  const customMetrics = ref<Map<string, any>>(new Map())

  // Computed
  const selectedTimeRangeData = computed(() => {
    return timeRanges.find(range => range.value === selectedTimeRange.value)
  })

  const topPerformingDevices = computed(() => {
    return deviceAnalytics.value
      .sort((a, b) => b.healthScore - a.healthScore)
      .slice(0, 5)
  })

  const problematicDevices = computed(() => {
    return deviceAnalytics.value
      .filter(device => device.healthScore < 70 || device.issues.length > 0)
      .sort((a, b) => a.healthScore - b.healthScore)
  })

  const systemHealthScore = computed(() => {
    if (!systemAnalytics.value || deviceAnalytics.value.length === 0) return 0
    
    const avgDeviceHealth = deviceAnalytics.value.reduce(
      (sum, device) => sum + device.healthScore, 0
    ) / deviceAnalytics.value.length

    const uptimeScore = (systemAnalytics.value.onlineDevices / systemAnalytics.value.totalDevices) * 100
    const errorScore = Math.max(0, 100 - (systemAnalytics.value.errorRate * 100))
    
    return Math.round((avgDeviceHealth + uptimeScore + errorScore) / 3)
  })

  const criticalMetrics = computed(() => {
    if (!airQualityTrends.value) return []
    
    const critical: string[] = []
    
    Object.entries(airQualityTrends.value).forEach(([metric, trend]) => {
      if (metric === 'aqi' && trend.current > 150) critical.push('AQI Critical')
      if (metric === 'pm25' && trend.current > 35) critical.push('PM2.5 Unhealthy')
      if (metric === 'co2' && trend.current > 1000) critical.push('CO2 Elevated')
    })
    
    return critical
  })

  const dataQualityScore = computed(() => {
    if (!systemAnalytics.value) return 0
    return Math.round(systemAnalytics.value.avgDataQuality * 100)
  })

  // Actions
  async function loadAnalytics() {
    loading.value = true
    try {
      await Promise.all([
        loadSystemAnalytics(),
        loadDeviceAnalytics(),
        loadAirQualityTrends(),
        loadAlertAnalytics(),
        loadPerformanceMetrics()
      ])
    } catch (error) {
      console.error('Failed to load analytics:', error)
    } finally {
      loading.value = false
    }
  }

  async function loadSystemAnalytics() {
    try {
      const response = await fetch('http://localhost:5000/api/analytics')
      const data = await response.json()
      
      systemAnalytics.value = {
        totalDevices: data.system.totalDevices,
        onlineDevices: data.system.onlineDevices,
        offlineDevices: data.system.totalDevices - data.system.onlineDevices,
        totalDataPoints: data.system.totalDataPoints,
        avgDataQuality: 0.95, // This would come from the backend
        systemUptime: data.performance.uptime || 0,
        responseTimeP95: data.performance.averageResponseTime || 0,
        errorRate: data.performance.errorRate || 0
      }
    } catch (error) {
      console.error('Failed to load system analytics:', error)
    }
  }

  async function loadDeviceAnalytics() {
    try {
      const devices = appStore.devices
      const analytics: DeviceAnalytics[] = []

      for (const device of devices) {
        // In a real implementation, this would be a single API call
        const deviceData = await calculateDeviceAnalytics(device)
        analytics.push(deviceData)
      }

      deviceAnalytics.value = analytics
    } catch (error) {
      console.error('Failed to load device analytics:', error)
    }
  }

  async function calculateDeviceAnalytics(device: any): Promise<DeviceAnalytics> {
    try {
      const hoursBack = selectedTimeRangeData.value?.hours || 24
      const response = await fetch(`http://localhost:5000/api/historical/${device.id}?hours=${hoursBack}`)
      const historicalData = await response.json()

      const dataPoints = historicalData.length
      const avgResponseTime = 50 + Math.random() * 100 // Simulated
      const errorRate = Math.random() * 0.05 // Simulated
      
      // Calculate health score based on various factors
      const uptimeScore = device.status === 'online' ? 100 : 0
      const batteryScore = device.batteryLevel || 100
      const dataQualityScore = dataPoints > 0 ? 90 + Math.random() * 10 : 0
      const responseScore = Math.max(0, 100 - avgResponseTime / 2)
      
      const healthScore = Math.round(
        (uptimeScore * 0.3 + batteryScore * 0.2 + dataQualityScore * 0.3 + responseScore * 0.2)
      )

      // Identify issues
      const issues: string[] = []
      if (device.batteryLevel < 20) issues.push('Low battery')
      if (avgResponseTime > 100) issues.push('High response time')
      if (errorRate > 0.03) issues.push('High error rate')
      if (dataPoints < hoursBack * 10) issues.push('Insufficient data')

      return {
        deviceId: device.id,
        deviceName: device.name,
        uptime: device.status === 'online' ? 95 + Math.random() * 5 : Math.random() * 50,
        dataPoints,
        avgResponseTime,
        errorRate,
        batteryTrend: generateBatteryTrend(device.batteryLevel || 100),
        healthScore,
        issues
      }
    } catch (error) {
      console.error(`Failed to calculate analytics for device ${device.id}:`, error)
      return {
        deviceId: device.id,
        deviceName: device.name,
        uptime: 0,
        dataPoints: 0,
        avgResponseTime: 0,
        errorRate: 0,
        batteryTrend: [],
        healthScore: 0,
        issues: ['Data unavailable']
      }
    }
  }

  function generateBatteryTrend(currentLevel: number): number[] {
    const trend: number[] = []
    let level = currentLevel + 10
    
    for (let i = 0; i < 24; i++) {
      level += (Math.random() - 0.6) * 2 // Slight downward trend
      level = Math.max(0, Math.min(100, level))
      trend.push(Math.round(level))
    }
    
    return trend.reverse()
  }

  async function loadAirQualityTrends() {
    try {
      const currentData = Array.from(appStore.sensorData.values())
      if (currentData.length === 0) return

      // Calculate averages for current period
      const current = {
        aqi: currentData.reduce((sum, d) => sum + d.measurements.aqi, 0) / currentData.length,
        pm25: currentData.reduce((sum, d) => sum + d.measurements.pm25, 0) / currentData.length,
        pm10: currentData.reduce((sum, d) => sum + d.measurements.pm10, 0) / currentData.length,
        co2: currentData.reduce((sum, d) => sum + d.measurements.co2, 0) / currentData.length,
        temperature: currentData.reduce((sum, d) => sum + d.measurements.temperature, 0) / currentData.length,
        humidity: currentData.reduce((sum, d) => sum + d.measurements.humidity, 0) / currentData.length
      }

      // Simulate previous period data (in real app, this would come from API)
      const previous = {
        aqi: current.aqi * (0.9 + Math.random() * 0.2),
        pm25: current.pm25 * (0.9 + Math.random() * 0.2),
        pm10: current.pm10 * (0.9 + Math.random() * 0.2),
        co2: current.co2 * (0.9 + Math.random() * 0.2),
        temperature: current.temperature + (Math.random() - 0.5) * 5,
        humidity: current.humidity + (Math.random() - 0.5) * 10
      }

      airQualityTrends.value = {
        aqi: calculateTrend('aqi', current.aqi, previous.aqi),
        pm25: calculateTrend('pm25', current.pm25, previous.pm25),
        pm10: calculateTrend('pm10', current.pm10, previous.pm10),
        co2: calculateTrend('co2', current.co2, previous.co2),
        temperature: calculateTrend('temperature', current.temperature, previous.temperature),
        humidity: calculateTrend('humidity', current.humidity, previous.humidity)
      }
    } catch (error) {
      console.error('Failed to load air quality trends:', error)
    }
  }

  function calculateTrend(metric: string, current: number, previous: number): MetricTrend {
    const change = current - previous
    const changePercent = previous !== 0 ? (change / previous) * 100 : 0
    const trend = Math.abs(changePercent) < 1 ? 'stable' : change > 0 ? 'up' : 'down'

    return {
      metric,
      current: Math.round(current * 100) / 100,
      previous: Math.round(previous * 100) / 100,
      change: Math.round(change * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      trend
    }
  }

  async function loadAlertAnalytics() {
    try {
      const response = await fetch('http://localhost:5000/api/alerts?limit=1000')
      const alerts = await response.json()

      const activeAlerts = alerts.filter((a: any) => a.status === 'active')
      const acknowledgedAlerts = alerts.filter((a: any) => a.status === 'acknowledged')
      const resolvedAlerts = alerts.filter((a: any) => a.status === 'resolved')

      const alertsByType: Record<string, number> = {}
      const alertsBySeverity: Record<string, number> = {}
      const deviceAlertCounts: Record<string, { deviceName: string; count: number }> = {}

      alerts.forEach((alert: any) => {
        alertsByType[alert.metric] = (alertsByType[alert.metric] || 0) + 1
        alertsBySeverity[alert.severity] = (alertsBySeverity[alert.severity] || 0) + 1
        
        if (!deviceAlertCounts[alert.deviceId]) {
          deviceAlertCounts[alert.deviceId] = {
            deviceName: alert.deviceName,
            count: 0
          }
        }
        deviceAlertCounts[alert.deviceId].count++
      })

      const topAlertSources = Object.entries(deviceAlertCounts)
        .map(([deviceId, data]) => ({
          deviceId,
          deviceName: data.deviceName,
          count: data.count
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)

      // Calculate average resolution time (simulated)
      const averageResolutionTime = 15 + Math.random() * 30 // minutes

      alertAnalytics.value = {
        totalAlerts: alerts.length,
        activeAlerts: activeAlerts.length,
        acknowledgedAlerts: acknowledgedAlerts.length,
        resolvedAlerts: resolvedAlerts.length,
        alertsByType,
        alertsBySeverity,
        averageResolutionTime,
        topAlertSources
      }
    } catch (error) {
      console.error('Failed to load alert analytics:', error)
    }
  }

  async function loadPerformanceMetrics() {
    try {
      // Simulate performance metrics (in real app, this would come from monitoring API)
      const timestamps: string[] = []
      const cpuUsage: number[] = []
      const memoryUsage: number[] = []
      const networkLatency: number[] = []

      const now = new Date()
      const hoursBack = selectedTimeRangeData.value?.hours || 24
      const pointCount = Math.min(hoursBack, 48) // Max 48 data points

      for (let i = pointCount; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - i * (hoursBack / pointCount) * 60 * 60 * 1000)
        timestamps.push(timestamp.toISOString())
        
        cpuUsage.push(20 + Math.random() * 60) // 20-80%
        memoryUsage.push(30 + Math.random() * 50) // 30-80%
        networkLatency.push(10 + Math.random() * 40) // 10-50ms
      }

      performanceMetrics.value = {
        cpuUsage,
        memoryUsage,
        networkLatency,
        diskUsage: 45 + Math.random() * 30, // 45-75%
        timestamps
      }
    } catch (error) {
      console.error('Failed to load performance metrics:', error)
    }
  }

  async function generatePredictions() {
    try {
      // Simulate ML predictions (in real app, this would call ML service)
      const metrics = ['aqi', 'pm25', 'temperature', 'humidity']
      const newPredictions: PredictionData[] = []

      for (const metric of metrics) {
        const predictions = []
        const now = new Date()
        
        // Generate 24 hours of predictions
        for (let i = 1; i <= 24; i++) {
          const timestamp = new Date(now.getTime() + i * 60 * 60 * 1000)
          const currentValue = getCurrentMetricValue(metric)
          
          // Simple prediction with noise
          const predicted = currentValue + (Math.random() - 0.5) * currentValue * 0.2
          const confidence = 0.7 + Math.random() * 0.3
          
          predictions.push({
            timestamp: timestamp.toISOString(),
            predicted: Math.round(predicted * 100) / 100,
            confidence: Math.round(confidence * 100) / 100
          })
        }

        newPredictions.push({
          metric,
          predictions,
          accuracy: 0.75 + Math.random() * 0.2, // 75-95%
          model: 'LSTM Neural Network'
        })
      }

      predictions.value = newPredictions
    } catch (error) {
      console.error('Failed to generate predictions:', error)
    }
  }

  function getCurrentMetricValue(metric: string): number {
    const data = Array.from(appStore.sensorData.values())
    if (data.length === 0) return 0

    const latest = data[data.length - 1]
    return latest.measurements[metric as keyof typeof latest.measurements] || 0
  }

  function setTimeRange(range: string) {
    selectedTimeRange.value = range
    loadAnalytics()
  }

  function addCustomMetric(name: string, data: any) {
    customMetrics.value.set(name, data)
  }

  function removeCustomMetric(name: string) {
    customMetrics.value.delete(name)
  }

  function exportAnalytics() {
    const exportData = {
      timeRange: selectedTimeRange.value,
      systemAnalytics: systemAnalytics.value,
      deviceAnalytics: deviceAnalytics.value,
      airQualityTrends: airQualityTrends.value,
      alertAnalytics: alertAnalytics.value,
      performanceMetrics: performanceMetrics.value,
      predictions: predictions.value,
      customMetrics: Object.fromEntries(customMetrics.value),
      exportedAt: new Date().toISOString()
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
      type: 'application/json' 
    })
    
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `iot_analytics_${selectedTimeRange.value}_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return {
    // State
    timeRanges,
    selectedTimeRange,
    loading,
    systemAnalytics,
    deviceAnalytics,
    airQualityTrends,
    predictions,
    alertAnalytics,
    performanceMetrics,
    customMetrics,

    // Computed
    selectedTimeRangeData,
    topPerformingDevices,
    problematicDevices,
    systemHealthScore,
    criticalMetrics,
    dataQualityScore,

    // Actions
    loadAnalytics,
    loadSystemAnalytics,
    loadDeviceAnalytics,
    loadAirQualityTrends,
    loadAlertAnalytics,
    loadPerformanceMetrics,
    generatePredictions,
    setTimeRange,
    addCustomMetric,
    removeCustomMetric,
    exportAnalytics
  }
})
