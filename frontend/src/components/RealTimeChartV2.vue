<template>
  <div class="enhanced-real-time-chart">
    <!-- Chart Header with Controls -->
    <div class="chart-header mb-4">
      <div class="d-flex align-center justify-space-between flex-wrap">
        <div class="chart-title-section">
          <h3 class="text-h6 font-weight-bold mb-1">Real-time Analytics</h3>
          <p class="text-caption text-medium-emphasis">Live sensor data visualization</p>
        </div>

        <div class="chart-controls d-flex align-center ga-3">
          <!-- Metric Selector -->
          <v-select
            v-model="selectedMetrics"
            density="compact"
            item-title="label"
            item-value="key"
            :items="availableMetrics"
            label="Metrics"
            multiple
            chips
            closable-chips
            variant="outlined"
            style="min-width: 200px"
          />

          <!-- Time Range Selector -->
          <v-select
            v-model="timeRange"
            density="compact"
            item-title="label"
            item-value="value"
            :items="timeRanges"
            label="Time Range"
            variant="outlined"
            style="min-width: 120px"
          />

          <!-- Chart Type Selector -->
          <v-btn-toggle v-model="chartType" mandatory variant="outlined" density="compact">
            <v-btn value="line" icon="mdi-chart-line" />
            <v-btn value="area" icon="mdi-chart-areaspline" />
            <v-btn value="bar" icon="mdi-chart-bar" />
          </v-btn-toggle>

          <!-- Fullscreen Toggle -->
          <v-btn
            icon="mdi-fullscreen"
            variant="outlined"
            density="compact"
            @click="toggleFullscreen"
          />
        </div>
      </div>
    </div>

    <!-- Live Data Indicators -->
    <div class="live-indicators mb-4">
      <v-row>
        <v-col
          v-for="metric in selectedMetrics.slice(0, 4)"
          :key="metric"
          cols="12"
          sm="6"
          md="3"
        >
          <v-card class="live-indicator" variant="tonal" :color="getMetricColor(metric)">
            <v-card-text class="pa-4">
              <div class="d-flex align-center justify-space-between">
                <div>
                  <div class="text-h6 font-weight-bold">
                    {{ getLatestValue(metric) }}
                  </div>
                  <div class="text-caption text-medium-emphasis">
                    {{ getMetricLabel(metric) }}
                  </div>
                </div>
                <v-icon
                  :icon="getMetricIcon(metric)"
                  size="32"
                  :color="getMetricColor(metric)"
                />
              </div>

              <!-- Mini trend indicator -->
              <div class="trend-indicator mt-2">
                <v-icon
                  :icon="getTrendIcon(metric)"
                  size="16"
                  :color="getTrendColor(metric)"
                  class="me-1"
                />
                <span class="text-caption">{{ getTrendValue(metric) }}%</span>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </div>

    <!-- Main Chart Container -->
    <v-card class="chart-container" :class="{ 'fullscreen': isFullscreen }" variant="elevated">
      <v-card-text class="pa-0">
        <div ref="chartElement" :style="{ height: chartHeight + 'px', width: '100%' }" />
      </v-card-text>

      <!-- Chart Footer with Legend and Statistics -->
      <v-card-actions class="chart-footer">
        <div class="chart-legend d-flex align-center flex-wrap ga-4">
          <div
            v-for="metric in selectedMetrics"
            :key="metric"
            class="legend-item d-flex align-center"
          >
            <div
              class="legend-color"
              :style="{ backgroundColor: getMetricColor(metric) }"
            />
            <span class="text-body-2 ml-2">{{ getMetricLabel(metric) }}</span>
            <v-chip
              size="x-small"
              class="ml-2"
              variant="text"
              :color="getMetricColor(metric)"
            >
              {{ getAverageValue(metric) }}
            </v-chip>
          </div>
        </div>

        <v-spacer />

        <div class="chart-actions d-flex align-center ga-2">
          <v-tooltip text="Export Chart">
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                icon="mdi-download"
                size="small"
                variant="text"
                @click="exportChart"
              />
            </template>
          </v-tooltip>

          <v-tooltip text="Refresh Data">
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                icon="mdi-refresh"
                size="small"
                variant="text"
                :loading="refreshing"
                @click="refreshData"
              />
            </template>
          </v-tooltip>

          <v-tooltip text="Auto Refresh">
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                :icon="autoRefresh ? 'mdi-pause' : 'mdi-play'"
                size="small"
                variant="text"
                :color="autoRefresh ? 'success' : 'grey'"
                @click="toggleAutoRefresh"
              />
            </template>
          </v-tooltip>
        </div>
      </v-card-actions>
    </v-card>

    <!-- Data Table Toggle -->
    <v-card v-if="showDataTable" class="mt-4" variant="outlined">
      <v-card-title class="d-flex align-center justify-space-between">
        <span>Raw Data</span>
        <v-btn
          icon="mdi-close"
          size="small"
          variant="text"
          @click="showDataTable = false"
        />
      </v-card-title>
      <v-card-text>
        <v-data-table
          :headers="dataTableHeaders"
          :items="formattedData"
          :items-per-page="10"
          density="compact"
        />
      </v-card-text>
    </v-card>

    <!-- Quick Actions FAB -->
    <v-btn
      class="chart-fab"
      color="primary"
      icon="mdi-plus"
      location="bottom end"
      position="fixed"
      size="large"
    >
      <v-icon icon="mdi-plus" />

      <v-menu activator="parent" location="top">
        <v-list>
          <v-list-item @click="showDataTable = !showDataTable" prepend-icon="mdi-table">
            <v-list-item-title>Toggle Data Table</v-list-item-title>
          </v-list-item>
          <v-list-item @click="addAnnotation" prepend-icon="mdi-marker">
            <v-list-item-title>Add Annotation</v-list-item-title>
          </v-list-item>
          <v-list-item @click="createAlert" prepend-icon="mdi-bell-plus">
            <v-list-item-title>Create Alert</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-menu>
    </v-btn>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import * as d3 from 'd3'
