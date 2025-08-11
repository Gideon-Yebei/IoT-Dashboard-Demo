<template>
  <div class="enhanced-devices-page">
    <!-- Enhanced Page Header -->
    <div class="page-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2 text-gradient">Device Management</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Monitor and manage your IoT device network • {{ appStore.devices.length }} devices total
          </p>
        </div>

        <div class="d-flex align-center ga-3">
          <v-btn color="primary" prepend-icon="mdi-plus" @click="addDeviceDialog = true">
            Add Device
          </v-btn>

          <v-menu>
            <template v-slot:activator="{ props }">
              <v-btn v-bind="props" icon="mdi-dots-vertical" variant="text" />
            </template>
            <v-list>
              <v-list-item @click="bulkActions = true" prepend-icon="mdi-selection-multiple">
                <v-list-item-title>Bulk Actions</v-list-item-title>
              </v-list-item>
              <v-list-item @click="exportDevices" prepend-icon="mdi-download">
                <v-list-item-title>Export Data</v-list-item-title>
              </v-list-item>
              <v-list-item @click="refreshDevices" prepend-icon="mdi-refresh">
                <v-list-item-title>Refresh</v-list-item-title>
              </v-list-item>
            </v-list>
          </v-menu>
        </div>
      </div>
    </div>

    <!-- Enhanced Device Summary Cards -->
    <v-row class="mb-6">
      <v-col cols="12" md="3" sm="6">
        <v-card class="summary-card" color="success" variant="tonal">
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold text-success">
                  {{ appStore.onlineDevices.length }}
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  Online Devices
                </div>
                <div class="text-caption text-medium-emphasis mt-1">
                  {{ Math.round((appStore.onlineDevices.length / appStore.devices.length) * 100) }}% of total
                </div>
              </div>
              <div class="summary-icon">
                <v-icon icon="mdi-wifi" size="48" color="success" />
                <div class="pulse-ring success"></div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="summary-card" color="error" variant="tonal">
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold text-error">
                  {{ appStore.offlineDevices.length }}
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  Offline Devices
                </div>
                <div class="text-caption text-medium-emphasis mt-1">
                  {{ Math.round((appStore.offlineDevices.length / appStore.devices.length) * 100) }}% of total
                </div>
              </div>
              <div class="summary-icon">
                <v-icon icon="mdi-wifi-off" size="48" color="error" />
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="summary-card" color="warning" variant="tonal">
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold text-warning">
                  {{ lowBatteryDevices.length }}
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  Low Battery
                </div>
                <div class="text-caption text-medium-emphasis mt-1">
                  Below 30% charge
                </div>
              </div>
              <div class="summary-icon">
                <v-icon icon="mdi-battery-low" size="48" color="warning" />
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="summary-card" color="info" variant="tonal">
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold text-info">
                  {{ averageBattery }}%
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  Avg Battery
                </div>
                <div class="text-caption text-medium-emphasis mt-1">
                  Across all devices
                </div>
              </div>
              <div class="summary-icon">
                <v-icon icon="mdi-battery" size="48" color="info" />
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Advanced Filters and Search -->
    <v-card class="mb-6" variant="outlined">
      <v-card-text>
        <v-row align="center">
          <v-col cols="12" md="4">
            <v-text-field
              v-model="searchQuery"
              density="compact"
              hide-details
              placeholder="Search devices..."
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-select
              v-model="selectedStatus"
              density="compact"
              hide-details
              :items="statusOptions"
              label="Status"
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-select
              v-model="selectedLocation"
              density="compact"
              hide-details
              :items="locationOptions"
              label="Location"
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-select
              v-model="selectedType"
              density="compact"
              hide-details
              :items="typeOptions"
              label="Type"
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="2">
            <div class="d-flex align-center ga-2">
              <v-btn-toggle v-model="viewMode" mandatory variant="outlined" density="compact">
                <v-btn value="grid" icon="mdi-view-grid" />
                <v-btn value="list" icon="mdi-view-list" />
                <v-btn value="map" icon="mdi-map" />
              </v-btn-toggle>
            </div>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Grid View -->
    <template v-if="viewMode === 'grid'">
      <v-row>
        <v-col
          v-for="device in filteredDevices"
          :key="device.id"
          cols="12"
          lg="4"
          md="6"
          sm="6"
        >
          <v-card
            class="device-card widget-container interactive"
            :class="{
              'device-selected': device.id === appStore.selectedDevice,
              'device-offline': device.status === 'offline',
              'device-low-battery': device.batteryLevel <= 30
            }"
            @click="selectDevice(device)"
          >
            <v-card-text class="pa-0">
              <!-- Device Header -->
              <div class="device-header pa-4">
                <div class="d-flex align-center justify-space-between">
                  <div class="d-flex align-center">
                    <v-avatar
                      size="48"
                      :color="getDeviceStatusColor(device.status)"
                      variant="tonal"
                    >
                      <v-icon :icon="getDeviceIcon(device.type)" size="24" />
                    </v-avatar>
                    <div class="ml-3">
                      <div class="text-h6 font-weight-bold">{{ device.name }}</div>
                      <div class="text-caption text-medium-emphasis">{{ device.type | capitalize }}</div>
                    </div>
                  </div>

                  <v-menu>
                    <template v-slot:activator="{ props }">
                      <v-btn v-bind="props" icon="mdi-dots-vertical" size="small" variant="text" @click.stop />
                    </template>
                    <v-list>
                      <v-list-item @click="viewDeviceDetails(device)" prepend-icon="mdi-eye">
                        <v-list-item-title>View Details</v-list-item-title>
                      </v-list-item>
                      <v-list-item @click="configureDevice(device)" prepend-icon="mdi-cog">
                        <v-list-item-title>Configure</v-list-item-title>
                      </v-list-item>
                      <v-list-item @click="restartDevice(device)" prepend-icon="mdi-restart">
                        <v-list-item-title>Restart</v-list-item-title>
                      </v-list-item>
                      <v-divider />
                      <v-list-item @click="removeDevice(device)" prepend-icon="mdi-delete" class="text-error">
                        <v-list-item-title>Remove</v-list-item-title>
                      </v-list-item>
                    </v-list>
                  </v-menu>
                </div>
              </div>

              <!-- Device Status Bar -->
              <div class="device-status-bar pa-4 pt-0">
                <v-row dense>
                  <v-col cols="6">
                    <div class="status-item">
                      <v-icon :icon="device.status === 'online' ? 'mdi-wifi' : 'mdi-wifi-off'"
                              :color="device.status === 'online' ? 'success' : 'error'" size="16" class="me-1" />
                      <span class="text-caption">{{ device.status | capitalize }}</span>
                    </div>
                  </v-col>
                  <v-col cols="6">
                    <div class="status-item">
                      <v-icon icon="mdi-map-marker" color="primary" size="16" class="me-1" />
                      <span class="text-caption">{{ device.location.name }}</span>
                    </div>
                  </v-col>
                </v-row>
              </div>

              <!-- Device Metrics -->
              <div class="device-metrics pa-4 pt-0">
                <div v-if="getSensorData(device.id)" class="metrics-grid">
                  <div class="metric-item">
                    <div class="metric-value">{{ Math.round(getSensorData(device.id)?.measurements.aqi || 0) }}</div>
                    <div class="metric-label">AQI</div>
                  </div>
                  <div class="metric-item">
                    <div class="metric-value">{{ Math.round(getSensorData(device.id)?.measurements.temperature || 0) }}°</div>
                    <div class="metric-label">Temp</div>
                  </div>
                  <div class="metric-item">
                    <div class="metric-value">{{ Math.round(getSensorData(device.id)?.measurements.humidity || 0) }}%</div>
                    <div class="metric-label">Humidity</div>
                  </div>
                  <div class="metric-item">
                    <div class="metric-value">{{ device.batteryLevel }}%</div>
                    <div class="metric-label">Battery</div>
                  </div>
                </div>
              </div>

              <!-- Battery Indicator -->
              <div class="battery-indicator">
                <v-progress-linear
                  :model-value="device.batteryLevel"
                  :color="getBatteryColor(device.batteryLevel)"
                  height="4"
                />
              </div>
            </v-card-text>

            <!-- Device Selection Indicator -->
            <div v-if="device.id === appStore.selectedDevice" class="selection-indicator"></div>
          </v-card>
        </v-col>
      </v-row>
    </template>

    <!-- List View -->
    <template v-if="viewMode === 'list'">
      <v-card variant="elevated">
        <v-data-table
          :headers="tableHeaders"
          :items="filteredDevices"
          :items-per-page="25"
          class="device-table"
          @click:row="handleRowClick"
        >
          <template #item.name="{ item }">
            <div class="d-flex align-center">
              <v-avatar size="32" :color="getDeviceStatusColor(item.status)" variant="tonal" class="me-3">
                <v-icon :icon="getDeviceIcon(item.type)" size="16" />
              </v-avatar>
              <div>
                <div class="font-weight-medium">{{ item.name }}</div>
                <div class="text-caption text-medium-emphasis">{{ item.type }}</div>
              </div>
            </div>
          </template>

          <template #item.status="{ item }">
            <v-chip
              size="small"
              :color="getDeviceStatusColor(item.status)"
              variant="flat"
            >
              <v-icon :icon="item.status === 'online' ? 'mdi-wifi' : 'mdi-wifi-off'" size="16" start />
              {{ item.status }}
            </v-chip>
          </template>

          <template #item.battery="{ item }">
            <div class="d-flex align-center">
              <v-progress-circular
                :model-value="item.batteryLevel"
                size="24"
                width="3"
                :color="getBatteryColor(item.batteryLevel)"
                class="me-2"
              />
              <span>{{ item.batteryLevel }}%</span>
            </div>
          </template>

          <template #item.metrics="{ item }">
            <div v-if="getSensorData(item.id)" class="metrics-compact">
              <v-chip size="x-small" class="me-1" :color="getAQIColor(getSensorData(item.id)?.measurements.aqi || 0)">
                AQI: {{ Math.round(getSensorData(item.id)?.measurements.aqi || 0) }}
              </v-chip>
              <v-chip size="x-small" class="me-1" color="orange">
                {{ Math.round(getSensorData(item.id)?.measurements.temperature || 0) }}°C
              </v-chip>
            </div>
          </template>

          <template #item.lastSeen="{ item }">
            <div class="text-caption">
              {{ formatLastSeen(item.lastSeen) }}
            </div>
          </template>

          <template #item.actions="{ item }">
            <div class="d-flex align-center ga-1">
              <v-btn icon="mdi-eye" size="small" variant="text" @click.stop="viewDeviceDetails(item)" />
              <v-btn icon="mdi-cog" size="small" variant="text" @click.stop="configureDevice(item)" />
              <v-btn icon="mdi-delete" size="small" variant="text" color="error" @click.stop="removeDevice(item)" />
            </div>
          </template>
        </v-data-table>
      </v-card>
    </template>

    <!-- Map View -->
    <template v-if="viewMode === 'map'">
      <v-card class="map-container" style="height: 600px;" variant="elevated">
        <v-card-text class="pa-0 h-100">
          <DeviceMap
            :devices="filteredDevices"
            :height="600"
            :selected-device="appStore.selectedDevice"
            @device-selected="selectDevice"
          />
        </v-card-text>
      </v-card>
    </template>

    <!-- Device Details Dialog -->
    <v-dialog v-model="detailsDialog" max-width="900px" scrollable>
      <v-card v-if="selectedDeviceDetails">
        <v-card-title class="d-flex align-center">
          <v-avatar size="48" :color="getDeviceStatusColor(selectedDeviceDetails.status)" variant="tonal" class="me-3">
            <v-icon :icon="getDeviceIcon(selectedDeviceDetails.type)" size="24" />
          </v-avatar>
          <div>
            <div class="text-h6">{{ selectedDeviceDetails.name }}</div>
            <div class="text-caption text-medium-emphasis">{{ selectedDeviceDetails.id }}</div>
          </div>
          <v-spacer />
          <v-btn icon="mdi-close" variant="text" @click="detailsDialog = false" />
        </v-card-title>

        <v-card-text>
          <v-row>
            <v-col cols="12" md="6">
              <h4 class="text-h6 mb-3">Device Information</h4>
              <v-list>
                <v-list-item>
                  <v-list-item-title>Status</v-list-item-title>
                  <template #append>
                    <v-chip :color="getDeviceStatusColor(selectedDeviceDetails.status)" size="small">
                      {{ selectedDeviceDetails.status }}
                    </v-chip>
                  </template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Type</v-list-item-title>
                  <template #append>{{ selectedDeviceDetails.type }}</template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Location</v-list-item-title>
                  <template #append>{{ selectedDeviceDetails.location.name }}</template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Battery Level</v-list-item-title>
                  <template #append>
                    <div class="d-flex align-center">
                      <v-progress-circular
                        :model-value="selectedDeviceDetails.batteryLevel"
                        size="24"
                        width="3"
                        :color="getBatteryColor(selectedDeviceDetails.batteryLevel)"
                        class="me-2"
                      />
                      {{ selectedDeviceDetails.batteryLevel }}%
                    </div>
                  </template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Last Seen</v-list-item-title>
                  <template #append>{{ formatLastSeen(selectedDeviceDetails.lastSeen) }}</template>
                </v-list-item>
              </v-list>
            </v-col>

            <v-col cols="12" md="6">
              <h4 class="text-h6 mb-3">Current Readings</h4>
              <div v-if="getSensorData(selectedDeviceDetails.id)" class="readings-grid">
                <div class="reading-card">
                  <div class="reading-value">{{ Math.round(getSensorData(selectedDeviceDetails.id)?.measurements.aqi || 0) }}</div>
                  <div class="reading-label">AQI</div>
                </div>
                <div class="reading-card">
                  <div class="reading-value">{{ Math.round(getSensorData(selectedDeviceDetails.id)?.measurements.pm25 || 0) }}</div>
                  <div class="reading-label">PM2.5</div>
                </div>
                <div class="reading-card">
                  <div class="reading-value">{{ Math.round(getSensorData(selectedDeviceDetails.id)?.measurements.temperature || 0) }}°C</div>
                  <div class="reading-label">Temperature</div>
                </div>
                <div class="reading-card">
                  <div class="reading-value">{{ Math.round(getSensorData(selectedDeviceDetails.id)?.measurements.humidity || 0) }}%</div>
                  <div class="reading-label">Humidity</div>
                </div>
              </div>
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions>
          <v-btn color="primary" prepend-icon="mdi-chart-line" @click="viewAnalytics">
            View Analytics
          </v-btn>
          <v-btn color="secondary" prepend-icon="mdi-cog" @click="configureDevice(selectedDeviceDetails)">
            Configure
          </v-btn>
          <v-spacer />
          <v-btn variant="text" @click="detailsDialog = false">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Add Device Dialog -->
    <v-dialog v-model="addDeviceDialog" max-width="600px">
      <v-card>
        <v-card-title>Add New Device</v-card-title>
        <v-card-text>
          <v-form ref="addDeviceForm">
            <v-row>
              <v-col cols="12">
                <v-text-field
                  v-model="newDevice.name"
                  label="Device Name"
                  required
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-select
                  v-model="newDevice.type"
                  :items="deviceTypes"
                  label="Device Type"
                  required
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="newDevice.location"
                  label="Location"
                  required
                  variant="outlined"
                />
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="addDeviceDialog = false">Cancel</v-btn>
          <v-btn color="primary" @click="addDevice">Add Device</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import DeviceMap from '~/components/DeviceMap.vue'
