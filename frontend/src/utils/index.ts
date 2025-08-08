// Date and time utilities
export const formatTime = (timestamp: string | Date) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString()
}

export const formatDate = (timestamp: string | Date) => {
  const date = new Date(timestamp)
  return date.toLocaleDateString()
}

export const formatDateTime = (timestamp: string | Date) => {
  const date = new Date(timestamp)
  return date.toLocaleString()
}

export const getRelativeTime = (timestamp: string | Date) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()

  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`
  }
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`
  }
  if (diffHours < 24) {
    return `${diffHours}h ago`
  }
  return `${diffDays}d ago`
}

// Air quality utilities
export const getAQIColor = (aqi: number) => {
  if (aqi <= 50) {
    return 'success'
  }
  if (aqi <= 100) {
    return 'warning'
  }
  if (aqi <= 150) {
    return 'orange'
  }
  if (aqi <= 200) {
    return 'error'
  }
  if (aqi <= 300) {
    return 'purple'
  }
  return 'brown'
}

export const getAQICategory = (aqi: number) => {
  if (aqi <= 50) {
    return 'Good'
  }
  if (aqi <= 100) {
    return 'Moderate'
  }
  if (aqi <= 150) {
    return 'Unhealthy for Sensitive Groups'
  }
  if (aqi <= 200) {
    return 'Unhealthy'
  }
  if (aqi <= 300) {
    return 'Very Unhealthy'
  }
  return 'Hazardous'
}

export const getAQIHealthMessage = (aqi: number) => {
  if (aqi <= 50) {
    return 'Air quality is satisfactory for most people'
  }
  if (aqi <= 100) {
    return 'Some people may experience minor breathing discomfort'
  }
  if (aqi <= 150) {
    return 'People with respiratory disease should limit outdoor activity'
  }
  if (aqi <= 200) {
    return 'Everyone should limit outdoor activity'
  }
  if (aqi <= 300) {
    return 'Everyone should avoid outdoor activity'
  }
  return 'Emergency conditions - entire population at risk'
}

// Data formatting utilities
export const formatNumber = (value: number, decimals = 1) => {
  return Number(value).toFixed(decimals)
}

export const formatUnit = (value: number, unit: string, decimals = 1) => {
  return `${formatNumber(value, decimals)} ${unit}`
}

// Color utilities for various metrics
export const getPM25Color = (value: number) => {
  if (value <= 12) {
    return 'success'
  }
  if (value <= 35) {
    return 'warning'
  }
  if (value <= 55) {
    return 'orange'
  }
  if (value <= 150) {
    return 'error'
  }
  return 'purple'
}

export const getCO2Color = (value: number) => {
  if (value <= 400) {
    return 'success'
  }
  if (value <= 1000) {
    return 'info'
  }
  if (value <= 2000) {
    return 'warning'
  }
  if (value <= 5000) {
    return 'error'
  }
  return 'purple'
}

export const getTemperatureColor = (value: number) => {
  if (value < 16) {
    return 'info'
  }
  if (value <= 24) {
    return 'success'
  }
  if (value <= 28) {
    return 'warning'
  }
  return 'error'
}

export const getHumidityColor = (value: number) => {
  if (value < 30) {
    return 'warning'
  }
  if (value <= 60) {
    return 'success'
  }
  return 'error'
}

// Device status utilities
export const getDeviceStatusColor = (status: string) => {
  switch (status) {
    case 'online': { return 'success'
    }
    case 'offline': { return 'error'
    }
    case 'warning': { return 'warning'
    }
    case 'maintenance': { return 'info'
    }
    default: { return 'grey'
    }
  }
}

export const getBatteryColor = (level: number) => {
  if (level > 60) {
    return 'success'
  }
  if (level > 30) {
    return 'warning'
  }
  if (level > 10) {
    return 'orange'
  }
  return 'error'
}

// Alert utilities
export const getSeverityIcon = (severity: string) => {
  const icons = {
    critical: 'mdi-alert-circle',
    warning: 'mdi-alert',
    error: 'mdi-close-circle',
    info: 'mdi-information',
  }
  return icons[severity as keyof typeof icons] || 'mdi-alert'
}

export const getSeverityColor = (severity: string) => {
  const colors = {
    critical: 'error',
    warning: 'warning',
    error: 'error',
    info: 'info',
  }
  return colors[severity as keyof typeof colors] || 'grey'
}

// Data export utilities
export const exportToCSV = (data: any[], filename: string) => {
  if (data.length === 0) {
    return
  }

  const headers = Object.keys(data[0])
  const csvContent = [
    headers.join(','),
    ...data.map(row =>
      headers.map(header => {
        const value = row[header]
        // Escape quotes and wrap in quotes if contains comma
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`
        }
        return value
      }).join(','),
    ),
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')

  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.append(link)
    link.click()
    link.remove()
  }
}

export const exportToJSON = (data: any, filename: string) => {
  const jsonString = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonString], { type: 'application/json' })
  const link = document.createElement('a')

  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.append(link)
    link.click()
    link.remove()
  }
}

// Chart utilities
export const generateChartColors = (count: number) => {
  const baseColors = [
    '#2196F3', '#FF9800', '#4CAF50', '#9C27B0', '#F44336',
    '#00BCD4', '#FFEB3B', '#795548', '#607D8B', '#FF5722',
  ]

  const colors = []
  for (let i = 0; i < count; i++) {
    colors.push(baseColors[i % baseColors.length])
  }
  return colors
}

// Local storage utilities
export const saveToLocalStorage = (key: string, data: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (error) {
    console.warn('Failed to save to localStorage:', error)
  }
}

export const loadFromLocalStorage = (key: string, defaultValue: any = null) => {
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : defaultValue
  } catch (error) {
    console.warn('Failed to load from localStorage:', error)
    return defaultValue
  }
}

// Notification utilities
export const requestNotificationPermission = async () => {
  if ('Notification' in window && Notification.permission === 'default') {
    return await Notification.requestPermission()
  }
  return Notification.permission
}

export const showNotification = (title: string, options?: NotificationOptions) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    return new Notification(title, {
      icon: '/favicon.ico',
      ...options,
    })
  }
}

// Performance utilities
export const debounce = (func: Function, wait: number) => {
  let timeout: NodeJS.Timeout
  return function executedFunction (...args: any[]) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

export const throttle = (func: Function, limit: number) => {
  let inThrottle: boolean
  return function executedFunction (...args: any[]) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}
