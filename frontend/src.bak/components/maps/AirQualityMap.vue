<template>
	<div class="air-quality-map">
		<div class="map-controls">
			<v-card class="controls-panel" elevation="2">
				<v-card-text>
					<div class="d-flex align-center mb-3">
						<v-icon class="mr-2">mdi-map</v-icon>
						<span class="font-weight-medium">Map Controls</span>
					</div>

					<v-select v-model="selectedMetric" :items="availableMetrics" label="Display Metric"
						prepend-inner-icon="mdi-chart-line" variant="outlined" density="compact"
						@update:model-value="updateMapData" />

					<v-switch v-model="showHeatmap" label="Show Heatmap" color="primary" density="compact"
						@update:model-value="toggleHeatmap" />

					<v-switch v-model="showDeviceLabels" label="Show Device Labels" color="primary" density="compact"
						@update:model-value="toggleLabels" />
				</v-card-text>
			</v-card>
		</div>

		<div ref="mapContainer" class="map-container" :style="{ height: mapHeight + 'px' }" />

		<!-- Device Info Popup -->
		<v-dialog v-model="showDeviceInfo" max-width="500">
			<v-card v-if="selectedDevice">
				<v-card-title class="d-flex align-center">
					<v-icon class="mr-3" color="primary">mdi-map-marker</v-icon>
					{{ selectedDevice.name }}
				</v-card-title>

				<v-card-text>
					<div class="device-info">
						<div class="info-row">
							<span class="label">Location:</span>
							<span class="value">{{ selectedDevice.location?.name }}</span>
						</div>
						<div class="info-row">
							<span class="label">Status:</span>
							<v-chip :color="selectedDevice.isOnline ? 'success' : 'error'" size="small" variant="flat">
								{{ selectedDevice.isOnline ? 'Online' : 'Offline' }}
							</v-chip>
						</div>
						<div class="info-row">
							<span class="label">Battery:</span>
							<span class="value">{{ selectedDevice.batteryLevel }}%</span>
						</div>
					</div>

					<v-divider class="my-4" />

					<div v-if="selectedDevice.lastMeasurement" class="measurements">
						<h4 class="text-subtitle-1 mb-3">Current Readings</h4>
						<v-row>
							<v-col v-for="(value, key) in selectedDevice.lastMeasurement" :key="key" cols="6">
								<v-card variant="outlined">
									<v-card-text class="text-center pa-3">
										<div class="text-caption text-medium-emphasis">{{ formatMetricName(key) }}</div>
										<div class="text-h6 font-weight-bold">{{ formatMetricValue(key, value) }}</div>
										<v-progress-linear :model-value="getMetricProgress(key, value)" :color="getMetricColor(key, value)"
											height="4" class="mt-2" />
									</v-card-text>
								</v-card>
							</v-col>
						</v-row>
					</div>
				</v-card-text>

				<v-card-actions>
					<v-spacer />
					<v-btn variant="text" @click="showDeviceInfo = false">Close</v-btn>
					<v-btn color="primary" @click="viewDeviceDetails">View Details</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<!-- Legend -->
		<div class="map-legend">
			<v-card class="legend-panel" elevation="2">
				<v-card-title class="text-subtitle-2 pa-3">
					{{ formatMetricName(selectedMetric) }} Levels
				</v-card-title>
				<v-card-text class="pa-3">
					<div v-for="(level, index) in legendLevels" :key="index" class="legend-item d-flex align-center mb-2">
						<div class="legend-color" :style="{ backgroundColor: level.color }" />
						<span class="text-caption ml-2">{{ level.label }}</span>
					</div>
				</v-card-text>
			</v-card>
		</div>
	</div>
</template>

