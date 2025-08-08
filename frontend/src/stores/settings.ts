import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto'
  language: string
  timezone: string
  dateFormat: string
  numberFormat: string
  currency: string
}

export interface NotificationSettings {
  enabled: boolean
  email: boolean
  desktop: boolean
  sound: boolean
  vibration: boolean
  alertTypes: string[]
  quiet_hours: {
    enabled: boolean
    start: string
    end: string
  }
}

export interface DashboardSettings {
  autoRefresh: boolean
  refreshInterval: number
  compactMode: boolean
  showAnimations: boolean
  gridSnap: boolean
  showGridLines: boolean
  defaultTimeRange: string
}

export interface SecuritySettings {
  twoFactorAuth: boolean
  sessionTimeout: number
  passwordRequirements: {
    minLength: number
    requireSpecialChars: boolean
    requireNumbers: boolean
    requireUppercase: boolean
  }
}

export interface DeviceSettings {
  defaultView: string
  autoConnect: boolean
  connectionTimeout: number
  retryAttempts: number
  showOfflineDevices: boolean
}

export interface AlertSettings {
  defaultSeverity: string
  autoAcknowledge: boolean
  acknowledgementTimeout: number
  escalationRules: Array<{
    condition: string
    action: string
    delay: number
  }>
}

export interface ExportSettings {
  defaultFormat: 'json' | 'csv' | 'xlsx' | 'pdf'
  includeCharts: boolean
  includeMetadata: boolean
  compression: boolean
}

export interface Settings {
  user: UserPreferences
  notifications: NotificationSettings
  dashboard: DashboardSettings
  security: SecuritySettings
  devices: DeviceSettings
  alerts: AlertSettings
  export: ExportSettings
}

