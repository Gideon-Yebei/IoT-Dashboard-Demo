<template>
  <div class="device-map">
    <div ref="mapContainer" class="map-container" :style="`height: ${height}px; width: 100%;`">
      <!-- Map will be rendered here -->
    </div>

    <!-- Map Controls -->
    <div v-if="showControls" class="map-controls mt-2 d-flex align-center justify-space-between">
      <div class="d-flex align-center ga-2">
        <v-btn
          icon="mdi-plus"
          size="small"
          title="Zoom In"
          variant="text"
          @click="zoomIn"
        />
        <v-btn
          icon="mdi-minus"
          size="small"
          title="Zoom Out"
          variant="text"
          @click="zoomOut"
        />
        <v-btn
          icon="mdi-fit-to-screen"
          size="small"
          title="Reset View"
          variant="text"
          @click="resetZoom"
        />
        <v-btn
          icon="mdi-crosshairs-gps"
          size="small"
          title="Center on Devices"
          variant="text"
          @click="centerOnDevices"
        />
      </div>
      <div class="d-flex align-center ga-2">
        <v-select
          v-model="mapStyle"
          density="compact"
          hide-details
          :items="mapStyleOptions"
          style="width: 140px;"
          variant="outlined"
        />
        <v-switch v-model="showLabels" density="compact" hide-details label="Labels" />
        <v-switch v-model="showHeatmap" density="compact" hide-details label="Heatmap" />
      </div>
    </div>

    <!-- Map Legend -->
    <div v-if="showControls" class="map-legend mt-3 pa-3">
      <div class="text-subtitle-2 font-weight-bold mb-2">Device Status</div>
      <div class="d-flex align-center flex-wrap gap-3">
        <div class="d-flex align-center">
          <div class="legend-marker online" />
          <span class="text-caption ml-2">Online ({{ onlineDevices.length }})</span>
        </div>
        <div class="d-flex align-center">
          <div class="legend-marker offline" />
          <span class="text-caption ml-2">Offline ({{ offlineDevices.length }})</span>
        </div>
        <div class="d-flex align-center">
          <div class="legend-marker selected" />
          <span class="text-caption ml-2">Selected</span>
        </div>
        <div v-if="showHeatmap" class="d-flex align-center">
          <div class="legend-heatmap" />
          <span class="text-caption ml-2">AQI Heatmap</span>
        </div>
      </div>
    </div>

    <!-- Device List (for mobile/small screens) -->
    <div v-if="showControls && $vuetify.display.smAndDown" class="device-list mt-3">
      <v-expansion-panels variant="accordion">
        <v-expansion-panel title="Device List">
          <v-expansion-panel-text>
            <v-row>
              <v-col v-for="device in props.devices" :key="device.id" cols="12">
                <v-card
                  class="device-card"
                  :class="{ 'selected': device.id === props.selectedDevice }"
                  variant="outlined"
                  @click="selectDevice(device.id)"
                >
                  <v-card-text class="pa-3">
                    <div class="d-flex align-center">
                      <v-avatar class="mr-3" :color="device.status === 'online' ? 'success' : 'error'" size="24">
                        <v-icon :icon="device.status === 'online' ? 'mdi-wifi' : 'mdi-wifi-off'" size="12" />
                      </v-avatar>
                      <div class="flex-grow-1">
                        <div class="text-caption font-weight-bold">{{ device.name }}</div>
                        <div class="text-caption text-medium-emphasis">{{ device.location.name }}</div>
                        <div class="text-caption text-medium-emphasis">
                          {{ device.location.coordinates.lat.toFixed(4) }},
                          {{ device.location.coordinates.lng.toFixed(4) }}
                        </div>
                      </div>
                      <div class="text-right">
                        <div class="text-caption font-weight-bold">{{ device.batteryLevel }}%</div>
                        <v-progress-linear
                          class="mt-1"
                          :color="getBatteryColor(device.batteryLevel)"
                          height="4"
                          :model-value="device.batteryLevel"
                          rounded
                          style="width: 40px;"
                        />
                      </div>
                    </div>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </div>

    <!-- Device Details Modal -->
    <v-dialog v-model="showDeviceDetails" max-width="600" persistent>
      <v-card v-if="selectedDeviceData">
        <v-card-title class="d-flex align-center justify-space-between">
          <div class="d-flex align-center">
            <v-avatar class="mr-3" :color="selectedDeviceData.status === 'online' ? 'success' : 'error'">
              <v-icon :icon="selectedDeviceData.status === 'online' ? 'mdi-wifi' : 'mdi-wifi-off'" />
            </v-avatar>
            <div>
              <div class="text-h6">{{ selectedDeviceData.name }}</div>
              <div class="text-subtitle-2 text-medium-emphasis">{{ selectedDeviceData.location.name }}</div>
            </div>
          </div>
          <v-btn icon="mdi-close" variant="text" @click="showDeviceDetails = false" />
        </v-card-title>

        <v-divider />

        <v-card-text class="pa-6">
          <v-row>
            <v-col cols="12" md="6">
              <div class="text-subtitle-2 font-weight-bold mb-3">Device Information</div>
              <v-list density="compact">
                <v-list-item>
                  <v-list-item-title>Device ID</v-list-item-title>
                  <v-list-item-subtitle>{{ selectedDeviceData.id }}</v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Type</v-list-item-title>
                  <v-list-item-subtitle>{{ selectedDeviceData.type }}</v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Coordinates</v-list-item-title>
                  <v-list-item-subtitle>
                    {{ selectedDeviceData.location.coordinates.lat.toFixed(6) }},
                    {{ selectedDeviceData.location.coordinates.lng.toFixed(6) }}
                  </v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Status</v-list-item-title>
                  <v-list-item-subtitle>
                    <v-chip :color="selectedDeviceData.status === 'online' ? 'success' : 'error'" size="small">
                      {{ selectedDeviceData.status }}
                    </v-chip>
                  </v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Battery Level</v-list-item-title>
                  <v-list-item-subtitle>
                    <div class="d-flex align-center">
                      <v-progress-linear
                        class="mr-2"
                        :color="getBatteryColor(selectedDeviceData.batteryLevel)"
                        height="8"
                        :model-value="selectedDeviceData.batteryLevel"
                        rounded
                        style="width: 60px;"
                      />
                      <span>{{ selectedDeviceData.batteryLevel }}%</span>
                    </div>
                  </v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Last Seen</v-list-item-title>
                  <v-list-item-subtitle>{{ formatDateTime(selectedDeviceData.lastSeen) }}</v-list-item-subtitle>
                </v-list-item>
              </v-list>
            </v-col>
            <v-col cols="12" md="6">
              <div class="text-subtitle-2 font-weight-bold mb-3">Sensor Data</div>
              <div v-if="getDeviceSensorData(selectedDeviceData.id)">
                <v-list density="compact">
                  <v-list-item>
                    <v-list-item-title>Air Quality Index</v-list-item-title>
                    <v-list-item-subtitle>
                      <v-chip
                        :color="getAQIColor(getDeviceSensorData(selectedDeviceData.id)?.measurements.aqi || 0)"
                        size="small"
                      >
                        {{ Math.round(getDeviceSensorData(selectedDeviceData.id)?.measurements.aqi || 0) }}
                      </v-chip>
                    </v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <v-list-item-title>PM2.5</v-list-item-title>
                    <v-list-item-subtitle>{{ Math.round(getDeviceSensorData(selectedDeviceData.id)?.measurements.pm25 || 0) }}
                      μg/m³</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <v-list-item-title>Temperature</v-list-item-title>
                    <v-list-item-subtitle>{{ Math.round(getDeviceSensorData(selectedDeviceData.id)?.measurements.temperature || 0) }}°C</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <v-list-item-title>Humidity</v-list-item-title>
                    <v-list-item-subtitle>{{ Math.round(getDeviceSensorData(selectedDeviceData.id)?.measurements.humidity || 0) }}%</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <v-list-item-title>CO₂</v-list-item-title>
                    <v-list-item-subtitle>{{ Math.round(getDeviceSensorData(selectedDeviceData.id)?.measurements.co2 || 0) }}
                      ppm</v-list-item-subtitle>
                  </v-list-item>
                </v-list>
              </div>
              <div v-else class="text-caption text-medium-emphasis">
                No sensor data available
              </div>
            </v-col>
          </v-row>

          <!-- Satellite View -->
          <v-divider class="my-4" />
          <div class="text-subtitle-2 font-weight-bold mb-2">Satellite View</div>
          <div
            ref="satelliteContainer"
            class="satellite-view"
            style="height: 250px; width: 100%; border-radius: 8px; overflow: hidden;"
          >
            <!-- Satellite view will be rendered here -->
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="showDeviceDetails = false">Close</v-btn>
          <v-btn color="primary" variant="elevated" @click="focusOnDevice">Focus on Map</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
  import * as L from 'leaflet'
  import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
  import { useAppStore } from '@/stores/app'
  import { formatDateTime } from '@/utils'
  import 'leaflet/dist/leaflet.css'

  interface Device {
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

  interface Props {
    devices: Device[]
    selectedDevice?: string
    height?: number
    showControls?: boolean
  }

  interface Emits {
    (e: 'device-selected', deviceId: string): void
    (e: 'device-details', device: Device): void
  }

  const props = withDefaults(defineProps<Props>(), {
    height: 400,
    showControls: true,
  })
  const emit = defineEmits<Emits>()
  const appStore = useAppStore()

  const mapContainer = ref<HTMLElement>()
  const satelliteContainer = ref<HTMLElement>()
  const showLabels = ref(true)
  const showHeatmap = ref(false)
  const showDeviceDetails = ref(false)
  const selectedDeviceData = ref<Device | null>(null)
  const mapStyle = ref('satellite')

  // Map style options
  const mapStyleOptions = [
    { title: 'Satellite', value: 'satellite' },
    { title: 'Street', value: 'street' },
    { title: 'Terrain', value: 'terrain' },
    { title: 'Hybrid', value: 'hybrid' },
  ]

  // Leaflet map instance and API key
  let map: any = null
  let deviceMarkers: any[] = []
  let heatmapLayer: any = null
  let satelliteMap: any = null

  // Computed properties
  const onlineDevices = computed(() => props.devices.filter(d => d.status === 'online'))
  const offlineDevices = computed(() => props.devices.filter(d => d.status === 'offline'))

  // Initialize map using Leaflet with real world tiles
  const initMap = async () => {
    if (!mapContainer.value) return

    // Dynamically import Leaflet
    const L = await import('leaflet')
    await import('leaflet/dist/leaflet.css')

    // Clear existing map
    if (map) {
      map.remove()
    }

    // Create map instance
    map = L.map(mapContainer.value, {
      zoomControl: false,
      attributionControl: true,
    }).setView([40.7128, -74.006], 2) // Default to NYC coordinates

    // Add tile layers based on map style
    addTileLayer(L)

    // Add device markers
    addDeviceMarkers(L)

    // Add heatmap if enabled
    if (showHeatmap.value) {
      addHeatmapLayer(L)
    }

    // Fit map to show all devices
    centerOnDevices()
  }

  const addTileLayer = (L: any) => {
    let tileUrl = ''
    let attribution = ''

    switch (mapStyle.value) {
      case 'satellite': {
        // Google Satellite
        tileUrl = 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}'
        attribution = '&copy; Google'
        break
      }
      case 'hybrid': {
        // Google Hybrid
        tileUrl = 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
        attribution = '&copy; Google'
        break
      }
      case 'terrain': {
        // Google Terrain
        tileUrl = 'https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}'
        attribution = '&copy; Google'
        break
      }
      default: {
        // OpenStreetMap
        tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }
    }

    L.tileLayer(tileUrl, {
      attribution,
      maxZoom: 18,
      subdomains: ['a', 'b', 'c'],
    }).addTo(map)
  }

  const addDeviceMarkers = (L: any) => {
    // Clear existing markers
    for (const marker of deviceMarkers) map.removeLayer(marker)
    deviceMarkers = []

    for (const device of props.devices) {
      const isSelected = device.id === props.selectedDevice
      const isOnline = device.status === 'online'

      // Create custom icon
      const iconHtml = `
				<div class="custom-marker ${isSelected ? 'selected' : ''} ${isOnline ? 'online' : 'offline'}">
					<div class="marker-pulse ${isOnline ? 'pulse-animation' : ''}"></div>
					<div class="marker-icon">
						<i class="mdi ${isOnline ? 'mdi-wifi' : 'mdi-wifi-off'}"></i>
					</div>
					${showLabels.value ? `<div class="marker-label">${device.name}</div>` : ''}
				</div>
			`

      const customIcon = L.divIcon({
        html: iconHtml,
        className: 'custom-marker-container',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15],
      })

      const marker = L.marker([device.location.coordinates.lat, device.location.coordinates.lng], {
        icon: customIcon,
      }).addTo(map)

      // Add popup
      const sensorData = getDeviceSensorData(device.id)
      const popupContent = `
				<div class="device-popup">
					<h4>${device.name}</h4>
					<p><strong>Location:</strong> ${device.location.name}</p>
					<p><strong>Status:</strong> <span class="status ${device.status}">${device.status}</span></p>
					<p><strong>Battery:</strong> ${device.batteryLevel}%</p>
					${sensorData
? `
						<p><strong>AQI:</strong> <span class="aqi aqi-${getAQILevel(sensorData.measurements.aqi)}">${Math.round(sensorData.measurements.aqi)}</span></p>
						<p><strong>PM2.5:</strong> ${Math.round(sensorData.measurements.pm25)} μg/m³</p>
						<p><strong>Temperature:</strong> ${Math.round(sensorData.measurements.temperature)}°C</p>
					`
      : '<p><em>No sensor data available</em></p>'}
					<div class="popup-actions">
						<button onclick="window.mapComponent.selectDevice('${device.id}')">Select</button>
						<button onclick="window.mapComponent.showDetails('${device.id}')">Details</button>
					</div>
				</div>
			`

      marker.bindPopup(popupContent, { maxWidth: 300 })

      // Add click event
      marker.on('click', () => {
        selectDevice(device.id)
      })

      deviceMarkers.push(marker)
    }

    // Make methods available globally for popup buttons
    (window as any).mapComponent = {
      selectDevice: (deviceId: string) => selectDevice(deviceId),
      showDetails: (deviceId: string) => showDeviceDetailsModal(props.devices.find(d => d.id === deviceId)!),
    }
  }

  const addHeatmapLayer = async (L: any) => {
    try {
      // Import leaflet heatmap plugin
      const { HeatmapOverlay } = await import('leaflet-heatmap')

      if (heatmapLayer) {
        map.removeLayer(heatmapLayer)
      }

      const heatmapData = props.devices
        .map(device => {
          const sensorData = getDeviceSensorData(device.id)
          if (sensorData) {
            return {
              lat: device.location.coordinates.lat,
              lng: device.location.coordinates.lng,
              count: sensorData.measurements.aqi,
            }
          }
          return null
        })
        .filter(Boolean)

      if (heatmapData.length > 0) {
        heatmapLayer = new HeatmapOverlay({
          radius: 50,
          maxOpacity: 0.8,
          scaleRadius: true,
          useLocalExtrema: true,
          latField: 'lat',
          lngField: 'lng',
          valueField: 'count',
        })

        heatmapLayer.setData({
          max: 300,
          data: heatmapData,
        })

        map.addLayer(heatmapLayer)
      }
    } catch (error) {
      console.warn('Heatmap plugin not available:', error)
    }
  }

  // Initialize satellite view for device details
  const initSatelliteView = async (device: Device) => {
    if (!satelliteContainer.value) return

    const L = await import('leaflet')

    // Clear existing satellite map
    if (satelliteMap) {
      satelliteMap.remove()
    }

    // Create satellite map centered on device
    satelliteMap = L.map(satelliteContainer.value, {
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
    }).setView([device.location.coordinates.lat, device.location.coordinates.lng], 16)

    // Add high-resolution satellite tile
    L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
      attribution: '&copy; Google',
      maxZoom: 20,
    }).addTo(satelliteMap)

    // Add device marker
    const deviceIcon = L.divIcon({
      html: `
				<div class="satellite-marker">
					<div class="marker-pulse pulse-animation"></div>
					<div class="marker-center"></div>
				</div>
			`,
      className: 'satellite-marker-container',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    })

    L.marker([device.location.coordinates.lat, device.location.coordinates.lng], {
      icon: deviceIcon,
    }).addTo(satelliteMap)

    // Add coordinates overlay
    const coordinatesControl = new L.Control({ position: 'bottomleft' })
    coordinatesControl.onAdd = function () {
      const div = L.DomUtil.create('div', 'coordinates-display')
      div.innerHTML = `
				<div class="coordinates-text">
					${device.location.coordinates.lat.toFixed(6)}, ${device.location.coordinates.lng.toFixed(6)}
				</div>
			`
      return div
    }
    coordinatesControl.addTo(satelliteMap)
  }

  // Device interaction methods
  const selectDevice = (deviceId: string) => {
    emit('device-selected', deviceId)
    updateMarkerStyles()
  }

  const showDeviceDetailsModal = (device: Device) => {
    selectedDeviceData.value = device
    showDeviceDetails.value = true

    // Initialize satellite view when modal opens
    nextTick(() => {
      initSatelliteView(device)
    })
  }

  const focusOnDevice = () => {
    if (!selectedDeviceData.value || !map) return

    map.setView([
      selectedDeviceData.value.location.coordinates.lat,
      selectedDeviceData.value.location.coordinates.lng,
    ], 15)

    showDeviceDetails.value = false
  }

  const updateMarkerStyles = async () => {
    // Re-add markers to update selected state
    if (map) {
      const L = await import('leaflet')
      addDeviceMarkers(L)
    }
  }

  // Map control methods
  const zoomIn = () => {
    if (map) map.zoomIn()
  }

  const zoomOut = () => {
    if (map) map.zoomOut()
  }

  const resetZoom = () => {
    if (map) map.setZoom(2)
  }

  const centerOnDevices = async () => {
    if (!map || props.devices.length === 0) return

    const L = await import('leaflet')
    const group = new L.featureGroup(deviceMarkers)
    if (deviceMarkers.length > 0) {
      map.fitBounds(group.getBounds().pad(0.1))
    }
  }

  // Utility methods
  const getBatteryColor = (level: number) => {
    if (level > 60) return 'success'
    if (level > 30) return 'warning'
    return 'error'
  }

  const getAQIColor = (aqi: number) => {
    if (aqi <= 50) return 'success'
    if (aqi <= 100) return 'warning'
    if (aqi <= 150) return 'orange'
    if (aqi <= 200) return 'deep-orange'
    return 'error'
  }

  const getAQILevel = (aqi: number) => {
    if (aqi <= 50) return 'good'
    if (aqi <= 100) return 'moderate'
    if (aqi <= 150) return 'unhealthy'
    if (aqi <= 200) return 'very-unhealthy'
    return 'hazardous'
  }

  const getDeviceSensorData = (deviceId: string) => {
    return appStore.sensorData.get(deviceId)
  }

  // Watch for changes
  watch(() => props.devices, async () => {
    if (map) {
      const L = await import('leaflet')
      addDeviceMarkers(L)
    }
  }, { deep: true })

  watch(() => props.selectedDevice, () => {
    updateMarkerStyles()
  })

  watch(() => showLabels.value, async () => {
    if (map) {
      const L = await import('leaflet')
      addDeviceMarkers(L)
    }
  })

  watch(() => showHeatmap.value, async () => {
    if (map) {
      const L = await import('leaflet')
      if (showHeatmap.value) {
        addHeatmapLayer(L)
      } else if (heatmapLayer) {
        map.removeLayer(heatmapLayer)
        heatmapLayer = null
      }
    }
  })

  watch(() => mapStyle.value, () => {
    nextTick(() => initMap())
  })

  // Handle window resize
  const handleResize = () => {
    if (map) {
      nextTick(() => {
        map.invalidateSize()
      })
    }
  }

  // Lifecycle
  onMounted(() => {
    nextTick(() => initMap())
    window.addEventListener('resize', handleResize)
  })

  onUnmounted(() => {
    if (map) map.remove()
    if (satelliteMap) satelliteMap.remove()
    window.removeEventListener('resize', handleResize)
  })