<script setup lang="ts">
	import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
	import { useRouter } from 'vue-router'
	import { useDeviceStore } from '../../stores/devices'
	import L from 'leaflet'
	import 'leaflet/dist/leaflet.css'

	// Fix for default markers in Leaflet with Vue
	import icon from 'leaflet/dist/images/marker-icon.png'
	import iconShadow from 'leaflet/dist/images/marker-shadow.png'

	let DefaultIcon = L.icon({
		iconUrl: icon,
		shadowUrl: iconShadow,
		iconSize: [25, 41],
		iconAnchor: [12, 41]
	})

	L.Marker.prototype.options.icon = DefaultIcon

	interface Device {
		id: string
		name: string
		location?: {
			name: string
			coordinates?: {
				lat: number
				lng: number
			}
		}
		isOnline: boolean
		batteryLevel: number
		lastMeasurement?: Record<string, any>
	}

	interface Props {
		height?: number
		showControls?: boolean
	}

	const props = withDefaults(defineProps<Props>(), {
		height: 400,
		showControls: true
	})

	const emit = defineEmits<{
		'device-selected': [device: Device]
	}>()

	const router = useRouter()
	const deviceStore = useDeviceStore()

	// Reactive state
	const mapContainer = ref<HTMLElement>()
	const selectedMetric = ref('aqi')
	const showHeatmap = ref(false)
	const showDeviceLabels = ref(true)
	const showDeviceInfo = ref(false)
	const selectedDevice = ref<Device | null>(null)

	// Map instance
	let map: L.Map | null = null
	let deviceMarkers: L.Marker[] = []
	let heatmapLayer: L.LayerGroup | null = null

	// Default coordinates for NYC area
	const defaultCoordinates = [
		{ lat: 40.7128, lng: -74.0060 }, // NYC
		{ lat: 40.7589, lng: -73.9851 }, // Times Square
		{ lat: 40.6892, lng: -74.0445 }, // Statue of Liberty
		{ lat: 40.7831, lng: -73.9712 }, // Central Park
		{ lat: 40.7505, lng: -73.9934 }, // Empire State
		{ lat: 40.7282, lng: -73.7949 }, // JFK
		{ lat: 40.6782, lng: -73.9442 }, // Brooklyn
		{ lat: 40.8176, lng: -73.9782 }, // Harlem
	]

	// Computed
	const mapHeight = computed(() => props.height)

	const devices = computed(() => {
		return deviceStore.devices.map((device, index) => ({
			...device,
			location: {
				...device.location,
				coordinates: device.location?.coordinates || defaultCoordinates[index % defaultCoordinates.length]
			},
			lastMeasurement: device.lastMeasurement || generateMockData()
		}))
	})

	const availableMetrics = [
		{ title: 'Air Quality Index', value: 'aqi' },
		{ title: 'Temperature', value: 'temperature' },
		{ title: 'Humidity', value: 'humidity' },
		{ title: 'PM2.5', value: 'pm25' },
		{ title: 'PM10', value: 'pm10' },
		{ title: 'CO₂', value: 'co2' },
		{ title: 'Pressure', value: 'pressure' },
		{ title: 'Noise', value: 'noise' }
	]

	const legendLevels = computed(() => {
		const levels = {
			aqi: [
				{ color: '#00E400', label: 'Good (0-50)' },
				{ color: '#FFFF00', label: 'Moderate (51-100)' },
				{ color: '#FF7E00', label: 'Unhealthy for Sensitive (101-150)' },
				{ color: '#FF0000', label: 'Unhealthy (151-200)' },
				{ color: '#8F3F97', label: 'Very Unhealthy (201-300)' },
				{ color: '#7E0023', label: 'Hazardous (301+)' }
			],
			temperature: [
				{ color: '#0066CC', label: 'Cold (<10°C)' },
				{ color: '#0099FF', label: 'Cool (10-20°C)' },
				{ color: '#00FF00', label: 'Comfortable (20-25°C)' },
				{ color: '#FFFF00', label: 'Warm (25-30°C)' },
				{ color: '#FF6600', label: 'Hot (30-35°C)' },
				{ color: '#FF0000', label: 'Very Hot (>35°C)' }
			],
			pm25: [
				{ color: '#00E400', label: 'Good (0-15)' },
				{ color: '#FFFF00', label: 'Moderate (15-35)' },
				{ color: '#FF7E00', label: 'Unhealthy (35-75)' },
				{ color: '#FF0000', label: 'Very Unhealthy (>75)' }
			]
		}

		return levels[selectedMetric.value] || levels.aqi
	})

	// Methods
	const generateMockData = () => ({
		aqi: Math.floor(Math.random() * 200) + 20,
		temperature: Math.floor(Math.random() * 20) + 15,
		humidity: Math.floor(Math.random() * 40) + 30,
		pm25: Math.floor(Math.random() * 50) + 10,
		pm10: Math.floor(Math.random() * 80) + 15,
		co2: Math.floor(Math.random() * 800) + 400,
		pressure: Math.floor(Math.random() * 50) + 1000,
		noise: Math.floor(Math.random() * 30) + 40
	})

	const initializeMap = () => {
		if (!mapContainer.value) return

		// Create map
		map = L.map(mapContainer.value, {
			zoomControl: true,
			attributionControl: true
		}).setView([40.7128, -74.0060], 11) // NYC center

		// Add OpenStreetMap tiles
		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution: '© OpenStreetMap contributors',
			maxZoom: 19
		}).addTo(map)

		// Add device markers
		updateMapData()
	}

	const updateMapData = () => {
		if (!map) return

		// Clear existing markers
		deviceMarkers.forEach(marker => marker.remove())
		deviceMarkers = []

		// Add device markers
		devices.value.forEach(device => {
			if (device.location?.coordinates) {
				const marker = createDeviceMarker(device)
				marker.addTo(map!)
				deviceMarkers.push(marker)
			}
		})

		// Fit map to show all devices if any exist
		if (deviceMarkers.length > 0) {
			const group = new L.FeatureGroup(deviceMarkers)
			map.fitBounds(group.getBounds().pad(0.1))
		}

		// Update heatmap if enabled
		if (showHeatmap.value) {
			updateHeatmap()
		}
	}

	const createDeviceMarker = (device: Device) => {
		const coords = device.location!.coordinates!
		const value = getDeviceMetricValue(device, selectedMetric.value)
		const color = getMetricColor(selectedMetric.value, value)

		// Create custom icon
		const icon = L.divIcon({
			html: `
      <div style="
        background-color: ${color};
        border: 3px solid white;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: bold;
        color: white;
      ">
        ${device.isOnline ? '●' : '○'}
      </div>
    `,
			className: 'custom-marker',
			iconSize: [24, 24],
			iconAnchor: [12, 12]
		})

		const marker = L.marker([coords.lat, coords.lng], { icon })

		// Add popup
		const popupContent = `
    <div style="min-width: 200px;">
      <h3 style="margin: 0 0 8px 0; font-size: 16px;">${device.name}</h3>
      <p style="margin: 0 0 8px 0; color: #666;">${device.location?.name}</p>
      <div style="display: flex; align-items: center; margin-bottom: 8px;">
        <span style="
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background-color: ${device.isOnline ? '#4CAF50' : '#F44336'};
          margin-right: 8px;
        "></span>
        ${device.isOnline ? 'Online' : 'Offline'}
      </div>
      ${value !== null ? `
        <div style="margin-bottom: 8px;">
          <strong>${formatMetricName(selectedMetric.value)}:</strong>
          ${formatMetricValue(selectedMetric.value, value)}
        </div>
      ` : ''}
      <button
        onclick="window.openDeviceDetails('${device.id}')"
        style="
          background: #1976D2;
          color: white;
          border: none;
          padding: 4px 8px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        "
      >
        View Details
      </button>
    </div>
  `

		marker.bindPopup(popupContent)

		// Add click handler
		marker.on('click', () => {
			selectedDevice.value = device
			showDeviceInfo.value = true
			emit('device-selected', device)
		})

		return marker
	}

	const getDeviceMetricValue = (device: Device, metric: string): number | null => {
		if (!device.lastMeasurement) return null

		const value = device.lastMeasurement[metric]
		return typeof value === 'number' ? value : null
	}

	const getMetricColor = (metric: string, value: any): string => {
		if (typeof value !== 'number') return '#9E9E9E'

		const colorMaps = {
			aqi: [
				{ max: 50, color: '#00E400' },
				{ max: 100, color: '#FFFF00' },
				{ max: 150, color: '#FF7E00' },
				{ max: 200, color: '#FF0000' },
				{ max: 300, color: '#8F3F97' },
				{ max: Infinity, color: '#7E0023' }
			],
			temperature: [
				{ max: 10, color: '#0066CC' },
				{ max: 20, color: '#0099FF' },
				{ max: 25, color: '#00FF00' },
				{ max: 30, color: '#FFFF00' },
				{ max: 35, color: '#FF6600' },
				{ max: Infinity, color: '#FF0000' }
			],
			pm25: [
				{ max: 15, color: '#00E400' },
				{ max: 35, color: '#FFFF00' },
				{ max: 75, color: '#FF7E00' },
				{ max: Infinity, color: '#FF0000' }
			]
		}

		const colorMap = colorMaps[metric] || colorMaps.aqi
		const range = colorMap.find(range => value <= range.max)
		return range ? range.color : '#9E9E9E'
	}

	const getMetricProgress = (metric: string, value: any): number => {
		if (typeof value !== 'number') return 0

		const maxValues = {
			temperature: 50,
			humidity: 100,
			pm25: 100,
			pm10: 100,
			co2: 2000,
			pressure: 1100,
			noise: 100,
			aqi: 300
		}

		const max = maxValues[metric] || 100
		return Math.min((value / max) * 100, 100)
	}

	const formatMetricName = (metric: string): string => {
		const names = {
			aqi: 'Air Quality Index',
			temperature: 'Temperature',
			humidity: 'Humidity',
			pm25: 'PM2.5',
			pm10: 'PM10',
			co2: 'CO₂',
			pressure: 'Pressure',
			noise: 'Noise Level'
		}
		return names[metric] || metric
	}

	const formatMetricValue = (metric: string, value: any): string => {
		if (typeof value !== 'number') return 'N/A'

		const units = {
			temperature: '°C',
			humidity: '%',
			pm25: 'µg/m³',
			pm10: 'µg/m³',
			co2: 'ppm',
			pressure: 'hPa',
			noise: 'dB',
			aqi: ''
		}

		return `${value.toFixed(1)}${units[metric] || ''}`
	}

	const toggleHeatmap = () => {
		if (showHeatmap.value) {
			updateHeatmap()
		} else if (heatmapLayer) {
			map?.removeLayer(heatmapLayer)
			heatmapLayer = null
		}
	}

	const updateHeatmap = () => {
		if (!map) return

		// Remove existing heatmap
		if (heatmapLayer) {
			map.removeLayer(heatmapLayer)
		}

		// Create heatmap layer (simplified circle overlay)
		heatmapLayer = L.layerGroup()

		devices.value.forEach(device => {
			if (device.location?.coordinates) {
				const value = getDeviceMetricValue(device, selectedMetric.value)
				if (value !== null) {
					const coords = device.location.coordinates
					const color = getMetricColor(selectedMetric.value, value)
					const radius = Math.max(value / 10, 50) // Adjust radius based on value

					const circle = L.circle([coords.lat, coords.lng], {
						radius: radius,
						fillColor: color,
						fillOpacity: 0.3,
						color: color,
						weight: 1
					})

					heatmapLayer!.addLayer(circle)
				}
			}
		})

		heatmapLayer.addTo(map)
	}

	const toggleLabels = () => {
		// Toggle marker labels (simplified - just update markers)
		updateMapData()
	}

	const viewDeviceDetails = () => {
		if (selectedDevice.value) {
			router.push(`/devices/${selectedDevice.value.id}`)
		}
		showDeviceInfo.value = false
	}

	// Global function for popup buttons
	if (typeof window !== 'undefined') {
		(window as any).openDeviceDetails = (deviceId: string) => {
			router.push(`/devices/${deviceId}`)
		}
	}

	// Watchers
	watch(() => devices.value, () => {
		updateMapData()
	}, { deep: true })

	watch(selectedMetric, () => {
		updateMapData()
	})

	// Lifecycle
	onMounted(() => {
		initializeMap()
	})

	onUnmounted(() => {
		if (map) {
			map.remove()
			map = null
		}
	})
