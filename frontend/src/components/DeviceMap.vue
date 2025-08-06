<template>
	<div class="device-map">
		<div ref="mapContainer" class="map-container" :style="`height: ${height}px; width: 100%;`"></div>

		<!-- Map Controls -->
		<div class="map-controls mt-2 d-flex align-center justify-space-between">
			<div class="d-flex align-center ga-2">
				<v-btn icon="mdi-plus" size="small" variant="text" @click="zoomIn" title="Zoom In"></v-btn>
				<v-btn icon="mdi-minus" size="small" variant="text" @click="zoomOut" title="Zoom Out"></v-btn>
				<v-btn icon="mdi-fit-to-screen" size="small" variant="text" @click="resetZoom" title="Reset View"></v-btn>
			</div>
			<div class="d-flex align-center ga-2">
				<v-switch v-model="showLabels" density="compact" label="Labels" hide-details></v-switch>
				<v-switch v-model="showGrid" density="compact" label="Grid" hide-details></v-switch>
			</div>
		</div>

		<!-- Map Legend -->
		<div class="map-legend mt-3 pa-3">
			<div class="text-subtitle-2 font-weight-bold mb-2">Device Status</div>
			<div class="d-flex align-center flex-wrap gap-3">
				<div class="d-flex align-center">
					<div class="legend-marker online"></div>
					<span class="text-caption ml-2">Online ({{ onlineDevices.length }})</span>
				</div>
				<div class="d-flex align-center">
					<div class="legend-marker offline"></div>
					<span class="text-caption ml-2">Offline ({{ offlineDevices.length }})</span>
				</div>
				<div class="d-flex align-center">
					<div class="legend-marker selected"></div>
					<span class="text-caption ml-2">Selected</span>
				</div>
			</div>
		</div>

		<!-- Device List -->
		<v-divider class="my-3"></v-divider>
		<div class="device-list">
			<div class="text-subtitle-2 font-weight-bold mb-2">Device Quick Access</div>
			<v-row dense>
				<v-col cols="12" v-for="device in devices" :key="device.id">
					<v-card :variant="selectedDevice === device.id ? 'elevated' : 'outlined'"
						:color="selectedDevice === device.id ? 'primary' : 'default'" 
						class="device-card" @click="selectDevice(device.id)">
						<v-card-text class="pa-2">
							<div class="d-flex align-center w-100">
								<v-avatar :color="device.status === 'online' ? 'success' : 'error'" size="12" class="mr-2">
									<v-icon :icon="device.status === 'online' ? 'mdi-wifi' : 'mdi-wifi-off'" size="8"></v-icon>
								</v-avatar>
								<div class="flex-grow-1">
									<div class="text-caption font-weight-bold">{{ device.name }}</div>
									<div class="text-caption text-medium-emphasis">{{ device.location.name }}</div>
									<div class="text-caption text-medium-emphasis">
										{{ device.location.coordinates.lat.toFixed(4) }}, {{ device.location.coordinates.lng.toFixed(4) }}
									</div>
								</div>
								<div class="text-right">
									<div class="text-caption font-weight-bold">{{ device.batteryLevel }}%</div>
									<v-progress-linear 
										:model-value="device.batteryLevel" 
										:color="getBatteryColor(device.batteryLevel)"
										height="4" 
										rounded 
										class="mt-1"
										style="width: 40px;">
									</v-progress-linear>
								</div>
							</div>
						</v-card-text>
					</v-card>
				</v-col>
			</v-row>
		</div>

		<!-- Device Details Modal -->
		<v-dialog v-model="showDeviceDetails" max-width="500">
			<v-card v-if="selectedDeviceData">
				<v-card-title class="d-flex align-center justify-space-between">
					<span>{{ selectedDeviceData.name }}</span>
					<v-btn icon="mdi-close" variant="text" @click="showDeviceDetails = false"></v-btn>
				</v-card-title>
				<v-divider></v-divider>
				<v-card-text class="pa-4">
					<v-row>
						<v-col cols="12" md="6">
							<div class="text-subtitle-2 font-weight-bold mb-2">Device Information</div>
							<v-list density="compact">
								<v-list-item>
									<v-list-item-title>Device ID</v-list-item-title>
									<v-list-item-subtitle>{{ selectedDeviceData.id }}</v-list-item-subtitle>
								</v-list-item>
								<v-list-item>
									<v-list-item-title>Location</v-list-item-title>
									<v-list-item-subtitle>{{ selectedDeviceData.location.name }}</v-list-item-subtitle>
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
									<template v-slot:subtitle>
										<v-chip :color="selectedDeviceData.status === 'online' ? 'success' : 'error'" size="small">
											{{ selectedDeviceData.status }}
										</v-chip>
									</template>
								</v-list-item>
								<v-list-item>
									<v-list-item-title>Battery Level</v-list-item-title>
									<v-list-item-subtitle>{{ selectedDeviceData.batteryLevel }}%</v-list-item-subtitle>
								</v-list-item>
							</v-list>
						</v-col>
						<v-col cols="12" md="6" v-if="getDeviceSensorData(selectedDeviceData.id)">
							<div class="text-subtitle-2 font-weight-bold mb-2">Latest Readings</div>
							<v-list density="compact">
								<v-list-item>
									<v-list-item-title>Air Quality Index</v-list-item-title>
									<v-list-item-subtitle>
										<v-chip :color="getAQIColor(getDeviceSensorData(selectedDeviceData.id).measurements.aqi)" size="small">
											{{ Math.round(getDeviceSensorData(selectedDeviceData.id).measurements.aqi) }}
										</v-chip>
									</v-list-item-subtitle>
								</v-list-item>
								<v-list-item>
									<v-list-item-title>PM2.5</v-list-item-title>
									<v-list-item-subtitle>{{ Math.round(getDeviceSensorData(selectedDeviceData.id).measurements.pm25) }} μg/m³</v-list-item-subtitle>
								</v-list-item>
								<v-list-item>
									<v-list-item-title>Temperature</v-list-item-title>
									<v-list-item-subtitle>{{ Math.round(getDeviceSensorData(selectedDeviceData.id).measurements.temperature) }}°C</v-list-item-subtitle>
								</v-list-item>
								<v-list-item>
									<v-list-item-title>Humidity</v-list-item-title>
									<v-list-item-subtitle>{{ Math.round(getDeviceSensorData(selectedDeviceData.id).measurements.humidity) }}%</v-list-item-subtitle>
								</v-list-item>
							</v-list>
						</v-col>
					</v-row>
				</v-card-text>
			</v-card>
		</v-dialog>
	</div>