import { useAppStore } from '~/stores/app'

interface Props {
  data?: any[]
  height?: number
}

const props = withDefaults(defineProps<Props>(), {
  data: () => [],
  height: 400
})

const appStore = useAppStore()

// Reactive state
const chartElement = ref<HTMLElement>()
const selectedMetrics = ref(['pm25', 'aqi', 'temperature'])
const timeRange = ref('1h')
const chartType = ref('line')
const isFullscreen = ref(false)
const autoRefresh = ref(true)
const refreshing = ref(false)
const showDataTable = ref(false)

// Chart configuration
const availableMetrics = [
  { key: 'pm25', label: 'PM2.5 (μg/m³)', icon: 'mdi-molecule', color: 'orange' },
  { key: 'pm10', label: 'PM10 (μg/m³)', icon: 'mdi-molecule', color: 'deep-orange' },
  { key: 'aqi', label: 'Air Quality Index', icon: 'mdi-air-filter', color: 'blue' },
  { key: 'temperature', label: 'Temperature (°C)', icon: 'mdi-thermometer', color: 'red' },
  { key: 'humidity', label: 'Humidity (%)', icon: 'mdi-water-percent', color: 'cyan' },
  { key: 'co2', label: 'CO2 (ppm)', icon: 'mdi-molecule-co2', color: 'green' },
  { key: 'co', label: 'CO (ppm)', icon: 'mdi-molecule-co', color: 'yellow' },
  { key: 'no2', label: 'NO2 (ppm)', icon: 'mdi-flask', color: 'purple' },
  { key: 'o3', label: 'O3 (ppm)', icon: 'mdi-atom', color: 'teal' }
]

const timeRanges = [
  { label: '15 minutes', value: '15m' },
  { label: '1 hour', value: '1h' },
  { label: '6 hours', value: '6h' },
  { label: '24 hours', value: '24h' },
  { label: '7 days', value: '7d' }
]

// Computed properties
const chartHeight = computed(() => {
  return isFullscreen.value ? window.innerHeight - 200 : props.height
})

const filteredData = computed(() => {
  const now = new Date()
  const timeRangeMs = {
    '15m': 15 * 60 * 1000,
    '1h': 60 * 60 * 1000,
    '6h': 6 * 60 * 60 * 1000,
    '24h': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000
  }[timeRange.value] || 60 * 60 * 1000

  const cutoff = new Date(now.getTime() - timeRangeMs)
  return appStore.chartData.filter(point => point.time >= cutoff)
})

const formattedData = computed(() => {
  return filteredData.value.map(point => ({
    time: point.time.toLocaleString(),
    device: point.deviceId,
    ...selectedMetrics.value.reduce((acc, metric) => {
      acc[metric] = point[metric as keyof typeof point]
      return acc
    }, {} as any)
  }))
})

const dataTableHeaders = computed(() => [
  { title: 'Time', key: 'time', sortable: true },
  { title: 'Device', key: 'device', sortable: true },
  ...selectedMetrics.value.map(metric => ({
    title: getMetricLabel(metric),
    key: metric,
    sortable: true
  }))
])

