<template>
  <div class="analytics-page">
    <!-- Page Header -->
    <div class="page-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2">Analytics & Insights</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Advanced analytics and data insights from {{ appStore.devices.length }} IoT devices
          </p>
        </div>

        <div class="d-flex align-center ga-3">
          <v-select
            v-model="selectedTimeframe"
            :items="timeframeOptions"
            variant="outlined"
            density="compact"
            label="Timeframe"
            style="width: 200px"
          ></v-select>

          <v-btn
            prepend-icon="mdi-download"
            variant="outlined"
            @click="exportAnalytics"
          >
            Export Report
          </v-btn>
        </div>
      </div>
    </div>

    <!-- Analytics Summary Cards -->
    <v-row class="mb-6">
      <v-col cols="12" sm="6" md="3">
        <v-card class="analytics-card" color="primary" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon icon="mdi-chart-line" size="40" class="mb-3"></v-icon>
            <div class="text-h3 font-weight-bold mb-1">
              {{ Math.round(averageDataPoints) }}
            </div>
            <div class="text-subtitle-1">Data Points/Hour</div>
            <div class="text-caption text-medium-emphasis mt-2">
              <v-icon icon="mdi-trending-up" size="16" class="me-1"></v-icon>
              +12% vs last period
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="analytics-card" color="success" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon icon="mdi-check-circle" size="40" class="mb-3"></v-icon>
            <div class="text-h3 font-weight-bold mb-1">
              {{ dataAccuracy }}%
            </div>
            <div class="text-subtitle-1">Data Accuracy</div>
            <div class="text-caption text-medium-emphasis mt-2">
              <v-icon icon="mdi-trending-up" size="16" class="me-1"></v-icon>
              +2.1% vs last period
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="analytics-card" color="warning" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon icon="mdi-alert-triangle" size="40" class="mb-3"></v-icon>
            <div class="text-h3 font-weight-bold mb-1">
              {{ Math.round(averageAlerts) }}
            </div>
            <div class="text-subtitle-1">Alerts/Day</div>
            <div class="text-caption text-medium-emphasis mt-2">
              <v-icon icon="mdi-trending-down" size="16" class="me-1"></v-icon>
              -8% vs last period
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="analytics-card" color="info" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon icon="mdi-clock" size="40" class="mb-3"></v-icon>
            <div class="text-h3 font-weight-bold mb-1">
              {{ uptimePercentage }}%
            </div>
            <div class="text-subtitle-1">System Uptime</div>
            <div class="text-caption text-medium-emphasis mt-2">
              <v-icon icon="mdi-trending-up" size="16" class="me-1"></v-icon>
              +0.5% vs last period
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Charts Row -->
    <v-row class="mb-6">
      <!-- Trend Analysis -->
      <v-col cols="12" lg="8">
        <v-card variant="elevated" elevation="2">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Air Quality Trends</span>
            <v-btn-toggle v-model="chartType" variant="outlined" density="compact" divided>
              <v-btn value="line" icon="mdi-chart-line" size="small"></v-btn>
              <v-btn value="area" icon="mdi-chart-areaspline" size="small"></v-btn>
              <v-btn value="bar" icon="mdi-chart-bar" size="small"></v-btn>
            </v-btn-toggle>
          </v-card-title>
          <v-card-text>
            <div ref="trendChart" style="height: 400px; width: 100%;"></div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Device Performance -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" variant="elevated" elevation="2">
          <v-card-title>Device Performance</v-card-title>
          <v-card-text>
            <div ref="performanceChart" style="height: 400px; width: 100%;"></div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Detailed Analytics -->
    <v-row class="mb-6">
      <!-- Correlation Matrix -->
      <v-col cols="12" lg="6">
        <v-card variant="elevated" elevation="2">
          <v-card-title>Parameter Correlations</v-card-title>
          <v-card-text>
            <div ref="correlationChart" style="height: 350px; width: 100%;"></div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Device Health Insights -->
      <v-col cols="12" lg="6">
        <v-card variant="elevated" elevation="2">
          <v-card-title>Device Health Insights</v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item
                v-for="insight in healthInsights"
                :key="insight.device"
                class="mb-2"
              >
                <template v-slot:prepend>
                  <v-avatar :color="insight.status" size="small">
                    <v-icon :icon="insight.icon" size="16"></v-icon>
                  </v-avatar>
                </template>

                <v-list-item-title class="font-weight-medium">
                  {{ insight.device }}
                </v-list-item-title>

                <v-list-item-subtitle>
                  {{ insight.message }}
                </v-list-item-subtitle>

                <template v-slot:append>
                  <v-chip :color="insight.priority" size="small" variant="tonal">
                    {{ insight.priority }}
                  </v-chip>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Data Quality Analysis -->
    <v-row>
      <v-col cols="12">
        <v-card variant="elevated" elevation="2">
          <v-card-title>Data Quality Analysis</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="3">
                <div class="text-center">
                  <div class="text-h6 font-weight-bold mb-2">Data Completeness</div>
                  <v-progress-circular
                    :model-value="dataCompleteness"
                    size="80"
                    width="8"
                    color="success"
                  >
                    <span class="text-h6">{{ dataCompleteness }}%</span>
                  </v-progress-circular>
                </div>
              </v-col>

              <v-col cols="12" md="3">
                <div class="text-center">
                  <div class="text-h6 font-weight-bold mb-2">Sensor Reliability</div>
                  <v-progress-circular
                    :model-value="sensorReliability"
                    size="80"
                    width="8"
                    color="primary"
                  >
                    <span class="text-h6">{{ sensorReliability }}%</span>
                  </v-progress-circular>
                </div>
              </v-col>

              <v-col cols="12" md="3">
                <div class="text-center">
                  <div class="text-h6 font-weight-bold mb-2">Network Stability</div>
                  <v-progress-circular
                    :model-value="networkStability"
                    size="80"
                    width="8"
                    color="info"
                  >
                    <span class="text-h6">{{ networkStability }}%</span>
                  </v-progress-circular>
                </div>
              </v-col>

              <v-col cols="12" md="3">
                <div class="text-center">
                  <div class="text-h6 font-weight-bold mb-2">Data Freshness</div>
                  <v-progress-circular
                    :model-value="dataFreshness"
                    size="80"
                    width="8"
                    color="warning"
                  >
                    <span class="text-h6">{{ dataFreshness }}%</span>
                  </v-progress-circular>
                </div>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import * as d3 from 'd3'