import { useAppStore } from '~/stores/app'
import type { Device } from '~/stores/app'

const router = useRouter()
const appStore = useAppStore()

// Reactive data
const loading = ref(false)
const searchQuery = ref('')
const selectedStatus = ref('')
const selectedLocation = ref('')
const selectedType = ref('')
const viewMode = ref('grid')
const detailsDialog = ref(false)
const addDeviceDialog = ref(false)
const bulkActions = ref(false)
const selectedDeviceDetails = ref<Device | null>(null)

const newDevice = ref({
  name: '',
  type: '',
  location: ''
})

// Options
const statusOptions = [
  { title: 'Online', value: 'online' },
  { title: 'Offline', value: 'offline' }
]

const typeOptions = [
  { title: 'Sensor', value: 'sensor' },
  { title: 'Gateway', value: 'gateway' },
  { title: 'Actuator', value: 'actuator' },
  { title: 'Camera', value: 'camera' }
]

const deviceTypes = [
  'sensor',
  'gateway',
  'actuator',
  'camera'
]

const locationOptions = computed(() => {
  const locations = [...new Set(appStore.devices.map(d => d.location.name))]
  return locations.map(location => ({ title: location, value: location }))
})

const tableHeaders = [
  { title: 'Device', key: 'name', sortable: true },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Type', key: 'type', sortable: true },
  { title: 'Location', key: 'location.name', sortable: true },
  { title: 'Battery', key: 'battery', sortable: false },
  { title: 'Metrics', key: 'metrics', sortable: false },
  { title: 'Last Seen', key: 'lastSeen', sortable: true },
  { title: 'Actions', key: 'actions', sortable: false }
]