// Methods
const initializeChart = () => {
  if (!chartElement.value) return

  // Clear previous chart
  d3.select(chartElement.value).selectAll('*').remove()

  const margin = { top: 20, right: 30, bottom: 40, left: 50 }
  const width = chartElement.value.clientWidth - margin.left - margin.right
  const height = chartHeight.value - margin.top - margin.bottom

  const svg = d3.select(chartElement.value)
    .append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)

  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  // Scales
  const xScale = d3.scaleTime()
    .domain(d3.extent(filteredData.value, d => d.time) as [Date, Date])
    .range([0, width])

  const yScale = d3.scaleLinear()
    .domain([0, d3.max(filteredData.value, d =>
      Math.max(...selectedMetrics.value.map(metric => d[metric as keyof typeof d] as number))
    ) || 100])
    .range([height, 0])

  // Axes
  g.append('g')
    .attr('transform', `translate(0,${height})`)
    .call(d3.axisBottom(xScale))

  g.append('g')
    .call(d3.axisLeft(yScale))

  // Lines for each metric
  selectedMetrics.value.forEach(metric => {
    const line = d3.line<any>()
      .x(d => xScale(d.time))
      .y(d => yScale(d[metric]))
      .curve(d3.curveMonotoneX)

    g.append('path')
      .datum(filteredData.value)
      .attr('fill', 'none')
      .attr('stroke', getMetricColorValue(metric))
      .attr('stroke-width', 2)
      .attr('d', line)

    // Add dots for data points
    g.selectAll(`.dots-${metric}`)
      .data(filteredData.value)
      .enter().append('circle')
      .attr('class', `dots-${metric}`)
      .attr('cx', d => xScale(d.time))
      .attr('cy', d => yScale(d[metric]))
      .attr('r', 3)
      .attr('fill', getMetricColorValue(metric))
  })

  // Tooltip
  const tooltip = d3.select('body').append('div')
    .attr('class', 'chart-tooltip')
    .style('opacity', 0)

  // Add interaction
  svg.on('mousemove', function(event) {
    const [mouseX] = d3.pointer(event)
    const x0 = xScale.invert(mouseX - margin.left)

    // Find closest data point
    const bisect = d3.bisector((d: any) => d.time).left
    const i = bisect(filteredData.value, x0, 1)
    const d0 = filteredData.value[i - 1]
    const d1 = filteredData.value[i]
    const d = x0.getTime() - d0?.time.getTime() > d1?.time.getTime() - x0.getTime() ? d1 : d0

    if (d) {
      tooltip.transition().duration(200).style('opacity', .9)
      tooltip.html(`
        <div class="tooltip-content">
          <div class="tooltip-time">${d.time.toLocaleString()}</div>
          ${selectedMetrics.value.map(metric => `
            <div class="tooltip-metric">
              <span class="tooltip-metric-name">${getMetricLabel(metric)}:</span>
              <span class="tooltip-metric-value">${d[metric]}</span>
            </div>
          `).join('')}
        </div>
      `)
      .style('left', (event.pageX + 10) + 'px')
      .style('top', (event.pageY - 28) + 'px')
    }
  })
  .on('mouseout', function() {
    tooltip.transition().duration(500).style('opacity', 0)
  })
}

const getMetricLabel = (metric: string) => {
  return availableMetrics.find(m => m.key === metric)?.label || metric
}

const getMetricIcon = (metric: string) => {
  return availableMetrics.find(m => m.key === metric)?.icon || 'mdi-chart-line'
}

const getMetricColor = (metric: string) => {
  return availableMetrics.find(m => m.key === metric)?.color || 'primary'
}

const getMetricColorValue = (metric: string) => {
  const colorMap = {
    orange: '#FF6B35',
    'deep-orange': '#FF5722',
    blue: '#2196F3',
    red: '#F44336',
    cyan: '#00BCD4',
    green: '#4CAF50',
    yellow: '#FFEB3B',
    purple: '#9C27B0',
    teal: '#009688'
  }
  const color = getMetricColor(metric)
  return colorMap[color as keyof typeof colorMap] || '#2196F3'
}

const getLatestValue = (metric: string) => {
  const latest = filteredData.value[filteredData.value.length - 1]
  if (!latest) return '-'
  const value = latest[metric as keyof typeof latest] as number
  return typeof value === 'number' ? value.toFixed(1) : '-'
}

