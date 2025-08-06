<template>
  <div class="settings-page">
    <!-- Page Header -->
    <div class="page-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2">Settings & Configuration</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Configure your IoT dashboard preferences and system settings
          </p>
        </div>

        <div class="d-flex align-center ga-3">
          <v-btn
            prepend-icon="mdi-content-save"
            color="primary"
            @click="saveSettings"
            :loading="saving"
          >
            Save Changes
          </v-btn>
        </div>
      </div>
    </div>

    <v-row>
      <!-- General Settings -->
      <v-col cols="12" lg="6">
        <v-card variant="elevated" elevation="2" class="mb-6">
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-cog" class="me-2"></v-icon>
            General Settings
          </v-card-title>

          <v-card-text>
            <v-form ref="generalForm">
              <!-- Theme Settings -->
              <div class="mb-6">
                <v-label class="text-subtitle-1 font-weight-bold mb-3">Appearance</v-label>

                <v-switch
                  v-model="settings.darkTheme"
                  label="Dark Theme"
                  color="primary"
                  hide-details
                  class="mb-4"
                ></v-switch>

                <v-select
                  v-model="settings.language"
                  :items="languageOptions"
                  label="Language"
                  variant="outlined"
                  density="compact"
                  hide-details
                ></v-select>
              </div>

              <!-- Data Refresh Settings -->
              <div class="mb-6">
                <v-label class="text-subtitle-1 font-weight-bold mb-3">Data Refresh</v-label>

                <v-switch
                  v-model="settings.autoRefresh"
                  label="Auto Refresh"
                  color="primary"
                  hide-details
                  class="mb-4"
                ></v-switch>

                <v-slider
                  v-model="settings.refreshInterval"
                  :min="1000"
                  :max="30000"
                  :step="1000"
                  label="Refresh Interval (ms)"
                  thumb-label="always"
                  :disabled="!settings.autoRefresh"
                  hide-details
                ></v-slider>
              </div>

              <!-- Default Time Range -->
              <div class="mb-6">
                <v-label class="text-subtitle-1 font-weight-bold mb-3">Default Views</v-label>

                <v-select
                  v-model="settings.defaultTimeRange"
                  :items="timeRangeOptions"
                  label="Default Time Range"
                  variant="outlined"
                  density="compact"
                  hide-details
                  class="mb-4"
                ></v-select>

                <v-select
                  v-model="settings.defaultMetrics"
                  :items="metricsOptions"
                  label="Default Metrics to Display"
                  variant="outlined"
                  density="compact"
                  multiple
                  chips
                  closable-chips
                  hide-details
                ></v-select>
              </div>
            </v-form>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Notification Settings -->
      <v-col cols="12" lg="6">
        <v-card variant="elevated" elevation="2" class="mb-6">
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-bell" class="me-2"></v-icon>
            Notification Settings
          </v-card-title>

          <v-card-text>
            <v-form ref="notificationForm">
              <!-- Basic Notifications -->
              <div class="mb-6">
                <v-label class="text-subtitle-1 font-weight-bold mb-3">General Notifications</v-label>

                <v-switch
                  v-model="settings.notifications.enabled"
                  label="Enable Notifications"
                  color="primary"
                  hide-details
                  class="mb-4"
                ></v-switch>

                <v-switch
                  v-model="settings.notifications.sound"
                  label="Sound Alerts"
                  color="primary"
                  hide-details
                  class="mb-4"
                  :disabled="!settings.notifications.enabled"
                ></v-switch>

                <v-switch
                  v-model="settings.notifications.desktop"
                  label="Desktop Notifications"
                  color="primary"
                  hide-details
                  class="mb-4"
                  :disabled="!settings.notifications.enabled"
                ></v-switch>
              </div>

              <!-- Alert Thresholds -->
              <div class="mb-6">
                <v-label class="text-subtitle-1 font-weight-bold mb-3">Alert Thresholds</v-label>

                <v-text-field
                  v-model.number="settings.thresholds.aqiCritical"
                  label="AQI Critical Threshold"
                  type="number"
                  variant="outlined"
                  density="compact"
                  suffix="AQI"
                  hide-details
                  class="mb-4"
                ></v-text-field>

                <v-text-field
                  v-model.number="settings.thresholds.pm25Critical"
                  label="PM2.5 Critical Threshold"
                  type="number"
                  variant="outlined"
                  density="compact"
                  suffix="µg/m³"
                  hide-details
                  class="mb-4"
                ></v-text-field>

                <v-text-field
                  v-model.number="settings.thresholds.temperatureCritical"
                  label="Temperature Critical Threshold"
                  type="number"
                  variant="outlined"
                  density="compact"
                  suffix="°C"
                  hide-details
                ></v-text-field>
              </div>

              <!-- Email Notifications -->
              <div class="mb-6">
                <v-label class="text-subtitle-1 font-weight-bold mb-3">Email Notifications</v-label>

                <v-switch
                  v-model="settings.notifications.email"
                  label="Email Alerts"
                  color="primary"
                  hide-details
                  class="mb-4"
                ></v-switch>

                <v-text-field
                  v-model="settings.notifications.emailAddress"
                  label="Email Address"
                  type="email"
                  variant="outlined"
                  density="compact"
                  hide-details
                  :disabled="!settings.notifications.email"
                ></v-text-field>
              </div>
            </v-form>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Device Management -->
      <v-col cols="12" lg="6">
        <v-card variant="elevated" elevation="2" class="mb-6">
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-antenna" class="me-2"></v-icon>
            Device Management
          </v-card-title>

          <v-card-text>
            <!-- Connection Settings -->
            <div class="mb-6">
              <v-label class="text-subtitle-1 font-weight-bold mb-3">Connection</v-label>

              <v-text-field
                v-model="settings.backend.url"
                label="Backend URL"
                variant="outlined"
                density="compact"
                hide-details
                class="mb-4"
                prepend-inner-icon="mdi-server"
              ></v-text-field>

              <v-text-field
                v-model.number="settings.backend.timeout"
                label="Connection Timeout (ms)"
                type="number"
                variant="outlined"
                density="compact"
                hide-details
                class="mb-4"
              ></v-text-field>

              <v-switch
                v-model="settings.backend.autoReconnect"
                label="Auto Reconnect"
                color="primary"
                hide-details
              ></v-switch>
            </div>

            <!-- Data Retention -->
            <div class="mb-6">
              <v-label class="text-subtitle-1 font-weight-bold mb-3">Data Retention</v-label>

              <v-select
                v-model="settings.dataRetention.period"
                :items="retentionOptions"
                label="Data Retention Period"
                variant="outlined"
                density="compact"
                hide-details
                class="mb-4"
              ></v-select>

              <v-slider
                v-model="settings.dataRetention.maxPoints"
                :min="100"
                :max="10000"
                :step="100"
                label="Max Data Points in Memory"
                thumb-label="always"
                hide-details
              ></v-slider>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- System Information -->
      <v-col cols="12" lg="6">
        <v-card variant="elevated" elevation="2" class="mb-6">
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-information" class="me-2"></v-icon>
            System Information
          </v-card-title>

          <v-card-text>
            <v-list density="compact">
              <v-list-item>
                <v-list-item-title>Dashboard Version</v-list-item-title>
                <v-list-item-subtitle>v{{ systemInfo.version }}</v-list-item-subtitle>
              </v-list-item>

              <v-list-item>
                <v-list-item-title>Build Date</v-list-item-title>
                <v-list-item-subtitle>{{ systemInfo.buildDate }}</v-list-item-subtitle>
              </v-list-item>

              <v-list-item>
                <v-list-item-title>Connected Devices</v-list-item-title>
                <v-list-item-subtitle>{{ appStore.devices.length }}</v-list-item-subtitle>
              </v-list-item>

              <v-list-item>
                <v-list-item-title>Data Points Collected</v-list-item-title>
                <v-list-item-subtitle>{{ appStore.chartData.length.toLocaleString() }}</v-list-item-subtitle>
              </v-list-item>

              <v-list-item>
                <v-list-item-title>Uptime</v-list-item-title>
                <v-list-item-subtitle>{{ formatUptime(systemInfo.uptime) }}</v-list-item-subtitle>
              </v-list-item>
            </v-list>

            <v-divider class="my-4"></v-divider>

            <!-- Actions -->
            <div class="d-flex ga-2">
              <v-btn
                variant="outlined"
                prepend-icon="mdi-download"
                @click="exportSettings"
                size="small"
              >
                Export Settings
              </v-btn>

              <v-btn
                variant="outlined"
                prepend-icon="mdi-upload"
                @click="importSettings"
                size="small"
              >
                Import Settings
              </v-btn>

              <v-btn
                variant="outlined"
                prepend-icon="mdi-refresh"
                @click="resetSettings"
                color="warning"
                size="small"
              >
                Reset to Defaults
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Import File Input (Hidden) -->
    <input
      ref="fileInput"
      type="file"
      accept=".json"
      style="display: none"
      @change="handleFileImport"
    />
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useAppStore } from '~/stores/app'