import { useAppStore } from '~/stores/app'

const appStore = useAppStore()

// Reactive data
const selectedTimeframe = ref('7d')
const chartType = ref('line')
const trendChart = ref<HTMLElement>()
const performanceChart = ref<HTMLElement>()
const correlationChart = ref<HTMLElement>()

// Options
const timeframeOptions = [
  { title: 'Last 24 Hours', value: '24h' },
  { title: 'Last 7 Days', value: '7d' },
  { title: 'Last 30 Days', value: '30d' },
  { title: 'Last 3 Months', value: '3m' }
]

// Computed analytics
const averageDataPoints = computed(() => {
  return appStore.chartData.length / Math.max(1, (Date.now() - (24 * 60 * 60 * 1000)) / (60 * 60 * 1000))
})

const dataAccuracy = computed(() => {
  return 97.8 // This would be calculated from actual data quality metrics
})

const averageAlerts = computed(() => {
  return appStore.alerts.length / 7 // Assuming 7 days of data
})

const uptimePercentage = computed(() => {
  const totalDevices = appStore.devices.length
  const onlineDevices = appStore.onlineDevices.length
  return totalDevices > 0 ? Math.round((onlineDevices / totalDevices) * 100) : 0
})

const dataCompleteness = computed(() => 94.2)
const sensorReliability = computed(() => 96.5)
const networkStability = computed(() => 98.1)
const dataFreshness = computed(() => 92.7)

const healthInsights = computed(() => [
  {
    device: 'Office Air Monitor',
    message: 'Consistent performance, battery at 85%',
    status: 'success',
    icon: 'mdi-check',
    priority: 'low'
  },
  {
    device: 'Factory Floor Monitor',
    message: 'Temperature sensor calibration needed',
    status: 'warning',
    icon: 'mdi-alert',
    priority: 'medium'
  },
  {
    device: 'Warehouse Monitor',
    message: 'Optimal performance, all sensors normal',
    status: 'success',
    icon: 'mdi-check',
    priority: 'low'
  },
  {
    device: 'Outdoor Monitor',
    message: 'High PM2.5 readings, check air filters',
    status: 'error',
    icon: 'mdi-alert-circle',
    priority: 'high'
  }
])