const getAverageValue = (metric: string) => {
  if (filteredData.value.length === 0) return '-'
  const sum = filteredData.value.reduce((acc, d) => acc + (d[metric as keyof typeof d] as number), 0)
  const avg = sum / filteredData.value.length
  return avg.toFixed(1)
}

const getTrendIcon = (metric: string) => {
  // Mock trend calculation
  return Math.random() > 0.5 ? 'mdi-trending-up' : 'mdi-trending-down'
}

const getTrendColor = (metric: string) => {
  return getTrendIcon(metric) === 'mdi-trending-up' ? 'success' : 'error'
}

const getTrendValue = (metric: string) => {
  return (Math.random() * 10).toFixed(1)
}

const toggleFullscreen = () => {
  isFullscreen.value = !isFullscreen.value
}

const refreshData = async () => {
  refreshing.value = true
  try {
    await appStore.loadInitialData()
  } finally {
    refreshing.value = false
  }
}

const toggleAutoRefresh = () => {
  autoRefresh.value = !autoRefresh.value
}

const exportChart = () => {
  console.log('Export chart functionality')
}

const addAnnotation = () => {
  console.log('Add annotation functionality')
}

const createAlert = () => {
  console.log('Create alert functionality')
}

// Auto refresh functionality
let refreshInterval: NodeJS.Timeout
const startAutoRefresh = () => {
  if (autoRefresh.value) {
    refreshInterval = setInterval(() => {
      initializeChart()
    }, 5000) // Refresh every 5 seconds
  }
}

const stopAutoRefresh = () => {
  if (refreshInterval) {
    clearInterval(refreshInterval)
  }
}

// Watchers
watch(selectedMetrics, initializeChart, { deep: true })
watch(timeRange, initializeChart)
watch(chartType, initializeChart)
watch(filteredData, initializeChart)
watch(chartHeight, initializeChart)
watch(autoRefresh, (newVal) => {
  if (newVal) {
    startAutoRefresh()
  } else {
    stopAutoRefresh()
  }
})

// Lifecycle
onMounted(() => {
  initializeChart()
  startAutoRefresh()
})

onUnmounted(() => {
  stopAutoRefresh()
  // Remove tooltip if it exists
  d3.select('.chart-tooltip').remove()
})
</script>

<style scoped>
.enhanced-real-time-chart {
  position: relative;
}

.chart-header {
  background: rgba(var(--v-theme-surface), 0.5);
  border-radius: var(--border-radius-lg);
  padding: 20px;
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

.chart-controls {
  flex-wrap: wrap;
  gap: 12px;
}

.live-indicators .v-card {
  transition: var(--transition-default);
}

.live-indicators .v-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.live-indicator {
  border-radius: var(--border-radius-md);
}

.trend-indicator {
  display: flex;
  align-items: center;
  font-size: 0.75rem;
}

.chart-container {
  border-radius: var(--border-radius-lg);
  transition: var(--transition-default);
  position: relative;
}

.chart-container.fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  border-radius: 0;
}

.chart-footer {
  background: rgba(var(--v-theme-surface), 0.5);
  border-top: 1px solid rgba(var(--v-border-color), 0.1);
  padding: 16px 24px;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;
  flex-shrink: 0;
}

.legend-item {
  white-space: nowrap;
}

.chart-fab {
  position: fixed !important;
  bottom: 24px;
  right: 24px;
  z-index: 100;
}

/* D3 Chart Styles */
:deep(.chart-tooltip) {
  position: absolute;
  text-align: left;
  padding: 12px;
  font-size: 12px;
  background: rgba(var(--v-theme-surface), 0.95);
  border: 1px solid rgba(var(--v-border-color), 0.2);
  border-radius: var(--border-radius-md);
  pointer-events: none;
  backdrop-filter: var(--backdrop-blur);
  box-shadow: var(--shadow-lg);
  z-index: 1000;
}

:deep(.tooltip-content) {
  color: rgb(var(--v-theme-on-surface));
}

:deep(.tooltip-time) {
  font-weight: 600;
  margin-bottom: 8px;
  color: rgb(var(--v-theme-primary));
  border-bottom: 1px solid rgba(var(--v-border-color), 0.2);
  padding-bottom: 4px;
}

:deep(.tooltip-metric) {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
  gap: 12px;
}

:deep(.tooltip-metric-name) {
  color: rgb(var(--v-theme-on-surface-variant));
}

:deep(.tooltip-metric-value) {
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

/* Responsive design */
@media (max-width: 768px) {
  .chart-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .chart-header {
    padding: 16px;
  }

  .chart-fab {
    bottom: 16px;
    right: 16px;
  }
}
</style>