</script>

<style scoped>
	.device-map {
		position: relative;
	}

	.map-container {
		border-radius: 8px;
		overflow: hidden;
		border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
		background: #f5f5f5;
	}

	.map-controls {
		background: rgba(var(--v-theme-surface), 0.9);
		border-radius: 8px;
		padding: 8px;
		backdrop-filter: blur(10px);
	}

	.map-legend {
		background: rgba(var(--v-theme-surface), 0.9);
		border-radius: 8px;
		border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
	}

	.legend-marker {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		display: inline-block;
	}

	.legend-marker.online {
		background: #4caf50;
		box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.3);
		animation: pulse 2s infinite;
	}

	.legend-marker.offline {
		background: #f44336;
		box-shadow: 0 0 0 2px rgba(244, 67, 54, 0.3);
	}

	.legend-marker.selected {
		background: #2196f3;
		box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.3);
	}

	.legend-heatmap {
		width: 20px;
		height: 12px;
		background: linear-gradient(to right, #00ff00, #ffff00, #ff0000);
		border-radius: 6px;
	}

	.device-card {
		transition: all 0.2s ease;
		cursor: pointer;
	}

	.device-card:hover {
		transform: translateY(-1px);
		box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
	}

	.device-card.selected {
		border-color: rgb(var(--v-theme-primary));
		background: rgba(var(--v-theme-primary), 0.05);
	}

	.satellite-view {
		border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
	}

	.device-list {
		max-height: 300px;
		overflow-y: auto;
	}

	@keyframes pulse {
		0% {
			opacity: 1;
			transform: scale(1);
		}

		50% {
			opacity: 0.7;
			transform: scale(1.1);
		}

		100% {
			opacity: 1;
			transform: scale(1);
		}
	}

	/* Responsive design */
	@media (max-width: 768px) {
		.map-controls {
			flex-direction: column;
			gap: 8px;
		}

		.map-legend {
			padding: 12px;
		}
	}
</style>

<style>

	/* Global styles for Leaflet markers */
	.custom-marker-container {
		background: none !important;
		border: none !important;
	}

	.custom-marker {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.marker-pulse {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 30px;
		height: 30px;
		border-radius: 50%;
		opacity: 0.3;
	}

	.custom-marker.online .marker-pulse {
		background: #4caf50;
	}

	.custom-marker.offline .marker-pulse {
		background: #f44336;
	}

	.pulse-animation {
		animation: pulse 2s infinite;
	}

	.marker-icon {
		width: 24px;
		height: 24px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		color: white;
		font-size: 12px;
		z-index: 2;
		border: 2px solid white;
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
	}

	.custom-marker.online .marker-icon {
		background: #4caf50;
	}

	.custom-marker.offline .marker-icon {
		background: #f44336;
	}

	.custom-marker.selected .marker-icon {
		border-color: #2196f3;
		box-shadow: 0 0 0 3px rgba(33, 150, 243, 0.3);
	}

	.marker-label {
		margin-top: 4px;
		background: rgba(0, 0, 0, 0.8);
		color: white;
		padding: 2px 6px;
		border-radius: 4px;
		font-size: 10px;
		white-space: nowrap;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
	}

	.device-popup {
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	}

	.device-popup h4 {
		margin: 0 0 8px 0;
		color: #333;
	}

	.device-popup p {
		margin: 4px 0;
		font-size: 13px;
	}

	.device-popup .status.online {
		color: #4caf50;
		font-weight: bold;
	}

	.device-popup .status.offline {
		color: #f44336;
		font-weight: bold;
	}

	.device-popup .aqi {
		font-weight: bold;
		padding: 2px 4px;
		border-radius: 3px;
		color: white;
	}

	.device-popup .aqi.aqi-good {
		background: #4caf50;
	}

	.device-popup .aqi.aqi-moderate {
		background: #ff9800;
	}

	.device-popup .aqi.aqi-unhealthy {
		background: #f44336;
	}

	.device-popup .aqi.aqi-very-unhealthy {
		background: #9c27b0;
	}

	.device-popup .aqi.aqi-hazardous {
		background: #795548;
	}

	.popup-actions {
		margin-top: 8px;
		display: flex;
		gap: 8px;
	}

	.popup-actions button {
		padding: 4px 8px;
		border: none;
		border-radius: 4px;
		background: #2196f3;
		color: white;
		cursor: pointer;
		font-size: 12px;
	}

	.popup-actions button:hover {
		background: #1976d2;
	}

	.satellite-marker-container {
		background: none !important;
		border: none !important;
	}

	.satellite-marker {
		position: relative;
		width: 20px;
		height: 20px;
	}

	.satellite-marker .marker-pulse {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: #ffc107;
		opacity: 0.3;
	}

	.satellite-marker .marker-center {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #ffc107;
		border: 2px solid white;
		z-index: 2;
	}

	.coordinates-display {
		background: rgba(0, 0, 0, 0.8);
		padding: 4px 8px;
		border-radius: 4px;
		pointer-events: none;
	}

	.coordinates-text {
		color: white;
		font-size: 11px;
		font-family: monospace;
	}
</style>
