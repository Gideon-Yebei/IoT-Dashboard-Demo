<template>
  <div class="chart-widget">
    <!-- Chart Container -->
    <div class="chart-container" ref="chartContainer">
      <canvas ref="chartCanvas" />
    </div>
    
    <!-- Chart Controls -->
    <div class="chart-controls">
      <div class="control-group">
        <v-chip-group 
          v-model="selectedMetrics" 
          multiple 
          size="small"
          class="metrics-selector"
        >
          <v-chip
            v-for="metric in availableMetrics"
            :key="metric.key"
            :value="metric.key"
            :color="metric.color"
            variant="outlined"
            filter
          >
            <v-icon :icon="metric.icon" size="16" start />
            {{ metric.label }}
          </v-chip>
        </v-chip-group>
      </div>
      
      <div class="control-group">
        <v-btn-toggle 
          v-model="timeRange" 
          variant="outlined" 
          size="small"
          density="compact"
          divided
        >
          <v-btn value="15m">15m</v-btn>
          <v-btn value="1h">1h</v-btn>
          <v-btn value="6h">6h</v-btn>
          <v-btn value="24h">24h</v-btn>
        </v-btn-toggle>
        
        <v-menu>
          <template #activator="{ props: menuProps }">
            <v-btn 
              v-bind="menuProps"
              icon="mdi-dots-vertical" 
              size="small" 
              variant="text"
            />
          </template>
          <v-list density="compact">
            <v-list-item @click="exportChart" prepend-icon="mdi-download">
              <v-list-item-title>Export Chart</v-list-item-title>
            </v-list-item>
            <v-list-item @click="fullscreen = !fullscreen" prepend-icon="mdi-fullscreen">
              <v-list-item-title>{{ fullscreen ? 'Exit' : 'Enter' }} Fullscreen</v-list-item-title>
            </v-list-item>
            <v-list-item @click="showSettings = true" prepend-icon="mdi-cog">
              <v-list-item-title>Chart Settings</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-menu>
      </div>
    </div>
    
    <!-- Chart Statistics -->
    <div class="chart-stats">
      <div 
        v-for="metric in visibleMetricStats" 
        :key="metric.key"
        class="stat-card"
        :style="{ borderColor: metric.color }"
      >
        <div class="stat-header">
          <v-icon :icon="metric.icon" :color="metric.color" size="16" />
          <span class="stat-label">{{ metric.label }}</span>
        </div>
        <div class="stat-value" :style="{ color: metric.color }">
          {{ formatValue(metric.current, metric.unit) }}
        </div>
        <div class="stat-change" :class="metric.trendClass">
          <v-icon :icon="metric.trendIcon" size="12" />
          {{ metric.change }}
        </div>
      </div>
    </div>
    
    <!-- Chart Settings Dialog -->
    <v-dialog v-model="showSettings" max-width="600">
      <v-card>
        <v-card-title>Chart Settings</v-card-title>
        <v-card-text>
          <v-form>
            <v-row>
              <v-col cols="12" md="6">
                <v-select
                  v-model="chartType"
                  :items="chartTypes"
                  label="Chart Type"
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-select
                  v-model="aggregation"
                  :items="aggregationOptions"
                  label="Data Aggregation"
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12">
                <v-switch
                  v-model="showGrid"
                  label="Show Grid Lines"
                  color="primary"
                />
              </v-col>
              <v-col cols="12">
                <v-switch
                  v-model="smoothLines"
                  label="Smooth Lines"
                  color="primary"
                />
              </v-col>
              <v-col cols="12">
                <v-switch
                  v-model="showDataPoints"
                  label="Show Data Points"
                  color="primary"
                />
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showSettings = false">Cancel</v-btn>
          <v-btn color="primary" @click="applySettings">Apply</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    
    <!-- Fullscreen Overlay -->
    <v-overlay 
      v-model="fullscreen" 
      class="fullscreen-chart" 
      :style="{ zIndex: 2000 }"
    >
      <v-card class="fullscreen-card">
        <v-card-title class="d-flex align-center justify-space-between">
          <span>{{ widget.title }}</span>
          <v-btn icon="mdi-close" @click="fullscreen = false" />
        </v-card-title>
        <v-card-text>
          <div class="fullscreen-chart-container">
            <canvas ref="fullscreenCanvas" />
          </div>
        </v-card-text>
      </v-card>
    </v-overlay>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import type { DashboardWidget } from '~/stores/dashboard'

// Chart.js imports would be here in a real implementation
// For this demo, we'll simulate chart functionality

