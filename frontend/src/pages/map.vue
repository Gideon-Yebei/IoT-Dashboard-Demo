<template>
  <div class="map-page">
    <!-- Page Header -->
    <div class="page-header mb-4">
      <v-row align="center">
        <v-col cols="12" md="6">
          <h1 class="text-h4 font-weight-bold">Enhanced Device Map</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Interactive satellite map with real-time IoT device monitoring and precise location tracking
          </p>
        </v-col>
        <v-col class="text-md-right" cols="12" md="6">
          <div class="d-flex align-center justify-md-end flex-wrap ga-2">
            <v-btn :loading="loading" prepend-icon="mdi-refresh" variant="outlined" @click="refreshDevices">
              Refresh
            </v-btn>
            <v-btn
              :prepend-icon="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
              :variant="isFullscreen ? 'elevated' : 'outlined'"
              @click="toggleFullscreen"
            >
              {{ isFullscreen ? 'Exit Fullscreen' : 'Fullscreen' }}
            </v-btn>
          </div>
        </v-col>
      </v-row>
    </div>

    <!-- Filters and Controls -->
    <v-card class="mb-4" variant="outlined">
      <v-card-text class="pa-4">
        <v-row align="center">
          <v-col cols="12" md="3" sm="6">
            <v-text-field
              v-model="searchQuery"
              clearable
              density="compact"
              hide-details
              label="Search devices..."
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="2" sm="6">
            <v-select
              v-model="statusFilter"
              density="compact"
              hide-details
              :items="statusFilterOptions"
              label="Status"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="2" sm="6">
            <v-select
              v-model="mapView"
              density="compact"
              hide-details
              :items="mapViewOptions"
              label="Map View"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="2" sm="6">
            <v-btn
              block
              :disabled="!selectedDevice"
              prepend-icon="mdi-target"
              variant="outlined"
              @click="clearSelection"
            >
              Clear Selection
            </v-btn>
          </v-col>
          <v-col cols="12" md="3">
            <div class="d-flex align-center justify-space-between">
              <div class="text-caption">
                <v-icon class="mr-1" color="success" icon="mdi-circle" size="12" />
                {{ onlineDevices.length }} Online
              </div>
              <div class="text-caption">
                <v-icon class="mr-1" color="error" icon="mdi-circle" size="12" />
                {{ offlineDevices.length }} Offline
              </div>
              <div class="text-caption">
                <v-icon class="mr-1" color="warning" icon="mdi-alert-circle" size="12" />
                {{ alertDevices.length }} Alerts
              </div>
            </div>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Main Map Section -->
    <v-row>
      <v-col cols="12" :lg="selectedDevice ? 8 : 12">
        <v-card class="map-card" :class="{ 'fullscreen': isFullscreen }" variant="outlined">
          <v-card-title class="d-flex align-center justify-space-between pa-3">
            <span>Global Device Map</span>
            <div class="d-flex align-center ga-2">
              <v-chip v-if="filteredDevices.length !== appStore.devices.length" color="primary" size="small">
                {{ filteredDevices.length }} of {{ appStore.devices.length }} devices
              </v-chip>
              <v-btn icon="mdi-cog" size="small" variant="text" @click="showMapSettings = true" />
            </div>
          </v-card-title>
          <v-divider />
          <v-card-text class="pa-0">
            <DeviceMap
              :devices="filteredDevices"
              :height="mapHeight"
              :selected-device="selectedDevice"
              :show-controls="true"
              @device-details="handleDeviceDetails"
              @device-selected="handleDeviceSelected"
            />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Device Details Sidebar -->
      <v-col v-if="selectedDevice && !isFullscreen" cols="12" lg="4">
        <v-card class="h-100" variant="outlined">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Device Details</span>
            <v-btn icon="mdi-close" size="small" variant="text" @click="clearSelection" />
          </v-card-title>
          <v-divider />
          <v-card-text v-if="selectedDeviceData" class="pa-4">
            <!-- Device Header -->
            <div class="mb-4">
              <div class="d-flex align-center mb-2">
                <v-avatar class="mr-3" :color="selectedDeviceData.status === 'online' ? 'success' : 'error'" size="40">
                  <v-icon
                    color="white"
                    :icon="selectedDeviceData.status === 'online' ? 'mdi-wifi' : 'mdi-wifi-off'"
                  />
                </v-avatar>
                <div>
                  <h3 class="text-h6 font-weight-bold">{{ selectedDeviceData.name }}</h3>
                  <p class="text-body-2 text-medium-emphasis mb-0">{{ selectedDeviceData.location.name }}</p>
                </div>
              </div>

              <v-chip class="mr-2" :color="selectedDeviceData.status === 'online' ? 'success' : 'error'" size="small">
                {{ selectedDeviceData.status.toUpperCase() }}
              </v-chip>

              <v-chip :color="getBatteryColor(selectedDeviceData.batteryLevel)" size="small" variant="outlined">
                🔋 {{ selectedDeviceData.batteryLevel }}%
              </v-chip>
            </div>

            <!-- Current Sensor Readings -->
            <div v-if="selectedSensorData" class="mb-4">
              <h4 class="text-subtitle-1 font-weight-bold mb-3">Current Readings</h4>
              <v-row dense>
                <v-col cols="6">
                  <div class="sensor-reading">
                    <div
                      class="text-h6 font-weight-bold"
                      :class="getAQIColor(selectedSensorData.measurements.aqi) + '--text'"
                    >
                      {{ Math.round(selectedSensorData.measurements.aqi) }}
                    </div>
                    <div class="text-caption text-medium-emphasis">AQI</div>
                  </div>
                </v-col>
                <v-col cols="6">
                  <div class="sensor-reading">
                    <div class="text-h6 font-weight-bold">
                      {{ Math.round(selectedSensorData.measurements.pm25) }}
                    </div>
                    <div class="text-caption text-medium-emphasis">PM2.5 μg/m³</div>
                  </div>
                </v-col>
                <v-col cols="6">
                  <div class="sensor-reading">
                    <div class="text-h6 font-weight-bold">
                      {{ Math.round(selectedSensorData.measurements.temperature) }}°C
                    </div>
                    <div class="text-caption text-medium-emphasis">Temperature</div>
                  </div>
                </v-col>
                <v-col cols="6">
                  <div class="sensor-reading">
                    <div class="text-h6 font-weight-bold">
                      {{ Math.round(selectedSensorData.measurements.humidity) }}%
                    </div>
                    <div class="text-caption text-medium-emphasis">Humidity</div>
                  </div>
                </v-col>
              </v-row>
            </div>

            <!-- Device Information -->
            <div class="mb-4">
              <h4 class="text-subtitle-1 font-weight-bold mb-3">Device Information</h4>
              <v-list class="border rounded" density="compact">
                <v-list-item>
                  <v-list-item-title>Device ID</v-list-item-title>
                  <v-list-item-subtitle>{{ selectedDeviceData.id }}</v-list-item-subtitle>
                </v-list-item>
                <v-divider />
                <v-list-item>
                  <v-list-item-title>Location</v-list-item-title>
                  <v-list-item-subtitle>{{ selectedDeviceData.location.name }}</v-list-item-subtitle>
                </v-list-item>
                <v-divider />
                <v-list-item>
                  <v-list-item-title>Coordinates</v-list-item-title>
                  <v-list-item-subtitle>
                    {{ selectedDeviceData.location.coordinates.lat.toFixed(6) }},
                    {{ selectedDeviceData.location.coordinates.lng.toFixed(6) }}
                  </v-list-item-subtitle>
                </v-list-item>
                <v-divider />
                <v-list-item>
                  <v-list-item-title>Last Seen</v-list-item-title>
                  <v-list-item-subtitle>{{ formatLastSeen(selectedDeviceData.lastSeen) }}</v-list-item-subtitle>
                </v-list-item>
              </v-list>
            </div>

            <!-- Quick Actions -->
            <div class="mb-4">
              <h4 class="text-subtitle-1 font-weight-bold mb-3">Quick Actions</h4>
              <v-row dense>
                <v-col cols="12">
                  <v-btn block prepend-icon="mdi-chart-line" variant="outlined" @click="viewDeviceAnalytics">
                    View Analytics
                  </v-btn>
                </v-col>
                <v-col cols="6">
                  <v-btn
                    block
                    prepend-icon="mdi-cog"
                    size="small"
                    variant="outlined"
                    @click="configureDevice"
                  >
                    Configure
                  </v-btn>
                </v-col>
                <v-col cols="6">
                  <v-btn
                    block
                    prepend-icon="mdi-download"
                    size="small"
                    variant="outlined"
                    @click="exportDeviceData"
                  >
                    Export Data
                  </v-btn>
                </v-col>
              </v-row>
            </div>

            <!-- Satellite View -->
            <div>
              <h4 class="text-subtitle-1 font-weight-bold mb-3">Satellite View</h4>
              <div class="satellite-view-container">
                <div ref="satelliteView" class="satellite-view-map" />
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Device Table -->
    <v-card v-if="!isFullscreen" class="mt-4" variant="outlined">
      <v-card-title>Device List</v-card-title>
      <v-divider />
      <v-data-table
        class="device-table"
        :headers="deviceHeaders"
        hover
        :items="filteredDevices"
        :loading="loading"
        @click:row="handleRowClick"
      >
        <template #item.name="{ item }">
          <div class="d-flex align-center">
            <v-avatar class="mr-2" :color="item.status === 'online' ? 'success' : 'error'" size="20">
              <v-icon color="white" :icon="item.status === 'online' ? 'mdi-wifi' : 'mdi-wifi-off'" size="12" />
            </v-avatar>
            <span class="font-weight-medium">{{ item.name }}</span>
          </div>
        </template>

        <template #item.status="{ item }">
          <v-chip :color="item.status === 'online' ? 'success' : 'error'" size="small">
            {{ item.status }}
          </v-chip>
        </template>

        <template #item.batteryLevel="{ item }">
          <div class="d-flex align-center">
            <v-progress-linear
              class="mr-2"
              :color="getBatteryColor(item.batteryLevel)"
              height="6"
              :model-value="item.batteryLevel"
              rounded
              style="width: 60px;"
            />
            <span class="text-caption">{{ item.batteryLevel }}%</span>
          </div>
        </template>

        <template #item.measurements="{ item }">
          <div v-if="getSensorData(item.id)" class="d-flex flex-column">
            <div class="text-caption">
              <span class="font-weight-bold" :class="getAQIColor(getSensorData(item.id).measurements.aqi) + '--text'">
                AQI: {{ Math.round(getSensorData(item.id).measurements.aqi) }}
              </span>
            </div>
            <div class="text-caption text-medium-emphasis">
              PM2.5: {{ Math.round(getSensorData(item.id).measurements.pm25) }} μg/m³
            </div>
          </div>
          <span v-else class="text-caption text-medium-emphasis">No data</span>
        </template>

        <template #item.lastSeen="{ item }">
          <span class="text-caption">{{ formatLastSeen(item.lastSeen) }}</span>
        </template>

        <template #item.actions="{ item }">
          <v-btn
            icon="mdi-map-marker"
            size="small"
            title="Focus on map"
            variant="text"
            @click.stop="focusOnDevice(item.id)"
          />
          <v-btn
            icon="mdi-information"
            size="small"
            title="View details"
            variant="text"
            @click.stop="selectDevice(item.id)"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Map Settings Dialog -->
    <v-dialog v-model="showMapSettings" max-width="500">
      <v-card>
        <v-card-title>Map Settings</v-card-title>
        <v-divider />
        <v-card-text class="pa-4">
          <v-row>
            <v-col cols="12">
              <v-switch hide-details label="Show device labels" />
            </v-col>
            <v-col cols="12">
              <v-switch hide-details label="Show grid overlay" />
            </v-col>
            <v-col cols="12">
              <v-switch hide-details label="Auto-refresh devices" />
            </v-col>
            <v-col cols="12">
              <v-slider
                hide-details
                label="Refresh interval (seconds)"
                max="60"
                min="5"
                step="5"
                thumb-label
              />
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="showMapSettings = false">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" @click="showMapSettings = false">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import DeviceMap from '~/components/DeviceMap.vue'
  import { useAppStore } from '~/stores/app'

  const router = useRouter()
  const appStore = useAppStore()

  // Reactive data
  const loading = ref(false)
  const searchQuery = ref('')
  const statusFilter = ref('')
  const mapView = ref('world')
  const isFullscreen = ref(false)
  const selectedDevice = ref('')
  const selectedDeviceData = ref<any>(null)
  const showMapSettings = ref(false)

  // Options
  const mapViewOptions = [
    { title: 'World View', value: 'world' },
    { title: 'Regional View', value: 'regional' },
    { title: 'Local View', value: 'local' },
  ]

  const statusFilterOptions = [
    { title: 'All', value: '' },
    { title: 'Online', value: 'online' },
    { title: 'Offline', value: 'offline' },
  ]

  const deviceHeaders = [
    { title: 'Device Name', key: 'name', sortable: true },
    { title: 'Location', key: 'location.name', sortable: true },
    { title: 'Status', key: 'status', sortable: true },
    { title: 'Battery', key: 'batteryLevel', sortable: true },
    { title: 'Measurements', key: 'measurements', sortable: false },
    { title: 'Last Seen', key: 'lastSeen', sortable: true },
    { title: 'Actions', key: 'actions', sortable: false },
  ]

  // Computed properties
  const mapHeight = computed(() => isFullscreen.value ? window.innerHeight - 100 : 500)

  const onlineDevices = computed(() => appStore.devices.filter(d => d.status === 'online'))
  const offlineDevices = computed(() => appStore.devices.filter(d => d.status === 'offline'))
  const alertDevices = computed(() => {
    return appStore.devices.filter(device => {
      const sensorData = appStore.sensorData.get(device.id)
      return sensorData && sensorData.measurements.aqi > 100
    })
  })

  const averageBattery = computed(() => {
    if (appStore.devices.length === 0) return 0
    const total = appStore.devices.reduce((sum, device) => sum + device.batteryLevel, 0)
    return Math.round(total / appStore.devices.length)
  })

  const selectedSensorData = computed(() => {
    return selectedDevice.value ? appStore.sensorData.get(selectedDevice.value) : null
  })

  const filteredDevices = computed(() => {
    let filtered = [...appStore.devices]

    // Filter by search query
    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      filtered = filtered.filter(device =>
        device.name.toLowerCase().includes(query)
        || device.location.name.toLowerCase().includes(query)
        || device.id.toLowerCase().includes(query),
      )
    }

    // Filter by status
    if (statusFilter.value) {
      filtered = filtered.filter(device => device.status === statusFilter.value)
    }

    return filtered
  })

  // Methods
  const refreshDevices = async () => {
    loading.value = true
    try {
      await appStore.refreshData()
    } catch (error) {
      console.error('Failed to refresh devices:', error)
    } finally {
      loading.value = false
    }
  }

  const toggleFullscreen = () => {
    isFullscreen.value = !isFullscreen.value
  }

  const handleDeviceSelected = (deviceId: string) => {
    selectedDevice.value = deviceId
    selectedDeviceData.value = appStore.devices.find(d => d.id === deviceId) || null
  }

  const handleDeviceDetails = (device: any) => {
    selectedDevice.value = device.id
    selectedDeviceData.value = device
  }

  const selectDevice = (deviceId: string) => {
    selectedDevice.value = deviceId
    selectedDeviceData.value = appStore.devices.find(d => d.id === deviceId) || null
  }

  const clearSelection = () => {
    selectedDevice.value = ''
    selectedDeviceData.value = null
  }

  const focusOnDevice = (deviceId: string) => {
    selectedDevice.value = deviceId
    selectedDeviceData.value = appStore.devices.find(d => d.id === deviceId) || null
    // Scroll to map if needed
    const mapCard = document.querySelector('.map-card')
    if (mapCard) {
      mapCard.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleRowClick = (_event: any, { item }: any) => {
    selectDevice(item.id)
  }

  const getBatteryColor = (level: number) => {
    if (level > 60) return 'success'
    if (level > 30) return 'warning'
    return 'error'
  }

  const getAQIColor = (aqi: number) => {
    if (aqi <= 50) return 'success'
    if (aqi <= 100) return 'warning'
    if (aqi <= 150) return 'orange'
    return 'error'
  }

  const getSensorData = (deviceId: string) => {
    return appStore.sensorData.get(deviceId)
  }

  const formatLastSeen = (lastSeen: string) => {
    const date = new Date(lastSeen)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMinutes = Math.floor(diffMs / (1000 * 60))

    if (diffMinutes < 1) return 'Just now'
    if (diffMinutes < 60) return `${diffMinutes}m ago`

    const diffHours = Math.floor(diffMinutes / 60)
    if (diffHours < 24) return `${diffHours}h ago`

    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays}d ago`
  }

  const viewDeviceAnalytics = () => {
    if (selectedDevice.value) {
      router.push(`/analytics?device=${selectedDevice.value}`)
    }
  }

  const configureDevice = () => {
    console.log('Configure device:', selectedDevice.value)
    // Implement device configuration
  }

  const exportDeviceData = () => {
    console.log('Export device data:', selectedDevice.value)
    // Implement data export
  }

  // Lifecycle
  onMounted(() => {
    refreshDevices()
  })
</script>

<style scoped>
  .map-page {
    padding: 24px;
  }

  .page-header {
    margin-bottom: 24px;
  }

  .map-card.fullscreen {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1000;
    border-radius: 0;
  }

  .sensor-reading {
    text-align: center;
    padding: 8px;
    background: rgba(var(--v-theme-surface-variant), 0.5);
    border-radius: 8px;
  }

  .rotating {
    animation: rotate 2s linear infinite;
  }

  @keyframes rotate {
    from {
      transform: rotate(0deg);
    }

    to {
      transform: rotate(360deg);
    }
  }

  .border {
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  }

  .satellite-view-container {
    height: 200px;
    width: 100%;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    background: #1a1a2e;
  }

  .satellite-view-map {
    width: 100%;
    height: 100%;
  }

  /* Responsive design */
  @media (max-width: 768px) {
    .map-page {
      padding: 16px;
    }

    .page-header {
      margin-bottom: 16px;
    }
  }
</style>