const appStore = useAppStore()

// Reactive data
const saving = ref(false)
const fileInput = ref<HTMLInputElement>()

// Settings data
const settings = reactive({
  // General
  darkTheme: true,
  language: 'en',
  autoRefresh: true,
  refreshInterval: 2000,
  defaultTimeRange: '1h',
  defaultMetrics: ['pm25', 'aqi', 'co2'],

  // Notifications
  notifications: {
    enabled: true,
    sound: true,
    desktop: true,
    email: false,
    emailAddress: ''
  },

  // Thresholds
  thresholds: {
    aqiCritical: 150,
    pm25Critical: 35,
    temperatureCritical: 40
  },

  // Backend
  backend: {
    url: 'http://172.21.215.111:5000',
    timeout: 5000,
    autoReconnect: true
  },

  // Data Retention
  dataRetention: {
    period: '7d',
    maxPoints: 5000
  }
})

// Options
const languageOptions = [
  { title: 'English', value: 'en' },
  { title: 'Spanish', value: 'es' },
  { title: 'French', value: 'fr' },
  { title: 'German', value: 'de' },
  { title: 'Chinese', value: 'zh' },
  { title: 'Japanese', value: 'ja' }
]

const timeRangeOptions = [
  { title: '15 minutes', value: '15m' },
  { title: '1 hour', value: '1h' },
  { title: '6 hours', value: '6h' },
  { title: '24 hours', value: '24h' },
  { title: '7 days', value: '7d' }
]

