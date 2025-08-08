<template>
  <div class="devices-page">
    <!-- Page Header -->
    <div class="page-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2">Device Management</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Monitor and manage {{ appStore.devices.length }} IoT devices across your network
          </p>
        </div>

        <div class="d-flex align-center ga-3">
          <v-chip
            :color="appStore.onlineDevices.length === appStore.devices.length ? 'success' : 'warning'"
            size="large"
            variant="tonal"
          >
            <v-icon icon="mdi-wifi" start />
            {{ appStore.onlineDevices.length }}/{{ appStore.devices.length }} Online
          </v-chip>

          <v-btn :loading="loading" prepend-icon="mdi-refresh" variant="outlined" @click="refreshDevices">
            Refresh
          </v-btn>
        </div>
      </div>
    </div>

    <!-- Device Summary Cards -->
    <v-row class="mb-6">
      <v-col cols="12" md="3" sm="6">
        <v-card color="success" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-wifi" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ appStore.onlineDevices.length }}
            </div>
            <div class="text-subtitle-1">Online</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card color="error" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-wifi-off" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ appStore.offlineDevices.length }}
            </div>
            <div class="text-subtitle-1">Offline</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card color="warning" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-battery-low" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ lowBatteryDevices.length }}
            </div>
            <div class="text-subtitle-1">Low Battery</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card color="info" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-average" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ averageBattery }}%
            </div>
            <div class="text-subtitle-1">Avg Battery</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Device Grid/List Toggle and Filters -->
    <v-card class="mb-6" variant="outlined">
      <v-card-text>
        <v-row align="center">
          <v-col cols="12" md="3">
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

          <v-col cols="12" md="3">
            <v-select
              v-model="selectedStatus"
              clearable
              density="compact"
              hide-details
              :items="statusOptions"
              label="Filter by Status"
              variant="outlined"
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-select
              v-model="selectedLocation"
              clearable
              density="compact"
              hide-details
              :items="locationOptions"
              label="Filter by Location"
              variant="outlined"
            />
          </v-col>

          <v-col cols="12" md="3">
            <div class="d-flex justify-end ga-2">
              <v-btn-toggle v-model="viewMode" mandatory>
                <v-btn icon="mdi-view-grid" value="grid" />
                <v-btn icon="mdi-view-list" value="list" />
              </v-btn-toggle>
            </div>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Devices Grid View -->
    <v-row v-if="viewMode === 'grid'">
      <v-col
        v-for="device in filteredDevices"
        :key="device.id"
        cols="12"
        lg="3"
        md="4"
        sm="6"
      >
        <v-card
          class="device-card h-100"
          :class="{ 'device-selected': device.id === appStore.selectedDevice }"
          hover
          @click="selectDevice(device)"
        >
          <v-card-title class="d-flex align-center justify-space-between">
            <span class="text-subtitle-1 font-weight-bold">{{ device.name }}</span>
            <v-chip :color="getDeviceStatusColor(device.status)" size="small" :text="device.status" />
          </v-card-title>

          <v-card-text>
            <div class="mb-4">
              <div class="d-flex align-center mb-2">
                <v-icon class="me-2 text-medium-emphasis" icon="mdi-map-marker" size="16" />
                <span class="text-body-2">{{ device.location.name }}</span>
              </div>

              <div class="d-flex align-center mb-2">
                <v-icon class="me-2 text-medium-emphasis" icon="mdi-clock" size="16" />
                <span class="text-body-2">{{ getRelativeTime(device.lastSeen) }}</span>
              </div>
            </div>

            <!-- Current sensor data -->
            <div v-if="getSensorData(device.id)" class="sensor-data mb-4">
              <v-row dense>
                <v-col cols="6">
                  <div class="text-center">
                    <div
                      class="text-h6 font-weight-bold"
                      :class="getAQIColorClass(getSensorData(device.id).measurements.aqi)"
                    >
                      {{ Math.round(getSensorData(device.id).measurements.aqi) }}
                    </div>
                    <div class="text-caption text-medium-emphasis">AQI</div>
                  </div>
                </v-col>
                <v-col cols="6">
                  <div class="text-center">
                    <div class="text-h6 font-weight-bold">
                      {{ Math.round(getSensorData(device.id).measurements.pm25) }}
                    </div>
                    <div class="text-caption text-medium-emphasis">PM2.5</div>
                  </div>
                </v-col>
                <v-col cols="6">
                  <div class="text-center">
                    <div class="text-h6 font-weight-bold">
                      {{ Math.round(getSensorData(device.id).measurements.temperature) }}°C
                    </div>
                    <div class="text-caption text-medium-emphasis">Temp</div>
                  </div>
                </v-col>
                <v-col cols="6">
                  <div class="text-center">
                    <div class="text-h6 font-weight-bold">
                      {{ Math.round(getSensorData(device.id).measurements.humidity) }}%
                    </div>
                    <div class="text-caption text-medium-emphasis">Humidity</div>
                  </div>
                </v-col>
              </v-row>
            </div>

            <!-- Battery Level -->
            <div class="mb-2">
              <div class="d-flex align-center justify-space-between mb-1">
                <span class="text-caption text-medium-emphasis">Battery</span>
                <span class="text-caption font-weight-bold">{{ device.batteryLevel }}%</span>
              </div>
              <v-progress-linear
                :color="getBatteryColor(device.batteryLevel)"
                height="6"
                :model-value="device.batteryLevel"
                rounded
              />
            </div>
          </v-card-text>

          <v-card-actions>
            <v-btn prepend-icon="mdi-chart-line" size="small" variant="text" @click.stop="viewDetails(device)">
              Details
            </v-btn>
            <v-spacer />
            <v-btn
              :icon="device.id === appStore.selectedDevice ? 'mdi-eye' : 'mdi-eye-outline'"
              size="small"
              variant="text"
              @click.stop="selectDevice(device)"
            />
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <!-- Devices List View -->
    <v-card v-else elevation="2" variant="elevated">
      <v-card-title>Device List</v-card-title>

      <v-list density="compact">
        <v-list-item
          v-for="device in filteredDevices"
          :key="device.id"
          class="device-list-item"
          :class="{ 'device-selected': device.id === appStore.selectedDevice }"
          @click="selectDevice(device)"
        >
          <template #prepend>
            <v-avatar :color="getDeviceStatusColor(device.status)" size="40">
              <v-icon icon="mdi-antenna" size="20" />
            </v-avatar>
          </template>

          <div class="flex-grow-1">
            <div class="d-flex align-center justify-space-between">
              <v-list-item-title class="text-subtitle-1 font-weight-medium">
                {{ device.name }}
              </v-list-item-title>

              <div class="d-flex align-center ga-2">
                <v-chip :color="getDeviceStatusColor(device.status)" size="small" :text="device.status" />
              </div>
            </div>

            <v-list-item-subtitle class="mb-2">
              <v-icon class="me-1" icon="mdi-map-marker" size="14" />
              {{ device.location.name }}
              <span class="ms-3">
                <v-icon class="me-1" icon="mdi-clock" size="14" />
                {{ getRelativeTime(device.lastSeen) }}
              </span>
            </v-list-item-subtitle>

            <!-- Current readings -->
            <div v-if="getSensorData(device.id)" class="d-flex align-center gap-4 mt-2">
              <div class="text-caption">
                <span class="text-medium-emphasis">AQI:</span>
                <span
                  class="font-weight-bold ms-1"
                  :class="getAQIColorClass(getSensorData(device.id).measurements.aqi)"
                >
                  {{ Math.round(getSensorData(device.id).measurements.aqi) }}
                </span>
              </div>
              <div class="text-caption">
                <span class="text-medium-emphasis">PM2.5:</span>
                <span class="font-weight-bold ms-1">{{ Math.round(getSensorData(device.id).measurements.pm25) }}</span>
              </div>
              <div class="text-caption">
                <span class="text-medium-emphasis">Temp:</span>
                <span
                  class="font-weight-bold ms-1"
                >{{ Math.round(getSensorData(device.id).measurements.temperature) }}°C</span>
              </div>
              <div class="text-caption">
                <span class="text-medium-emphasis">Battery:</span>
                <span class="font-weight-bold ms-1" :class="getBatteryColorClass(device.batteryLevel)">
                  {{ device.batteryLevel }}%
                </span>
              </div>
            </div>
          </div>

          <template #append>
            <div class="d-flex align-center ga-2">
              <v-btn icon="mdi-chart-line" size="small" variant="text" @click.stop="viewDetails(device)">
                <v-icon icon="mdi-chart-line" />
                <v-tooltip activator="parent">View Details</v-tooltip>
              </v-btn>

              <v-btn
                :icon="device.id === appStore.selectedDevice ? 'mdi-eye' : 'mdi-eye-outline'"
                size="small"
                variant="text"
                @click.stop="selectDevice(device)"
              >
                <v-icon :icon="device.id === appStore.selectedDevice ? 'mdi-eye' : 'mdi-eye-outline'" />
                <v-tooltip activator="parent">
                  {{ device.id === appStore.selectedDevice ? 'Currently Selected' : 'Select Device' }}
                </v-tooltip>
              </v-btn>
            </div>
          </template>
        </v-list-item>
      </v-list>
    </v-card>

    <!-- Device Details Dialog -->
    <v-dialog v-model="detailsDialog" max-width="800px">
      <v-card v-if="selectedDeviceDetails">
        <v-card-title class="d-flex align-center">
          <v-icon class="me-2" icon="mdi-antenna" />
          {{ selectedDeviceDetails.name }}
        </v-card-title>

        <v-card-text>
          <v-row>
            <v-col cols="12" md="6">
              <div class="text-subtitle-2 text-medium-emphasis mb-2">Device Information</div>
              <v-list density="compact">
                <v-list-item>
                  <v-list-item-title>Device ID</v-list-item-title>
                  <v-list-item-subtitle>{{ selectedDeviceDetails.id }}</v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Location</v-list-item-title>
                  <v-list-item-subtitle>{{ selectedDeviceDetails.location.name }}</v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Status</v-list-item-title>
                  <template #subtitle>
                    <v-chip
                      :color="getDeviceStatusColor(selectedDeviceDetails.status)"
                      size="small"
                      :text="selectedDeviceDetails.status"
                    />
                  </template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Last Seen</v-list-item-title>
                  <v-list-item-subtitle>{{ formatDateTime(selectedDeviceDetails.lastSeen) }}</v-list-item-subtitle>
                </v-list-item>
              </v-list>
            </v-col>

            <v-col cols="12" md="6">
              <div class="text-subtitle-2 text-medium-emphasis mb-2">Current Readings</div>
              <div v-if="getSensorData(selectedDeviceDetails.id)">
                <v-row dense>
                  <v-col v-for="(value, key) in getDisplayReadings(selectedDeviceDetails.id)" :key="key" cols="6">
                    <v-card class="pa-3 text-center" variant="tonal">
                      <div class="text-h6 font-weight-bold">{{ value.value }}</div>
                      <div class="text-caption">{{ value.label }}</div>
                    </v-card>
                  </v-col>
                </v-row>
              </div>
              <div v-else class="text-center text-medium-emphasis py-4">
                No recent data available
              </div>
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn text="Close" @click="detailsDialog = false" />
          <v-btn
            color="primary"
            text="Select Device"
            @click="selectDevice(selectedDeviceDetails); detailsDialog = false"
          />
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
  import type { Device } from '~/stores/app'
  import { computed, ref } from 'vue'
  import { useAppStore } from '~/stores/app'
  import {
    formatDateTime,
    getAQIColor,
    getBatteryColor,
    getRelativeTime,
  } from '~/utils'

  const appStore = useAppStore()

  // Reactive data
  const loading = ref(false)
  const searchQuery = ref('')
  const selectedStatus = ref('')
  const selectedLocation = ref('')
  const viewMode = ref('grid')
  const detailsDialog = ref(false)
  const selectedDeviceDetails = ref<Device | null>(null)

  // Options
  const statusOptions = [
    { title: 'Online', value: 'online' },
    { title: 'Offline', value: 'offline' },
  ]

  const locationOptions = computed(() => {
    const locations = [...new Set(appStore.devices.map(d => d.location.name))]
    return locations.map(location => ({ title: location, value: location }))
  })

  // Computed properties
  const lowBatteryDevices = computed(() =>
    appStore.devices.filter(device => device.batteryLevel <= 30),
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
        device.name.toLowerCase().includes(query)
        || device.location.name.toLowerCase().includes(query)
        || device.id.toLowerCase().includes(query),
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

  const selectDevice = (device: Device) => {
    appStore.selectDevice(device.id)
  }

  const viewDetails = (device: Device) => {
    selectedDeviceDetails.value = device
    detailsDialog.value = true
  }

  const getSensorData = (deviceId: string) => {
    return appStore.sensorData.get(deviceId)
  }

  const getDeviceStatusColor = (status: string) => {
    switch (status) {
      case 'online': { return 'success'
      }
      case 'offline': { return 'error'
      }
      default: { return 'grey'
      }
    }
  }

  const getAQIColorClass = (aqi: number) => {
    const color = getAQIColor(aqi)
    return `text-${color}`
  }

  const getBatteryColorClass = (level: number) => {
    const color = getBatteryColor(level)
    return `text-${color}`
  }

  const getDisplayReadings = (deviceId: string) => {
    const data = getSensorData(deviceId)
    if (!data) return {}

    return {
      aqi: { value: Math.round(data.measurements.aqi), label: 'AQI' },
      pm25: { value: `${Math.round(data.measurements.pm25)} μg/m³`, label: 'PM2.5' },
      temperature: { value: `${Math.round(data.measurements.temperature)}°C`, label: 'Temperature' },
      humidity: { value: `${Math.round(data.measurements.humidity)}%`, label: 'Humidity' },
      co2: { value: `${Math.round(data.measurements.co2)} ppm`, label: 'CO2' },
      battery: { value: `${data.batteryLevel}%`, label: 'Battery' },
    }
  }
</script>

<style scoped>
	.devices-page {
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

	.device-card {
		cursor: pointer;
		transition: all 0.3s ease;
		border-radius: 16px;
	}

	.device-card:hover {
		transform: translateY(-4px);
		box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
	}

	.device-selected {
		border: 2px solid rgb(var(--v-theme-primary));
		background: rgba(var(--v-theme-primary), 0.05);
	}

	.device-list-item {
		border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
		transition: all 0.2s ease;
		padding: 16px;
		cursor: pointer;
	}

	.device-list-item:hover {
		background: rgba(var(--v-theme-surface), 0.5);
	}

	.device-list-item:last-child {
		border-bottom: none;
	}

	.sensor-data {
		background: rgba(var(--v-theme-surface), 0.3);
		border-radius: 8px;
		padding: 12px;
	}

	:deep(.v-card) {
		backdrop-filter: blur(10px);
		border: 1px solid rgba(var(--v-border-color), 0.1);
	}
</style>