</script>

<style scoped>
	.air-quality-map {
		position: relative;
		border-radius: 8px;
		overflow: hidden;
	}

	.map-container {
		width: 100%;
		border-radius: 8px;
	}

	.map-controls {
		position: absolute;
		top: 10px;
		left: 10px;
		z-index: 1000;
		max-width: 250px;
	}

	.controls-panel {
		backdrop-filter: blur(10px);
		background: rgba(255, 255, 255, 0.95) !important;
	}

	.map-legend {
		position: absolute;
		bottom: 10px;
		right: 10px;
		z-index: 1000;
		max-width: 200px;
	}

	.legend-panel {
		backdrop-filter: blur(10px);
		background: rgba(255, 255, 255, 0.95) !important;
	}

	.legend-item {
		align-items: center;
	}

	.legend-color {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		border: 2px solid white;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
	}

	.device-info {
		margin-bottom: 16px;
	}

	.info-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 8px;
	}

	.label {
		font-weight: 500;
		color: rgba(0, 0, 0, 0.7);
	}

	.value {
		font-weight: 600;
	}

	.measurements {
		margin-top: 16px;
	}

	/* Custom marker styles */
	:deep(.custom-marker) {
		background: transparent !important;
		border: none !important;
	}

	/* Popup styles */
	:deep(.leaflet-popup-content) {
		margin: 8px 12px !important;
		font-family: 'Roboto', sans-serif !important;
	}

	:deep(.leaflet-popup-content-wrapper) {
		border-radius: 8px !important;
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
	}
</style>