interface Props {
  widget: DashboardWidget
  data: {
    points?: Array<{
      timestamp: string | Date
      [key: string]: any
    }>
    series?: Array<{
      name: string
      data: number[]
      color: string
    }>
  }
  config: {
    chartType?: 'line' | 'area' | 'bar' | 'scatter'
    metrics?: string[]
    timeRange?: string
    refreshInterval?: number
    showGrid?: boolean
    smoothLines?: boolean
    showDataPoints?: boolean
    aggregation?: 'raw' | 'minute' | 'hour'
    colors?: Record<string, string>
  }
}

const props = defineProps<Props>()

// Refs
const chartContainer = ref<HTMLElement>()
const chartCanvas = ref<HTMLCanvasElement>()
const fullscreenCanvas = ref<HTMLCanvasElement>()

// State
const selectedMetrics = ref<string[]>(props.config.metrics || ['pm25', 'aqi'])
const timeRange = ref(props.config.timeRange || '1h')
const fullscreen = ref(false)
const showSettings = ref(false)
const chartType = ref(props.config.chartType || 'line')
const aggregation = ref(props.config.aggregation || 'raw')
const showGrid = ref(props.config.showGrid ?? true)
const smoothLines = ref(props.config.smoothLines ?? true)
const showDataPoints = ref(props.config.showDataPoints ?? false)

// Chart instance refs (would be Chart.js instances)
const chartInstance = ref<any>(null)
const fullscreenChartInstance = ref<any>(null)

// Available metrics configuration
const availableMetrics = computed(() => [
  { 
    key: 'aqi', 
    label: 'AQI', 
    icon: 'mdi-air-filter', 
    color: 'rgb(var(--v-theme-primary))',
    unit: ''
  },
  { 
    key: 'pm25', 
    label: 'PM2.5', 
    icon: 'mdi-molecule', 
    color: 'rgb(var(--v-theme-warning))',
    unit: 'μg/m³'
  },
  { 
    key: 'pm10', 
    label: 'PM10', 
    icon: 'mdi-dots-hexagon', 
    color: 'rgb(var(--v-theme-info))',
    unit: 'μg/m³'
  },
  { 
    key: 'co2', 
    label: 'CO₂', 
    icon: 'mdi-molecule-co2', 
    color: 'rgb(var(--v-theme-success))',
    unit: 'ppm'
  },
  { 
    key: 'temperature', 
    label: 'Temperature', 
    icon: 'mdi-thermometer', 
    color: 'rgb(var(--v-theme-error))',
    unit: '°C'
  },
  { 
    key: 'humidity', 
    label: 'Humidity', 
    icon: 'mdi-water-percent', 
    color: 'rgb(var(--v-theme-secondary))',
    unit: '%'
  }
])

const chartTypes = computed(() => [
  { title: 'Line Chart', value: 'line' },
  { title: 'Area Chart', value: 'area' },
  { title: 'Bar Chart', value: 'bar' },
  { title: 'Scatter Plot', value: 'scatter' }
])

const aggregationOptions = computed(() => [
  { title: 'Raw Data', value: 'raw' },
  { title: 'Per Minute', value: 'minute' },
  { title: 'Per Hour', value: 'hour' }
])

const visibleMetrics = computed(() => {
  return availableMetrics.value.filter(metric => 
    selectedMetrics.value.includes(metric.key)
  )
})

const visibleMetricStats = computed(() => {
  return visibleMetrics.value.map(metric => {
    // Calculate statistics from data
    const values = getMetricValues(metric.key)
    const current = values.length > 0 ? values[values.length - 1] : 0
    const previous = values.length > 1 ? values[values.length - 2] : current
    const change = current - previous
    const changePercent = previous !== 0 ? (change / previous) * 100 : 0
    
    return {
      ...metric,
      current,
      change: formatChange(changePercent),
      trendClass: getTrendClass(changePercent),
      trendIcon: getTrendIcon(changePercent)
    }
  })
})

// Methods
function getMetricValues(metricKey: string): number[] {
  if (!props.data.points) return []
  
  return props.data.points
    .map(point => point[metricKey])
    .filter(value => typeof value === 'number')
}