const metricsOptions = [
  { title: 'Air Quality Index (AQI)', value: 'aqi' },
  { title: 'PM2.5', value: 'pm25' },
  { title: 'PM10', value: 'pm10' },
  { title: 'CO2', value: 'co2' },
  { title: 'Temperature', value: 'temperature' },
  { title: 'Humidity', value: 'humidity' },
  { title: 'Pressure', value: 'pressure' }
]

const retentionOptions = [
  { title: '1 Day', value: '1d' },
  { title: '3 Days', value: '3d' },
  { title: '7 Days', value: '7d' },
  { title: '30 Days', value: '30d' },
  { title: '90 Days', value: '90d' }
]

// System info
const systemInfo = reactive({
  version: '1.0.0',
  buildDate: new Date().toLocaleDateString(),
  uptime: Date.now()
})

// Watch for settings changes and apply them
watch(() => settings.darkTheme, (newVal) => {
  appStore.darkTheme = newVal
})

watch(() => settings.autoRefresh, (newVal) => {
  appStore.autoRefresh = newVal
})

watch(() => settings.refreshInterval, (newVal) => {
  appStore.refreshInterval = newVal
})

// Methods
const saveSettings = async () => {
  saving.value = true

  try {
    // Save settings to localStorage
    localStorage.setItem('iot-dashboard-settings', JSON.stringify(settings))

    // Apply settings to the app store
    appStore.darkTheme = settings.darkTheme
    appStore.autoRefresh = settings.autoRefresh
    appStore.refreshInterval = settings.refreshInterval
    appStore.selectedTimeRange = settings.defaultTimeRange
    appStore.selectedMetrics = settings.defaultMetrics

    // Apply notification settings
    appStore.notifications = { ...settings.notifications }

    // Show success message
    console.log('Settings saved successfully')

    // Simulate save delay
    await new Promise(resolve => setTimeout(resolve, 1000))
  } catch (error) {
    console.error('Failed to save settings:', error)
  } finally {
    saving.value = false
  }
}

const loadSettings = () => {
  try {
    const saved = localStorage.getItem('iot-dashboard-settings')
    if (saved) {
      const parsed = JSON.parse(saved)
      Object.assign(settings, parsed)
    }
  } catch (error) {
    console.error('Failed to load settings:', error)
  }
}

const exportSettings = () => {
  const dataStr = JSON.stringify(settings, null, 2)
  const dataBlob = new Blob([dataStr], { type: 'application/json' })
  const url = URL.createObjectURL(dataBlob)

  const link = document.createElement('a')
  link.href = url
  link.download = `iot-dashboard-settings-${new Date().toISOString().split('T')[0]}.json`
  link.click()

  URL.revokeObjectURL(url)
}

const importSettings = () => {
  fileInput.value?.click()
}

const handleFileImport = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target?.result as string)
      Object.assign(settings, imported)
      console.log('Settings imported successfully')
    } catch (error) {
      console.error('Failed to import settings:', error)
    }
  }
  reader.readAsText(file)
}

const resetSettings = () => {
  if (confirm('Are you sure you want to reset all settings to defaults?')) {
    // Reset to defaults
    Object.assign(settings, {
      darkTheme: true,
      language: 'en',
      autoRefresh: true,
      refreshInterval: 2000,
      defaultTimeRange: '1h',
      defaultMetrics: ['pm25', 'aqi', 'co2'],
      notifications: {
        enabled: true,
        sound: true,
        desktop: true,
        email: false,
        emailAddress: ''
      },
      thresholds: {
        aqiCritical: 150,
        pm25Critical: 35,
        temperatureCritical: 40
      },
      backend: {
        url: 'http://172.21.215.111:5000',
        timeout: 5000,
        autoReconnect: true
      },
      dataRetention: {
        period: '7d',
        maxPoints: 5000
      }
    })

    console.log('Settings reset to defaults')
  }
}

const formatUptime = (startTime: number) => {
  const uptimeMs = Date.now() - startTime
  const hours = Math.floor(uptimeMs / (1000 * 60 * 60))
  const minutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60))
  return `${hours}h ${minutes}m`
}

// Lifecycle
onMounted(() => {
  loadSettings()

  // Apply initial settings
  appStore.darkTheme = settings.darkTheme
  appStore.autoRefresh = settings.autoRefresh
  appStore.refreshInterval = settings.refreshInterval
})
</script>

<style scoped>
.settings-page {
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

@media (max-width: 768px) {
  .settings-page {
    padding: 16px;
  }

  .page-header {
    padding: 16px;
  }
}
</style>