// Chart initialization
const initTrendChart = () => {
  if (!trendChart.value) return

  const container = d3.select(trendChart.value)
  container.selectAll("*").remove()

  const margin = { top: 20, right: 30, bottom: 40, left: 60 }
  const width = trendChart.value.clientWidth - margin.left - margin.right
  const height = 400 - margin.top - margin.bottom

  const svg = container
    .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`)

  // Generate sample data for demo
  const data = appStore.chartData.slice(-50) || []

  if (data.length === 0) {
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", height / 2)
      .attr("text-anchor", "middle")
      .style("font-size", "16px")
      .style("fill", "#666")
      .text("No data available")
    return
  }

  const xScale = d3.scaleTime()
    .domain(d3.extent(data, d => d.time) as [Date, Date])
    .range([0, width])

  const yScale = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.aqi) || 100])
    .range([height, 0])

  const line = d3.line<any>()
    .x(d => xScale(d.time))
    .y(d => yScale(d.aqi))
    .curve(d3.curveMonotoneX)

  // Add axes
  svg.append("g")
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(xScale).tickFormat(d3.timeFormat("%H:%M")))

  svg.append("g")
    .call(d3.axisLeft(yScale))

  // Add line
  svg.append("path")
    .datum(data)
    .attr("fill", "none")
    .attr("stroke", "#1976d2")
    .attr("stroke-width", 2)
    .attr("d", line)

  // Add dots
  svg.selectAll(".dot")
    .data(data)
    .enter().append("circle")
    .attr("class", "dot")
    .attr("cx", d => xScale(d.time))
    .attr("cy", d => yScale(d.aqi))
    .attr("r", 3)
    .style("fill", "#1976d2")
}

const initPerformanceChart = () => {
  if (!performanceChart.value) return

  const container = d3.select(performanceChart.value)
  container.selectAll("*").remove()

  const width = performanceChart.value.clientWidth
  const height = 400
  const radius = Math.min(width, height) / 2 - 20

  const svg = container
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .append("g")
    .attr("transform", `translate(${width / 2},${height / 2})`)

  const data = appStore.devices.map(device => ({
    name: device.name,
    value: Math.random() * 100,
    status: device.status
  }))

  const pie = d3.pie<any>().value(d => d.value)
  const arc = d3.arc<any>().innerRadius(0).outerRadius(radius)

  const color = d3.scaleOrdinal()
    .domain(data.map(d => d.name))
    .range(['#1976d2', '#388e3c', '#f57c00', '#d32f2f'])

  svg.selectAll('.arc')
    .data(pie(data))
    .enter().append('g')
    .attr('class', 'arc')
    .append('path')
    .attr('d', arc)
    .style('fill', (d: any) => color(d.data.name) as string)
    .style('stroke', 'white')
    .style('stroke-width', 2)

  // Add labels
  svg.selectAll('.label')
    .data(pie(data))
    .enter().append('text')
    .attr('class', 'label')
    .attr('transform', d => `translate(${arc.centroid(d)})`)
    .attr('text-anchor', 'middle')
    .style('font-size', '12px')
    .style('fill', 'white')
    .text((d: any) => d.data.name.split(' ')[0])
}

const initCorrelationChart = () => {
  if (!correlationChart.value) return

  const container = d3.select(correlationChart.value)
  container.selectAll("*").remove()

  const margin = { top: 50, right: 50, bottom: 50, left: 50 }
  const width = correlationChart.value.clientWidth - margin.left - margin.right
  const height = 350 - margin.top - margin.bottom

  const svg = container
    .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`)

  const metrics = ['PM2.5', 'PM10', 'CO2', 'Temperature', 'Humidity']
  const correlationData = []

  // Generate correlation matrix
  for (let i = 0; i < metrics.length; i++) {
    for (let j = 0; j < metrics.length; j++) {
      correlationData.push({
        x: j,
        y: i,
        value: i === j ? 1 : Math.random() * 0.8 + 0.1,
        xLabel: metrics[j],
        yLabel: metrics[i]
      })
    }
  }

  const xScale = d3.scaleBand()
    .domain(metrics)
    .range([0, width])
    .padding(0.1)

  const yScale = d3.scaleBand()
    .domain(metrics)
    .range([0, height])
    .padding(0.1)

  const colorScale = d3.scaleSequential(d3.interpolateBlues)
    .domain([0, 1])

  // Add rectangles
  svg.selectAll('.correlation-cell')
    .data(correlationData)
    .enter().append('rect')
    .attr('class', 'correlation-cell')
    .attr('x', d => xScale(d.xLabel) || 0)
    .attr('y', d => yScale(d.yLabel) || 0)
    .attr('width', xScale.bandwidth())
    .attr('height', yScale.bandwidth())
    .style('fill', d => colorScale(d.value))
    .style('stroke', 'white')
    .style('stroke-width', 1)

  // Add text labels
  svg.selectAll('.correlation-text')
    .data(correlationData)
    .enter().append('text')
    .attr('class', 'correlation-text')
    .attr('x', d => (xScale(d.xLabel) || 0) + xScale.bandwidth() / 2)
    .attr('y', d => (yScale(d.yLabel) || 0) + yScale.bandwidth() / 2)
    .attr('text-anchor', 'middle')
    .attr('dominant-baseline', 'middle')
    .style('font-size', '12px')
    .style('fill', d => d.value > 0.5 ? 'white' : 'black')
    .text(d => d.value.toFixed(2))

  // Add axes
  svg.append('g')
    .attr('transform', `translate(0,${height})`)
    .call(d3.axisBottom(xScale))

  svg.append('g')
    .call(d3.axisLeft(yScale))
}

const exportAnalytics = () => {
  // Implement analytics export
  console.log('Exporting analytics data...')
}

// Lifecycle
onMounted(() => {
  setTimeout(() => {
    initTrendChart()
    initPerformanceChart()
    initCorrelationChart()
  }, 100)

  window.addEventListener('resize', () => {
    setTimeout(() => {
      initTrendChart()
      initPerformanceChart()
      initCorrelationChart()
    }, 100)
  })
})

onUnmounted(() => {
  window.removeEventListener('resize', () => {})
})
</script>

<style scoped>
.analytics-page {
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

.analytics-card {
  transition: all 0.3s ease;
  border-radius: 16px;
}

.analytics-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

:deep(.v-progress-circular) {
  transition: all 0.3s ease;
}

:deep(.v-progress-circular:hover) {
  transform: scale(1.1);
}

@media (max-width: 768px) {
  .analytics-page {
    padding: 16px;
  }

  .page-header {
    padding: 16px;
  }
}
</style>