function formatValue(value: number, unit: string): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K${unit}`
  }
  return `${value.toFixed(1)}${unit}`
}

function formatChange(percent: number): string {
  const abs = Math.abs(percent)
  if (abs < 0.1) return '0%'
  return `${percent > 0 ? '+' : ''}${percent.toFixed(1)}%`
}

function getTrendClass(percent: number): string {
  if (Math.abs(percent) < 1) return 'trend-stable'
  return percent > 0 ? 'trend-up' : 'trend-down'
}

function getTrendIcon(percent: number): string {
  if (Math.abs(percent) < 1) return 'mdi-minus'
  return percent > 0 ? 'mdi-trending-up' : 'mdi-trending-down'
}

function createChart(canvas: HTMLCanvasElement, isFullscreen = false) {
  // In a real implementation, this would create a Chart.js instance
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Simulate chart creation
  console.log('Creating chart with config:', {
    type: chartType.value,
    metrics: selectedMetrics.value,
    timeRange: timeRange.value,
    fullscreen: isFullscreen
  })

  // Return mock chart instance
  return {
    destroy: () => {},
    update: () => {},
    resize: () => {},
    render: () => {}
  }
}

function updateChart() {
  if (chartInstance.value) {
    // Update chart data and configuration
    chartInstance.value.update()
  }
  
  if (fullscreenChartInstance.value) {
    fullscreenChartInstance.value.update()
  }
}

function initializeChart() {
  nextTick(() => {
    if (chartCanvas.value) {
      chartInstance.value = createChart(chartCanvas.value)
    }
  })
}

function initializeFullscreenChart() {
  nextTick(() => {
    if (fullscreenCanvas.value) {
      fullscreenChartInstance.value = createChart(fullscreenCanvas.value, true)
    }
  })
}

function destroyChart() {
  if (chartInstance.value) {
    chartInstance.value.destroy()
    chartInstance.value = null
  }
  
  if (fullscreenChartInstance.value) {
    fullscreenChartInstance.value.destroy()
    fullscreenChartInstance.value = null
  }
}

function exportChart() {
  if (!chartCanvas.value) return
  
  // Create download link
  const url = chartCanvas.value.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `chart_${new Date().toISOString().split('T')[0]}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function applySettings() {
  showSettings.value = false
  
  // Recreate chart with new settings
  destroyChart()
  initializeChart()
  
  // Emit configuration update
  // In a real app, this would update the widget configuration
  console.log('Applying chart settings:', {
    chartType: chartType.value,
    aggregation: aggregation.value,
    showGrid: showGrid.value,
    smoothLines: smoothLines.value,
    showDataPoints: showDataPoints.value
  })
}

// Watchers
watch([selectedMetrics, timeRange], () => {
  updateChart()
})

watch(fullscreen, (isFullscreen) => {
  if (isFullscreen) {
    initializeFullscreenChart()
  } else if (fullscreenChartInstance.value) {
    fullscreenChartInstance.value.destroy()
    fullscreenChartInstance.value = null
  }
})

watch(() => props.data, () => {
  updateChart()
}, { deep: true })

// Lifecycle
onMounted(() => {
  initializeChart()
})

onUnmounted(() => {
  destroyChart()
})
</script>

<style scoped>
.chart-widget {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.chart-container {
  flex: 1;
  position: relative;
  min-height: 200px;
  margin-bottom: 16px;
}

.chart-container canvas {
  width: 100% !important;
  height: 100% !important;
}

.chart-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
}

.control-group {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.metrics-selector {
  flex: 1;
  max-width: none;
}

.chart-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
}

.stat-card {
  background: rgba(var(--v-theme-surface-variant), 0.3);
  border: 1px solid rgba(var(--v-border-color), 0.2);
  border-radius: 12px;
  padding: 12px;
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.stat-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.stat-value {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 4px;
}

.stat-change {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  font-weight: 500;
}

.trend-up {
  color: rgb(var(--v-theme-error));
}

.trend-down {
  color: rgb(var(--v-theme-success));
}

.trend-stable {
  color: rgba(var(--v-theme-on-surface), 0.6);
}

.fullscreen-chart {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.fullscreen-card {
  width: 95vw;
  height: 85vh;
  max-width: none;
  display: flex;
  flex-direction: column;
}

.fullscreen-chart-container {
  flex: 1;
  position: relative;
}

.fullscreen-chart-container canvas {
  width: 100% !important;
  height: 100% !important;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .control-group {
    flex-direction: column;
    align-items: stretch;
  }
  
  .chart-stats {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }
  
  .stat-card {
    padding: 8px;
  }
  
  .stat-value {
    font-size: 0.875rem;
  }
}

@media (max-width: 480px) {
  .chart-stats {
    grid-template-columns: 1fr;
  }
  
  .metrics-selector {
    max-height: 80px;
    overflow-y: auto;
  }
}

/* Animation classes */
.chart-enter-active,
.chart-leave-active {
  transition: all 0.3s ease;
}

.chart-enter-from,
.chart-leave-to {
  opacity: 0;
  transform: scale(0.9);
}
</style>