// Computed properties
const lowBatteryDevices = computed(() =>
  appStore.devices.filter(device => device.batteryLevel <= 30)
)

const averageBattery = computed(() => {
  if (appStore.devices.length === 0) return 0
  const total = appStore.devices.reduce((sum, device) => sum + device.batteryLevel, 0)
  return Math.round(total / appStore.devices.length)
})

const filteredDevices = computed(() => {
  let devices = [...appStore.devices]

  // Search filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    devices = devices.filter(device =>
      device.name.toLowerCase().includes(query) ||
      device.location.name.toLowerCase().includes(query) ||
      device.type.toLowerCase().includes(query)
    )
  }

  // Status filter
  if (selectedStatus.value) {
    devices = devices.filter(device => device.status === selectedStatus.value)
  }

  // Location filter
  if (selectedLocation.value) {
    devices = devices.filter(device => device.location.name === selectedLocation.value)
  }

  // Type filter
  if (selectedType.value) {
    devices = devices.filter(device => device.type === selectedType.value)
  }

  return devices
})

// Methods
const refreshDevices = async () => {
  loading.value = true
  try {
    await appStore.loadInitialData()
  } finally {
    loading.value = false
  }
}

const selectDevice = (device: Device | string) => {
  const deviceId = typeof device === 'string' ? device : device.id
  appStore.selectDevice(deviceId)
}