</template>

<script lang="ts" setup>
	import * as d3 from 'd3'
	import { computed, nextTick, onMounted, ref, watch } from 'vue'
	import { useAppStore } from '~/stores/app'

	interface Device {
		id: string
		name: string
		location: {
			name: string
			coordinates: { lat: number; lng: number }
		}
		status: 'online' | 'offline'
		batteryLevel: number
	}

	interface Props {
		devices: Device[]
		selectedDevice: string
		height?: number
		showControls?: boolean
	}

	interface Emits {
		(e: 'device-selected', deviceId: string): void
		(e: 'device-details', device: Device): void
	}

	const props = withDefaults(defineProps<Props>(), {
		height: 300,
		showControls: true
	})
	const emit = defineEmits<Emits>()
	const appStore = useAppStore()

	const mapContainer = ref<HTMLElement>()
	const showLabels = ref(true)
	const showGrid = ref(false)
	const showDeviceDetails = ref(false)
	const selectedDeviceData = ref<Device | null>(null)

	// SVG and map elements
	let svg: d3.Selection<SVGGElement, unknown, null, undefined>
	let projection: d3.GeoProjection
	let zoom: d3.ZoomBehavior<SVGSVGElement, unknown>
	let worldMap: any
	
	// Computed properties
	const onlineDevices = computed(() => props.devices.filter(d => d.status === 'online'))
	const offlineDevices = computed(() => props.devices.filter(d => d.status === 'offline'))

	const initMap = async () => {
		if (!mapContainer.value || props.devices.length === 0) return

		const container = d3.select(mapContainer.value)
		container.selectAll("*").remove()

		const containerRect = mapContainer.value.getBoundingClientRect()
		const width = containerRect.width || 800
		const height = props.height || 300

		// Create projection - using Natural Earth for better world visualization
		projection = d3.geoNaturalEarth1()
			.scale(width / 6.5)
			.translate([width / 2, height / 2])

		const path = d3.geoPath().projection(projection)

		const svgContainer = container
			.append("svg")
			.attr("width", width)
			.attr("height", height)
			.style("background", "linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)")
			.style("border-radius", "8px")

		svg = svgContainer.append("g")

		// Add zoom behavior
		zoom = d3.zoom<SVGSVGElement, unknown>()
			.scaleExtent([0.5, 8])
			.on('zoom', (event) => {
				svg.attr('transform', event.transform)
			})

		svgContainer.call(zoom)

		// Load and render world map
		try {
			// Using a simple world topology - you can replace with more detailed data
			await loadWorldMap(path)
		} catch (error) {
			console.warn('Could not load world map, using fallback')
			createFallbackMap(width, height)
		}

		// Add grid if enabled
		if (showGrid.value) {
			addGridBackground(width, height)
		}

		// Add device markers
		addDeviceMarkers()
	}

	const loadWorldMap = async (path: d3.GeoPath) => {
		// Simple world boundaries - you can replace with topojson for more detail
		const worldGeoJSON = {
			type: "FeatureCollection",
			features: [
				{
					type: "Feature",
					properties: { name: "World" },
					geometry: {
						type: "Polygon",
						coordinates: [[
							[-180, -90], [180, -90], [180, 90], [-180, 90], [-180, -90]
						]]
					}
				}
			]
		}

		// Add continents as simple shapes for visual reference
		const continents = [
			// North America
			{ name: "North America", coords: [[-130, 20], [-60, 20], [-60, 70], [-130, 70], [-130, 20]] },
			// Europe
			{ name: "Europe", coords: [[-10, 35], [40, 35], [40, 70], [-10, 70], [-10, 35]] },
			// Asia
			{ name: "Asia", coords: [[40, 10], [180, 10], [180, 70], [40, 70], [40, 10]] },
			// Africa
			{ name: "Africa", coords: [[-20, -35], [50, -35], [50, 35], [-20, 35], [-20, -35]] },
			// South America
			{ name: "South America", coords: [[-80, -55], [-35, -55], [-35, 15], [-80, 15], [-80, -55]] },
			// Australia
			{ name: "Australia", coords: [[110, -45], [155, -45], [155, -10], [110, -10], [110, -45]] }
		]

		svg.selectAll(".continent")
			.data(continents)
			.enter()
			.append("path")
			.attr("class", "continent")
			.attr("d", d => {
				const coordinates = d.coords.map(coord => projection(coord as [number, number]))
				return "M" + coordinates.join("L") + "Z"
			})
			.style("fill", "#f5f5f5")
			.style("stroke", "#ddd")
			.style("stroke-width", 1)
			.style("opacity", 0.7)
	}

	const createFallbackMap = (width: number, height: number) => {
		// Create a simple grid-based fallback map
		svg.append("rect")
			.attr("width", width)
			.attr("height", height)
			.style("fill", "#f8f9fa")
			.style("stroke", "#dee2e6")
			.style("stroke-width", 1)
	}

	const addGridBackground = (width: number, height: number) => {
		const gridSize = 30

		// Vertical lines
		for (let x = 0; x <= width; x += gridSize) {
			svg.append("line")
				.attr("x1", x)
				.attr("y1", 0)
				.attr("x2", x)
				.attr("y2", height)
				.style("stroke", "#e0e0e0")
				.style("stroke-width", 0.5)
				.style("opacity", 0.5)
		}

		// Horizontal lines
		for (let y = 0; y <= height; y += gridSize) {
			svg.append("line")
				.attr("x1", 0)
				.attr("y1", y)
				.attr("x2", width)
				.attr("y2", y)
				.style("stroke", "#e0e0e0")
				.style("stroke-width", 0.5)
				.style("opacity", 0.5)
		}
	}

	const addDeviceMarkers = () => {
		if (!svg || !projection) return

		// Remove existing markers
		svg.selectAll(".device-marker").remove()

		const markers = svg.selectAll(".device-marker")
			.data(props.devices, (d: any) => d.id)

		const markerEnter = markers.enter()
			.append("g")
			.attr("class", "device-marker")
			.style("cursor", "pointer")
			.on("click", (_event, d) => {
				selectDevice(d.id)
				showDeviceDetailsModal(d)
			})
			.on("mouseover", function(_event, d) {
				showTooltip(d, _event)
				d3.select(this).select(".marker-outer")
					.transition()
					.duration(200)
					.attr("r", 16)
			})
			.on("mousemove", function(event) {
				updateTooltipPosition(event)
			})
			.on("mouseout", function() {
				hideTooltip()
				d3.select(this).select(".marker-outer")
					.transition()
					.duration(200)
					.attr("r", 12)
			})

		// Add marker elements
		const markerGroups = markerEnter

		// Outer ring with glow effect
		markerGroups.append("circle")
			.attr("class", "marker-outer")
			.attr("r", 0)
			.style("stroke-width", 3)
			.style("fill", "white")
			.style("filter", "drop-shadow(0 4px 8px rgba(0,0,0,0.3))")
			.transition()
			.duration(500)
			.delay((_d, i) => i * 100)
			.attr("r", 12)

		// Inner circle with status color
		markerGroups.append("circle")
			.attr("class", "marker-inner")
			.attr("r", 0)
			.style("stroke-width", 2)
			.style("stroke", "white")
			.transition()
			.duration(500)
			.delay((_d, i) => i * 100)
			.attr("r", 8)

		// Device icon
		markerGroups.append("text")
			.attr("class", "marker-icon")
			.attr("text-anchor", "middle")
			.attr("dominant-baseline", "middle")
			.style("font-family", "Material Design Icons")
			.style("font-size", "12px")
			.style("fill", "white")
			.style("pointer-events", "none")
			.text("󰤨") // mdi-wifi icon
			.style("opacity", 0)
			.transition()
			.duration(500)
			.delay((_d, i) => i * 100 + 300)
			.style("opacity", 1)

		// Device labels (if enabled)
		if (showLabels.value) {
			const labelGroup = markerGroups.append("g")
				.attr("class", "marker-label-group")
				.attr("transform", "translate(0, 25)")
				.style("opacity", 0)

			labelGroup.append("rect")
				.attr("class", "label-background")
				.attr("rx", 6)
				.attr("ry", 6)
				.style("fill", "rgba(0, 0, 0, 0.8)")
				.style("stroke", "white")
				.style("stroke-width", 1)

			labelGroup.append("text")
				.attr("class", "marker-label")
				.attr("text-anchor", "middle")
				.attr("y", 0)
				.attr("dy", "0.35em")
				.style("font-size", "10px")
				.style("font-weight", "bold")
				.style("fill", "white")
				.style("pointer-events", "none")
				.text(d => d.name.split(' ')[0])

			// Adjust label background size
			labelGroup.each(function() {
				const text = d3.select(this).select('.marker-label')
				const bbox = (text.node() as SVGTextElement)?.getBBox()
				if (bbox) {
					d3.select(this).select('.label-background')
						.attr('x', bbox.x - 4)
						.attr('y', bbox.y - 2)
						.attr('width', bbox.width + 8)
						.attr('height', bbox.height + 4)
				}
			})

			labelGroup
				.transition()
				.duration(500)
				.delay((_d, i) => i * 100 + 400)
				.style("opacity", 1)
		}

		// Position all markers
		const allMarkers = markerGroups.merge(markers as any)
		
		allMarkers
			.transition()
			.duration(750)
			.attr("transform", d => {
				const coords = projection([d.location.coordinates.lng, d.location.coordinates.lat])
				return coords ? `translate(${coords[0]}, ${coords[1]})` : "translate(0,0)"
			})

		// Update marker colors
		updateMarkerStyles()

		// Remove old markers
		markers.exit()
			.transition()
			.duration(300)
			.style("opacity", 0)
			.attr("transform", "scale(0)")
			.remove()
	}

	const updateMarkerStyles = () => {
		if (!svg) return

		svg.selectAll(".marker-outer")
			.transition()
			.duration(300)
			.style("stroke", d => {
				if (d.id === props.selectedDevice) return "#1976d2"
				return d.status === 'online' ? "#4caf50" : "#f44336"
			})

		svg.selectAll(".marker-inner")
			.transition()
			.duration(300)
			.style("fill", d => {
				if (d.id === props.selectedDevice) return "#1976d2"
				return d.status === 'online' ? "#4caf50" : "#f44336"
			})

		// Add pulse animation for selected device
		svg.selectAll(".marker-outer")
			.classed("pulse", d => d.id === props.selectedDevice)
	}

	const showTooltip = (device: Device, event: any) => {
		const sensorData = getDeviceSensorData(device.id)
		
		const tooltip = d3.select("body").append("div")
			.attr("class", "map-tooltip")
			.style("position", "absolute")
			.style("background", "rgba(0, 0, 0, 0.9)")
			.style("color", "white")
			.style("padding", "12px")
			.style("border-radius", "8px")
			.style("font-size", "12px")
			.style("pointer-events", "none")
			.style("z-index", "1000")
			.style("max-width", "200px")
			.style("box-shadow", "0 4px 12px rgba(0,0,0,0.3)")
			.style("opacity", "0")

		const content = `
			<div style="font-weight: bold; margin-bottom: 4px;">${device.name}</div>
			<div style="margin-bottom: 2px;">📍 ${device.location.name}</div>
			<div style="margin-bottom: 2px;">🔋 ${device.batteryLevel}%</div>
			<div style="margin-bottom: 2px;">📡 ${device.status}</div>
			${sensorData ? `
				<div style="border-top: 1px solid #333; margin-top: 6px; padding-top: 6px;">
					<div>AQI: ${Math.round(sensorData.measurements.aqi)}</div>
					<div>PM2.5: ${Math.round(sensorData.measurements.pm25)} μg/m³</div>
					<div>Temp: ${Math.round(sensorData.measurements.temperature)}°C</div>
				</div>
			` : ''}
		`

		tooltip.html(content)
			.transition()
			.duration(200)
			.style("opacity", "1")

		updateTooltipPosition(event)
	}

	const updateTooltipPosition = (event: any) => {
		d3.select(".map-tooltip")
			.style("left", (event.pageX + 10) + "px")
			.style("top", (event.pageY - 10) + "px")
	}

	const hideTooltip = () => {
		d3.select(".map-tooltip").remove()
	}

	const selectDevice = (deviceId: string) => {
		emit('device-selected', deviceId)
	}

	const showDeviceDetailsModal = (device: Device) => {
		selectedDeviceData.value = device
		showDeviceDetails.value = true
		emit('device-details', device)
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

	const getDeviceSensorData = (deviceId: string) => {
		return appStore.sensorData.get(deviceId)
	}

	// Map control methods
	const zoomIn = () => {
		const svgContainer = d3.select(mapContainer.value).select('svg')
		svgContainer.transition().duration(300).call(
			zoom.scaleBy as any, 1.5
		)
	}

	const zoomOut = () => {
		const svgContainer = d3.select(mapContainer.value).select('svg')
		svgContainer.transition().duration(300).call(
			zoom.scaleBy as any, 1 / 1.5
		)
	}

	const resetZoom = () => {
		const svgContainer = d3.select(mapContainer.value).select('svg')
		svgContainer.transition().duration(500).call(
			zoom.transform as any,
			d3.zoomIdentity
		)
	}

	// Watch for changes
	watch(() => props.devices, () => {
		nextTick(() => {
			if (props.devices.length > 0) {
				initMap()
			}
		})
	}, { deep: true })

	watch(() => props.selectedDevice, () => {
		nextTick(() => {
			if (svg) {
				updateMarkerStyles()
			}
		})
	})

	watch(() => showLabels.value, () => {
		nextTick(() => initMap())
	})

	watch(() => showGrid.value, () => {
		nextTick(() => initMap())
	})

	// Handle window resize
	const handleResize = () => {
		nextTick(() => {
			if (mapContainer.value && props.devices.length > 0) {
				initMap()
			}
		})
	}

	onMounted(() => {
		nextTick(() => {
			if (props.devices.length > 0) {
				initMap()
			}
			window.addEventListener('resize', handleResize)
		})
	})
</script>

	const initMap = () => {
		if (!mapContainer.value || props.devices.length === 0) return

		const container = d3.select(mapContainer.value)
		container.selectAll("*").remove()

		const containerRect = mapContainer.value.getBoundingClientRect()
		const width = containerRect.width || 400
		const height = 300

		// Calculate bounds from device coordinates with padding
		const lats = props.devices.map(d => d.location.coordinates.lat)
		const lngs = props.devices.map(d => d.location.coordinates.lng)

		const padding = 0.02
		const minLat = Math.min(...lats) - padding
		const maxLat = Math.max(...lats) + padding
		const minLng = Math.min(...lngs) - padding
		const maxLng = Math.max(...lngs) + padding

		mapBounds = [[minLng, minLat], [maxLng, maxLat]]

		// Create projection with better fitting
		projection = d3.geoMercator()
			.fitSize([width, height], {
				type: "Polygon",
				coordinates: [[
					[minLng, minLat],
					[maxLng, minLat],
					[maxLng, maxLat],
					[minLng, maxLat],
					[minLng, minLat]
				]]
			})

		const svgContainer = container
			.append("svg")
			.attr("width", width)
			.attr("height", height)
			.style("background", "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)")
			.style("border-radius", "8px")

		svg = svgContainer.append("g")

		// Add interactive grid background
		addGridBackground(width, height)

		// Add map boundaries with better styling
		addMapBoundaries()

		// Add devices with enhanced visuals
		addDeviceMarkers()

		// Add zoom and pan behavior
		const zoom = d3.zoom()
			.scaleExtent([0.5, 3])
			.on('zoom', (event) => {
				svg.attr('transform', event.transform)
			})

		svgContainer.call(zoom)
	}

	const addGridBackground = (width: number, height: number) => {
		const gridSize = 20

		// Vertical lines
		for (let x = 0; x <= width; x += gridSize) {
			svg.append("line")
				.attr("x1", x)
				.attr("y1", 0)
				.attr("x2", x)
				.attr("y2", height)
				.style("stroke", "#e0e0e0")
				.style("stroke-width", 0.5)
		}

		// Horizontal lines
		for (let y = 0; y <= height; y += gridSize) {
			svg.append("line")
				.attr("x1", 0)
				.attr("y1", y)
				.attr("x2", width)
				.attr("y2", y)
				.style("stroke", "#e0e0e0")
				.style("stroke-width", 0.5)
		}
	}

	const addMapBoundaries = () => {
		if (!mapBounds) return

		const path = d3.geoPath().projection(projection)

		// Add boundary rectangle
		svg.append("path")
			.datum({
				type: "Polygon",
				coordinates: [[
					[mapBounds[0][0], mapBounds[0][1]],
					[mapBounds[1][0], mapBounds[0][1]],
					[mapBounds[1][0], mapBounds[1][1]],
					[mapBounds[0][0], mapBounds[1][1]],
					[mapBounds[0][0], mapBounds[0][1]]
				]]
			})
			.attr("d", path)
			.style("fill", "none")
			.style("stroke", "#1976d2")
			.style("stroke-width", 2)
			.style("stroke-dasharray", "5,5")
	}

	const addDeviceMarkers = () => {
		if (!svg) return

		const markers = svg.selectAll(".device-marker")
			.data(props.devices, (d: any) => d.id)

		const markerEnter = markers.enter()
			.append("g")
			.attr("class", "device-marker")
			.style("cursor", "pointer")
			.on("click", (_event, d) => {
				emit('device-selected', d.id)
			})
			.on("mouseover", function(_event, d) {
				// Show tooltip
				const tooltip = d3.select("body").append("div")
					.attr("class", "map-tooltip")
					.style("position", "absolute")
					.style("background", "rgba(0, 0, 0, 0.8)")
					.style("color", "white")
					.style("padding", "8px 12px")
					.style("border-radius", "4px")
					.style("font-size", "12px")
					.style("pointer-events", "none")
					.style("z-index", "1000")
					.style("opacity", "0")

				tooltip.html(`
					<div><strong>${d.name}</strong></div>
					<div>Location: ${d.location.name}</div>
					<div>Status: ${d.status}</div>
					<div>Battery: ${d.batteryLevel}%</div>
				`)
				.transition()
				.duration(200)
				.style("opacity", "1")

				d3.select(this).select(".marker-outer")
					.transition()
					.duration(200)
					.attr("r", 16)
			})
			.on("mousemove", function(event) {
				d3.select(".map-tooltip")
					.style("left", (event.pageX + 10) + "px")
					.style("top", (event.pageY - 10) + "px")
			})
			.on("mouseout", function() {
				d3.select(".map-tooltip").remove()
				d3.select(this).select(".marker-outer")
					.transition()
					.duration(200)
					.attr("r", 12)
			})

		// Add marker circle (outer) with glow effect
		markerEnter.append("circle")
			.attr("class", "marker-outer")
			.attr("r", 0)
			.style("stroke-width", 3)
			.style("fill", "white")
			.style("filter", "drop-shadow(0 2px 4px rgba(0,0,0,0.3))")
			.transition()
			.duration(500)
			.delay((_d, i) => i * 100)
			.attr("r", 12)

		// Add marker circle (inner) with pulse effect
		markerEnter.append("circle")
			.attr("class", "marker-inner")
			.attr("r", 0)
			.style("stroke-width", 0)
			.transition()
			.duration(500)
			.delay((_d, i) => i * 100)
			.attr("r", 6)

		// Add device icon with better styling
		markerEnter.append("text")
			.attr("class", "marker-icon")
			.attr("text-anchor", "middle")
			.attr("dominant-baseline", "middle")
			.style("font-family", "Material Design Icons")
			.style("font-size", "14px")
			.style("fill", "white")
			.style("opacity", 0)
			.text("󰤨") // mdi-wifi icon
			.transition()
			.duration(500)
			.delay((_d, i) => i * 100 + 300)
			.style("opacity", 1)

		// Add device label with background
		const labelGroup = markerEnter.append("g")
			.attr("class", "marker-label-group")
			.attr("transform", "translate(0, 25)")
			.style("opacity", 0)

		labelGroup.append("rect")
			.attr("class", "label-background")
			.attr("rx", 8)
			.attr("ry", 8)
			.style("fill", "rgba(0, 0, 0, 0.7)")
			.style("stroke", "white")
			.style("stroke-width", 1)

		labelGroup.append("text")
			.attr("class", "marker-label")
			.attr("text-anchor", "middle")
			.attr("y", 0)
			.attr("dy", "0.35em")
			.style("font-size", "10px")
			.style("font-weight", "bold")
			.style("fill", "white")
			.text(d => d.name.split(' ')[0])

		// Adjust label background size
		labelGroup.each(function(d) {
			const text = d3.select(this).select('.marker-label')
			const bbox = (text.node() as SVGTextElement)?.getBBox()
			if (bbox) {
				d3.select(this).select('.label-background')
					.attr('x', bbox.x - 4)
					.attr('y', bbox.y - 2)
					.attr('width', bbox.width + 8)
					.attr('height', bbox.height + 4)
			}
		})

		markerEnter.select(".marker-label-group")
			.transition()
			.duration(500)
			.delay((_d, i) => i * 100 + 400)
			.style("opacity", 1)

		// Update positions and styles for all markers
		const allMarkers = markerEnter.merge(markers as any)

		allMarkers
			.transition()
			.duration(750)
			.attr("transform", d => {
				const coords = projection([d.location.coordinates.lng, d.location.coordinates.lat])
				return coords ? `translate(${coords[0]}, ${coords[1]})` : "translate(0,0)"
			})

		// Update marker colors based on status and selection
		allMarkers.select(".marker-outer")
			.transition()
			.duration(300)
			.style("stroke", d => {
				if (d.id === props.selectedDevice) return "#1976d2"
				return d.status === 'online' ? "#4caf50" : "#f44336"
			})

		allMarkers.select(".marker-inner")
			.transition()
			.duration(300)
			.style("fill", d => {
				if (d.id === props.selectedDevice) return "#1976d2"
				return d.status === 'online' ? "#4caf50" : "#f44336"
			})

		// Add pulse animation for selected device
		allMarkers.select(".marker-outer")
			.classed("pulse", d => d.id === props.selectedDevice)

		// Add status indicator ring for better visibility
		const statusRing = allMarkers.selectAll(".status-ring")
			.data(d => [d])

		statusRing.enter()
			.append("circle")
			.attr("class", "status-ring")
			.attr("r", 18)
			.style("fill", "none")
			.style("stroke-width", 2)
			.style("stroke-dasharray", "3,3")
			.style("opacity", 0.6)
			.merge(statusRing)
			.transition()
			.duration(300)
			.style("stroke", d => d.status === 'online' ? "#4caf50" : "#f44336")

		// Remove old markers
		markers.exit()
			.transition()
			.duration(300)
			.style("opacity", 0)
			.attr("transform", "scale(0)")
			.remove()
	}

	// Watch for changes
	watch(() => props.devices, () => {
		nextTick(() => {
			if (props.devices.length > 0) {
				initMap()
			}
		})
	}, { deep: true })

	watch(() => props.selectedDevice, () => {
		nextTick(() => {
			if (svg) {
				addDeviceMarkers()
			}
		})
	})

	// Handle window resize
	const handleResize = () => {
		nextTick(() => {
			if (mapContainer.value && props.devices.length > 0) {
				initMap()
			}
		})
	}

	onMounted(() => {
		nextTick(() => {
			if (props.devices.length > 0) {
				initMap()
			}
			window.addEventListener('resize', handleResize)
		})
	})
</script>

<style scoped>
	.device-map {
		width: 100%;
	}

	.map-container {
		border: 1px solid #e0e0e0;
		border-radius: 8px;
		overflow: hidden;
		background: #f8f9fa;
		position: relative;
	}

	.map-controls {
		background: rgba(255, 255, 255, 0.9);
		border-radius: 8px;
		padding: 8px;
		backdrop-filter: blur(8px);
	}

	.map-legend {
		background: rgba(0, 0, 0, 0.02);
		border-radius: 8px;
		border: 1px solid #e0e0e0;
	}

	.legend-marker {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		border: 2px solid white;
		box-shadow: 0 2px 4px rgba(0,0,0,0.2);
	}

	.legend-marker.online {
		background-color: #4caf50;
	}

	.legend-marker.offline {
		background-color: #f44336;
	}

	.legend-marker.selected {
		background-color: #1976d2;
	}

	.device-list {
		max-height: 250px;
		overflow-y: auto;
	}

	.device-card {
		cursor: pointer;
		transition: all 0.3s ease;
		border-radius: 8px;
	}

	.device-card:hover {
		transform: translateY(-1px);
		box-shadow: 0 4px 8px rgba(0,0,0,0.1);
	}

	:deep(.pulse) {
		animation: pulse 2s infinite;
	}

	@keyframes pulse {
		0% {
			opacity: 1;
			transform: scale(1);
		}
		50% {
			opacity: 0.7;
			transform: scale(1.2);
		}
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}

	:deep(.marker-outer:hover) {
		transform: scale(1.2);
		transition: transform 0.2s ease;
	}

	:deep(.map-tooltip) {
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		line-height: 1.4;
	}

	/* Responsive design */
	@media (max-width: 768px) {
		.map-container {
			height: 250px !important;
		}

		.device-list {
			max-height: 150px;
		}

		.map-controls {
			flex-direction: column;
			gap: 8px;
		}

		.legend-marker {
			width: 12px;
			height: 12px;
		}
	}

	@media (max-width: 480px) {
		.map-container {
			height: 200px !important;
		}

		.device-list {
			max-height: 120px;
		}
	}
</style>