export const useSettingsStore = defineStore('settings', () => {
  // Default settings
  const defaultSettings: Settings = {
    user: {
      theme: 'auto',
      language: 'en',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      dateFormat: 'MM/dd/yyyy',
      numberFormat: 'en-US',
      currency: 'USD'
    },
    notifications: {
      enabled: true,
      email: false,
      desktop: true,
      sound: true,
      vibration: false,
      alertTypes: ['critical', 'warning'],
      quiet_hours: {
        enabled: false,
        start: '22:00',
        end: '07:00'
      }
    },
    dashboard: {
      autoRefresh: true,
      refreshInterval: 5000,
      compactMode: false,
      showAnimations: true,
      gridSnap: true,
      showGridLines: false,
      defaultTimeRange: '1h'
    },
    security: {
      twoFactorAuth: false,
      sessionTimeout: 3600000, // 1 hour in ms
      passwordRequirements: {
        minLength: 8,
        requireSpecialChars: true,
        requireNumbers: true,
        requireUppercase: true
      }
    },
    devices: {
      defaultView: 'grid',
      autoConnect: true,
      connectionTimeout: 10000,
      retryAttempts: 3,
      showOfflineDevices: true
    },
    alerts: {
      defaultSeverity: 'warning',
      autoAcknowledge: false,
      acknowledgementTimeout: 300000, // 5 minutes
      escalationRules: []
    },
    export: {
      defaultFormat: 'json',
      includeCharts: true,
      includeMetadata: true,
      compression: false
    }
  }

  // State
  const settings = ref<Settings>(JSON.parse(JSON.stringify(defaultSettings)))
  const isDirty = ref(false)
  const lastSaved = ref<Date | null>(null)

  // Actions
  function updateUserPreferences(preferences: Partial<UserPreferences>) {
    settings.value.user = { ...settings.value.user, ...preferences }
    isDirty.value = true
  }

  function updateNotificationSettings(notifications: Partial<NotificationSettings>) {
    settings.value.notifications = { ...settings.value.notifications, ...notifications }
    isDirty.value = true
  }

  function updateDashboardSettings(dashboard: Partial<DashboardSettings>) {
    settings.value.dashboard = { ...settings.value.dashboard, ...dashboard }
    isDirty.value = true
  }

  function updateSecuritySettings(security: Partial<SecuritySettings>) {
    settings.value.security = { ...settings.value.security, ...security }
    isDirty.value = true
  }

  function updateDeviceSettings(devices: Partial<DeviceSettings>) {
    settings.value.devices = { ...settings.value.devices, ...devices }
    isDirty.value = true
  }

  function updateAlertSettings(alerts: Partial<AlertSettings>) {
    settings.value.alerts = { ...settings.value.alerts, ...alerts }
    isDirty.value = true
  }

  function updateExportSettings(exportSettings: Partial<ExportSettings>) {
    settings.value.export = { ...settings.value.export, ...exportSettings }
    isDirty.value = true
  }

  function updateSettings(newSettings: Partial<Settings>) {
    settings.value = { ...settings.value, ...newSettings }
    isDirty.value = true
  }

  function saveSettings() {
    try {
      localStorage.setItem('iot_dashboard_settings', JSON.stringify(settings.value))
      isDirty.value = false
      lastSaved.value = new Date()
      console.log('Settings saved successfully')
    } catch (error) {
      console.error('Failed to save settings:', error)
      throw new Error('Failed to save settings')
    }
  }

  function loadSettings() {
    try {
      const stored = localStorage.getItem('iot_dashboard_settings')
      if (stored) {
        const parsedSettings = JSON.parse(stored)
        
        // Merge with defaults to ensure all properties exist
        settings.value = mergeWithDefaults(parsedSettings, defaultSettings)
        isDirty.value = false
        console.log('Settings loaded successfully')
      }
    } catch (error) {
      console.error('Failed to load settings:', error)
      resetToDefaults()
    }
  }

  function resetToDefaults() {
    settings.value = JSON.parse(JSON.stringify(defaultSettings))
    isDirty.value = true
    console.log('Settings reset to defaults')
  }

  function resetSection(section: keyof Settings) {
    settings.value[section] = JSON.parse(JSON.stringify(defaultSettings[section]))
    isDirty.value = true
    console.log(`${section} settings reset to defaults`)
  }

  function exportSettings() {
    const exportData = {
      settings: settings.value,
      exportedAt: new Date().toISOString(),
      version: '1.0'
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
      type: 'application/json' 
    })
    
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `iot_dashboard_settings_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function importSettings(file: File): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string)
          
          if (data.settings && data.version) {
            settings.value = mergeWithDefaults(data.settings, defaultSettings)
            isDirty.value = true
            resolve(true)
          } else {
            reject(new Error('Invalid settings file format'))
          }
        } catch (error) {
          reject(new Error('Failed to parse settings file'))
        }
      }
      
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  }

  function mergeWithDefaults(source: any, defaults: any): any {
    const result = { ...defaults }
    
    for (const key in source) {
      if (source.hasOwnProperty(key)) {
        if (typeof source[key] === 'object' && source[key] !== null && !Array.isArray(source[key])) {
          result[key] = mergeWithDefaults(source[key], defaults[key] || {})
        } else {
          result[key] = source[key]
        }
      }
    }
    
    return result
  }

  function isInQuietHours(): boolean {
    if (!settings.value.notifications.quiet_hours.enabled) {
      return false
    }

    const now = new Date()
    const currentTime = now.getHours() * 60 + now.getMinutes()
    
    const start = parseTimeString(settings.value.notifications.quiet_hours.start)
    const end = parseTimeString(settings.value.notifications.quiet_hours.end)
    
    if (start < end) {
      return currentTime >= start && currentTime < end
    } else {
      return currentTime >= start || currentTime < end
    }
  }

  function parseTimeString(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number)
    return hours * 60 + minutes
  }

  function validateSettings(): { isValid: boolean; errors: string[] } {
    const errors: string[] = []

    // Validate refresh interval
    if (settings.value.dashboard.refreshInterval < 1000) {
      errors.push('Refresh interval must be at least 1 second')
    }

    // Validate session timeout
    if (settings.value.security.sessionTimeout < 300000) {
      errors.push('Session timeout must be at least 5 minutes')
    }

    // Validate password requirements
    if (settings.value.security.passwordRequirements.minLength < 6) {
      errors.push('Minimum password length must be at least 6 characters')
    }

    // Validate connection timeout
    if (settings.value.devices.connectionTimeout < 1000) {
      errors.push('Connection timeout must be at least 1 second')
    }

    // Validate retry attempts
    if (settings.value.devices.retryAttempts < 0 || settings.value.devices.retryAttempts > 10) {
      errors.push('Retry attempts must be between 0 and 10')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  function getDisplaySettings() {
    return {
      theme: settings.value.user.theme,
      animations: settings.value.dashboard.showAnimations,
      compactMode: settings.value.dashboard.compactMode,
      gridLines: settings.value.dashboard.showGridLines
    }
  }

  function getPerformanceSettings() {
    return {
      autoRefresh: settings.value.dashboard.autoRefresh,
      refreshInterval: settings.value.dashboard.refreshInterval,
      connectionTimeout: settings.value.devices.connectionTimeout,
      retryAttempts: settings.value.devices.retryAttempts
    }
  }

  // Initialize
  loadSettings()

  return {
    // State
    settings,
    isDirty,
    lastSaved,

    // Actions
    updateUserPreferences,
    updateNotificationSettings,
    updateDashboardSettings,
    updateSecuritySettings,
    updateDeviceSettings,
    updateAlertSettings,
    updateExportSettings,
    updateSettings,
    saveSettings,
    loadSettings,
    resetToDefaults,
    resetSection,
    exportSettings,
    importSettings,
    isInQuietHours,
    validateSettings,
    getDisplaySettings,
    getPerformanceSettings
  }
})