const viewDeviceDetails = (device: Device) => {
  selectedDeviceDetails.value = device
  detailsDialog.value = true
}

const getSensorData = (deviceId: string) => {
  return appStore.sensorData.get(deviceId)
}

const getDeviceStatusColor = (status: string) => {
  switch (status) {
    case 'online': return 'success'
    case 'offline': return 'error'
    default: return 'grey'
  }
}

const getDeviceIcon = (type: string) => {
  const icons = {
    sensor: 'mdi-thermometer',
    gateway: 'mdi-router-wireless',
    actuator: 'mdi-toggle-switch',
    camera: 'mdi-camera'
  }
  return icons[type as keyof typeof icons] || 'mdi-devices'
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

const handleRowClick = (_event: any, { item }: any) => {
  selectDevice(item)
}

const configureDevice = (device: Device) => {
  console.log('Configure device:', device.id)
  // Implement device configuration
}

const restartDevice = (device: Device) => {
  console.log('Restart device:', device.id)
  // Implement device restart
}

const removeDevice = (device: Device) => {
  console.log('Remove device:', device.id)
  // Implement device removal
}

const addDevice = () => {
  console.log('Add device:', newDevice.value)
  // Implement device addition
  addDeviceDialog.value = false
  newDevice.value = { name: '', type: '', location: '' }
}

const exportDevices = () => {
  console.log('Export devices data')
  // Implement data export
}

const viewAnalytics = () => {
  if (selectedDeviceDetails.value) {
    router.push(`/analytics?device=${selectedDeviceDetails.value.id}`)
  }
}
</script>

<style scoped>
.enhanced-devices-page {
  padding: var(--grid-spacing);
  max-width: 1600px;
  margin: 0 auto;
}

.page-header {
  background: var(--gradient-primary);
  border-radius: var(--border-radius-xxl);
  padding: 32px;
  border: 1px solid rgba(var(--v-border-color), 0.2);
  box-shadow: var(--shadow-lg);
}

.summary-card {
  transition: var(--transition-default);
  border-radius: var(--border-radius-lg);
  position: relative;
  overflow: hidden;
}

.summary-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}

.summary-icon {
  position: relative;
}

.pulse-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 60px;
  border-radius: 50%;
  animation: pulse-ring 2s infinite;
}

.pulse-ring.success {
  border: 2px solid rgb(var(--v-theme-success));
}

@keyframes pulse-ring {
  0% {
    transform: translate(-50%, -50%) scale(0.8);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.4);
    opacity: 0;
  }
}

.device-card {
  transition: var(--transition-default);
  border-radius: var(--border-radius-lg);
  position: relative;
  overflow: hidden;
  cursor: pointer;
}

.device-card:hover {
  transform: translateY(-6px) scale(1.02);
  box-shadow: var(--shadow-xl);
}

.device-card.device-selected {
  border: 2px solid rgb(var(--v-theme-primary));
  box-shadow: var(--shadow-glow);
}

.device-card.device-offline {
  opacity: 0.7;
}

.device-card.device-low-battery .battery-indicator {
  background: rgb(var(--v-theme-warning));
}

.device-header {
  border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
}

.status-item {
  display: flex;
  align-items: center;
  font-size: 0.75rem;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.metric-item {
  text-align: center;
  padding: 8px;
  background: rgba(var(--v-theme-surface), 0.5);
  border-radius: var(--border-radius-sm);
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

.metric-value {
  font-weight: 600;
  font-size: 0.875rem;
  color: rgb(var(--v-theme-on-surface));
}

.metric-label {
  font-size: 0.625rem;
  color: rgb(var(--v-theme-on-surface-variant));
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-top: 2px;
}

.battery-indicator {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
}

.selection-indicator {
  position: absolute;
  top: 0;
  right: 0;
  width: 0;
  height: 0;
  border-style: solid;
  border-width: 0 20px 20px 0;
  border-color: transparent rgb(var(--v-theme-primary)) transparent transparent;
}

.selection-indicator::after {
  content: '✓';
  position: absolute;
  top: 2px;
  right: -18px;
  color: white;
  font-size: 10px;
  font-weight: bold;
}

.device-table :deep(.v-data-table__tr) {
  cursor: pointer;
  transition: var(--transition-fast);
}

.device-table :deep(.v-data-table__tr:hover) {
  background: rgba(var(--v-theme-primary), 0.05);
}

.metrics-compact {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.readings-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.reading-card {
  text-align: center;
  padding: 16px;
  background: rgba(var(--v-theme-surface), 0.5);
  border-radius: var(--border-radius-md);
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

.reading-value {
  font-size: 1.5rem;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.reading-label {
  font-size: 0.75rem;
  color: rgb(var(--v-theme-on-surface-variant));
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-top: 4px;
}

.map-container {
  border-radius: var(--border-radius-lg);
}

/* Filters to vue. */
.text-gradient {
  background: linear-gradient(135deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-secondary)));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* Responsive design */
@media (max-width: 768px) {
  .enhanced-devices-page {
    padding: 16px;
  }

  .page-header {
    padding: 24px;
  }

  .metrics-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }

  .readings-grid {
    grid-template-columns: 1fr;
  }
}
</style>
