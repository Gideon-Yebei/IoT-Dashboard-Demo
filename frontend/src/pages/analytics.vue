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
            density="compact"
            :items="timeframeOptions"
            label="Timeframe"
            style="width: 200px"
            variant="outlined"
          />

          <v-btn prepend-icon="mdi-download" variant="outlined" @click="exportAnalytics">
            Export Report
          </v-btn>
        </div>
      </div>
    </div>

    <!-- Analytics Summary Cards -->
    <v-row class="mb-6">
      <v-col cols="12" md="3" sm="6">
        <v-card class="analytics-card" color="primary" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-chart-line" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ Math.round(averageDataPoints) }}
            </div>
            <div class="text-subtitle-1">Data Points/Hour</div>
            <div class="text-caption text-medium-emphasis mt-2">
              <v-icon class="me-1" icon="mdi-trending-up" size="16" />
              +12% vs last period
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="analytics-card" color="success" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-check-circle" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ dataAccuracy }}%
            </div>
            <div class="text-subtitle-1">Data Accuracy</div>
            <div class="text-caption text-medium-emphasis mt-2">
              <v-icon class="me-1" icon="mdi-trending-up" size="16" />
              +2.1% vs last period
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="analytics-card" color="warning" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-alert-triangle" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ Math.round(averageAlerts) }}
            </div>
            <div class="text-subtitle-1">Alerts/Day</div>
            <div class="text-caption text-medium-emphasis mt-2">
              <v-icon class="me-1" icon="mdi-trending-down" size="16" />
              -8% vs last period
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="analytics-card" color="info" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-clock" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ uptimePercentage }}%
            </div>
            <div class="text-subtitle-1">System Uptime</div>
            <div class="text-caption text-medium-emphasis mt-2">
              <v-icon class="me-1" icon="mdi-trending-up" size="16" />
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
        <v-card elevation="2" variant="elevated">
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Air Quality Trends</span>
            <v-btn-toggle v-model="chartType" density="compact" divided variant="outlined">
              <v-btn icon="mdi-chart-line" size="small" value="line" />
              <v-btn icon="mdi-chart-areaspline" size="small" value="area" />
              <v-btn icon="mdi-chart-bar" size="small" value="bar" />
            </v-btn-toggle>
          </v-card-title>
          <v-card-text>
            <div ref="trendChart" style="height: 400px; width: 100%;" />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Device Performance -->
      <v-col cols="12" lg="4">
        <v-card class="h-100" elevation="2" variant="elevated">
          <v-card-title>Device Performance</v-card-title>
          <v-card-text>
            <div ref="performanceChart" style="height: 400px; width: 100%;" />
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Detailed Analytics -->
    <v-row class="mb-6">
      <!-- Correlation Matrix -->
      <v-col cols="12" lg="6">
        <v-card elevation="2" variant="elevated">
          <v-card-title>Parameter Correlations</v-card-title>
          <v-card-text>
            <div ref="correlationChart" style="height: 350px; width: 100%;" />
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Device Health Insights -->
      <v-col cols="12" lg="6">
        <v-card elevation="2" variant="elevated">
          <v-card-title>Device Health Insights</v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item v-for="insight in healthInsights" :key="insight.device" class="mb-2">
                <template #prepend>
                  <v-avatar :color="insight.status" size="small">
                    <v-icon :icon="insight.icon" size="16" />
                  </v-avatar>
                </template>

                <v-list-item-title class="font-weight-medium">
                  {{ insight.device }}
                </v-list-item-title>

                <v-list-item-subtitle>
                  {{ insight.message }}
                </v-list-item-subtitle>

                <template #append>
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
        <v-card elevation="2" variant="elevated">
          <v-card-title>Data Quality Analysis</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="3">
                <div class="text-center">
                  <div class="text-h6 font-weight-bold mb-2">Data Completeness</div>
                  <v-progress-circular color="success" :model-value="dataCompleteness" size="80" width="8">
                    <span class="text-h6">{{ dataCompleteness }}%</span>
                  </v-progress-circular>
                </div>
              </v-col>

              <v-col cols="12" md="3">
                <div class="text-center">
                  <div class="text-h6 font-weight-bold mb-2">Sensor Reliability</div>
                  <v-progress-circular color="primary" :model-value="sensorReliability" size="80" width="8">
                    <span class="text-h6">{{ sensorReliability }}%</span>
                  </v-progress-circular>
                </div>
              </v-col>

              <v-col cols="12" md="3">
                <div class="text-center">
                  <div class="text-h6 font-weight-bold mb-2">Network Stability</div>
                  <v-progress-circular color="info" :model-value="networkStability" size="80" width="8">
                    <span class="text-h6">{{ networkStability }}%</span>
                  </v-progress-circular>
                </div>
              </v-col>

              <v-col cols="12" md="3">
                <div class="text-center">
                  <div class="text-h6 font-weight-bold mb-2">Data Freshness</div>
                  <v-progress-circular color="warning" :model-value="dataFreshness" size="80" width="8">
                    <span class="text-h6">{{ dataFreshness }}%</span>
                  </v-progress-circular>
                </div>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Device Analytics Modal -->
    <v-dialog v-model="showDeviceModal" max-width="900px">
      <v-card>
        <v-card-title class="d-flex align-center justify-space-between">
          <div class="d-flex align-center">
            <v-icon class="mr-2" color="primary">mdi-chart-line</v-icon>
            <span>{{ getSelectedDeviceData?.name || 'Device' }} Analytics</span>
          </div>
          <v-btn icon @click="showDeviceModal = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text>
          <v-row v-if="getSelectedDeviceData">
            <!-- Device Overview -->
            <v-col cols="12">
              <v-row>
                <v-col cols="3">
                  <v-card class="text-center pa-4" variant="outlined">
                    <v-icon :color="getSelectedDeviceData.status === 'online' ? 'success' : 'error'" size="32">
                      mdi-circle
                    </v-icon>
                    <div class="text-subtitle-2 mt-2">Status</div>
                    <div class="text-h6">{{ getSelectedDeviceData.status }}</div>
                  </v-card>
                </v-col>
                <v-col cols="3">
                  <v-card class="text-center pa-4" variant="outlined">
                    <v-icon color="primary" size="32">mdi-battery</v-icon>
                    <div class="text-subtitle-2 mt-2">Battery</div>
                    <div class="text-h6">{{ getSelectedDeviceData.battery }}%</div>
                  </v-card>
                </v-col>
                <v-col cols="3">
                  <v-card class="text-center pa-4" variant="outlined">
                    <v-icon color="warning" size="32">mdi-air-filter</v-icon>
                    <div class="text-subtitle-2 mt-2">Current AQI</div>
                    <div class="text-h6">{{ getSelectedDeviceData.aqi }}</div>
                  </v-card>
                </v-col>
                <v-col cols="3">
                  <v-card class="text-center pa-4" variant="outlined">
                    <v-icon color="info" size="32">mdi-map-marker</v-icon>
                    <div class="text-subtitle-2 mt-2">Location</div>
                    <div class="text-body-2">{{ getSelectedDeviceData.location }}</div>
                  </v-card>
                </v-col>
              </v-row>
            </v-col>

            <!-- Device Trend Chart -->
            <v-col cols="12">
              <v-card variant="outlined">
                <v-card-title class="d-flex align-center">
                  <v-icon class="mr-2" color="primary">mdi-chart-timeline-variant</v-icon>
                  24-Hour Trend Analysis
                </v-card-title>
                <v-card-text>
                  <div ref="deviceDetailChart" style="width: 100%; height: 300px;" />
                </v-card-text>
              </v-card>
            </v-col>

            <!-- Device Sensor Data -->
            <v-col v-if="getSelectedDeviceSensorData" cols="12">
              <v-card variant="outlined">
                <v-card-title class="d-flex align-center">
                  <v-icon class="mr-2" color="primary">mdi-database</v-icon>
                  Current Sensor Readings
                </v-card-title>
                <v-card-text>
                  <v-row>
                    <v-col
                      v-for="([key, value], index) in Object.entries(getSelectedDeviceSensorData || {})"
                      :key="index"
                      cols="6"
                      md="2"
                      sm="4"
                    >
                      <v-card class="text-center pa-3" variant="tonal">
                        <div class="text-subtitle-2 text-uppercase">{{ key }}</div>
                        <div class="text-h6 font-weight-bold">
                          {{ typeof value === 'number' ? value.toFixed(1) : value }}
                          <span v-if="key === 'temperature'" class="text-caption">°C</span>
                          <span v-else-if="key === 'humidity'" class="text-caption">%</span>
                          <span v-else-if="key.includes('pm')" class="text-caption">μg/m³</span>
                          <span v-else-if="key === 'co2'" class="text-caption">ppm</span>
                        </div>
                      </v-card>
                    </v-col>
                  </v-row>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn color="primary" variant="outlined" @click="showDeviceModal = false">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
  import * as d3 from 'd3'
  import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
  import { useAppStore } from '@/stores/app'

  // Types
  interface ChartDataPoint {
    time: Date
    aqi: number
    pm25: number
    pm10: number
    temperature: number
    humidity: number
    co2: number
  }

  interface Device {
    id: string
    name: string
    status: 'online' | 'offline'
    batteryLevel: number
    location: {
      name: string
      coordinates: { lat: number, lng: number }
    }
    lastSeen: string
  }

  interface DevicePerformanceData {
    name: string
    value: number
    status: string
  }

  const appStore = useAppStore()

  // Reactive data
  const selectedTimeframe = ref('7d')
  const chartType = ref('line')
  const selectedDevice = ref<string>('')
  const showDeviceModal = ref(false)
  const trendChart = ref<HTMLElement>()
  const performanceChart = ref<HTMLElement>()
  const correlationChart = ref<HTMLElement>()
  const deviceDetailChart = ref<HTMLElement>()

  // Options
  const timeframeOptions = [
    { title: 'Last 24 Hours', value: '24h' },
    { title: 'Last 7 Days', value: '7d' },
    { title: 'Last 30 Days', value: '30d' },
    { title: 'Last 3 Months', value: '3m' },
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
      priority: 'low',
    },
    {
      device: 'Factory Floor Monitor',
      message: 'Temperature sensor calibration needed',
      status: 'warning',
      icon: 'mdi-alert',
      priority: 'medium',
    },
    {
      device: 'Warehouse Monitor',
      message: 'Optimal performance, all sensors normal',
      status: 'success',
      icon: 'mdi-check',
      priority: 'low',
    },
    {
      device: 'Outdoor Monitor',
      message: 'High PM2.5 readings, check air filters',
      status: 'error',
      icon: 'mdi-alert-circle',
      priority: 'high',
    },
  ])

  // Chart initialization
  const initTrendChart = () => {
    if (!trendChart.value) return

    const container = d3.select(trendChart.value)
    container.selectAll('*').remove()

    const margin = { top: 20, right: 30, bottom: 40, left: 60 }
    const width = trendChart.value.clientWidth - margin.left - margin.right
    const height = 400 - margin.top - margin.bottom

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    // Generate sample data for demo with proper typing
    const data: ChartDataPoint[] = appStore.chartData?.slice(-50) || []

    if (data.length === 0) {
      svg.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2)
        .attr('text-anchor', 'middle')
        .style('font-size', '16px')
        .style('fill', '#666')
        .text('No data available')
      return
    }

    const xScale = d3.scaleTime()
      .domain(d3.extent(data, (d: ChartDataPoint) => d.time) as [Date, Date])
      .range([0, width])

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(data, (d: ChartDataPoint) => d.aqi) || 100])
      .range([height, 0])

    const line = d3.line<ChartDataPoint>()
      .x((d: ChartDataPoint) => xScale(d.time))
      .y((d: ChartDataPoint) => yScale(d.aqi))
      .curve(d3.curveMonotoneX)

    // Add axes with proper typing
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale).tickFormat((domainValue: d3.AxisDomain) => {
        return d3.timeFormat('%H:%M')(domainValue as Date)
      }))

    svg.append('g')
      .call(d3.axisLeft(yScale))

    // Add interactive features
    const tooltip = d3.select('body').append('div')
      .attr('class', 'chart-tooltip')
      .style('opacity', 0)
      .style('position', 'absolute')
      .style('background', 'rgba(0, 0, 0, 0.8)')
      .style('color', 'white')
      .style('padding', '8px')
      .style('border-radius', '4px')
      .style('font-size', '12px')
      .style('pointer-events', 'none')

    // Add line with animation
    const path = svg.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', '#1976d2')
      .attr('stroke-width', 2)
      .attr('d', line)

    // Animate line drawing
    const totalLength = (path.node() as SVGPathElement).getTotalLength()
    path
      .attr('stroke-dasharray', totalLength + ' ' + totalLength)
      .attr('stroke-dashoffset', totalLength)
      .transition()
      .duration(2000)
      .ease(d3.easeLinear)
      .attr('stroke-dashoffset', 0)

    // Add interactive dots
    svg.selectAll('.dot')
      .data(data)
      .enter().append('circle')
      .attr('class', 'dot')
      .attr('cx', (d: ChartDataPoint) => xScale(d.time))
      .attr('cy', (d: ChartDataPoint) => yScale(d.aqi))
      .attr('r', 4)
      .style('fill', '#1976d2')
      .style('cursor', 'pointer')
      .on('mouseover', function (event, d: ChartDataPoint) {
        d3.select(this).transition().duration(100).attr('r', 6)
        tooltip.transition().duration(200).style('opacity', 0.9)
        tooltip.html(`
        <strong>Time:</strong> ${d3.timeFormat('%H:%M')(d.time)}<br/>
        <strong>AQI:</strong> ${d.aqi.toFixed(1)}<br/>
        <strong>PM2.5:</strong> ${d.pm25.toFixed(1)} μg/m³<br/>
        <strong>Temperature:</strong> ${d.temperature.toFixed(1)}°C
      `)
          .style('left', (event.pageX + 10) + 'px')
          .style('top', (event.pageY - 28) + 'px')
      })
      .on('mouseout', function () {
        d3.select(this).transition().duration(100).attr('r', 4)
        tooltip.transition().duration(500).style('opacity', 0)
      })
      .on('click', function (event, d: ChartDataPoint) {
        // Add click interaction for detailed view
        console.log('Data point clicked:', d)
      })
  }

  const initPerformanceChart = () => {
    if (!performanceChart.value) return

    const container = d3.select(performanceChart.value)
    container.selectAll('*').remove()

    const width = performanceChart.value.clientWidth
    const height = 400
    const radius = Math.min(width, height) / 2 - 20

    const svg = container
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`)

    const data: DevicePerformanceData[] = appStore.devices.map((device: Device) => ({
      name: device.name,
      value: Math.random() * 100,
      status: device.status,
    }))

    const pie = d3.pie<DevicePerformanceData>().value((d: DevicePerformanceData) => d.value)
    const arc = d3.arc<d3.PieArcDatum<DevicePerformanceData>>()
      .innerRadius(radius * 0.4)
      .outerRadius(radius)

    const color = d3.scaleOrdinal()
      .domain(data.map((d: DevicePerformanceData) => d.name))
      .range(['#1976d2', '#388e3c', '#f57c00', '#d32f2f', '#7b1fa2', '#00796b'])

    // Add tooltip
    const tooltip = d3.select('body').append('div')
      .attr('class', 'chart-tooltip')
      .style('opacity', 0)
      .style('position', 'absolute')
      .style('background', 'rgba(0, 0, 0, 0.8)')
      .style('color', 'white')
      .style('padding', '8px')
      .style('border-radius', '4px')
      .style('font-size', '12px')
      .style('pointer-events', 'none')

    // Create arcs with interaction
    const arcs = svg.selectAll('.arc')
      .data(pie(data))
      .enter().append('g')
      .attr('class', 'arc')

    arcs.append('path')
      .attr('d', arc)
      .style('fill', (d: d3.PieArcDatum<DevicePerformanceData>) => color(d.data.name) as string)
      .style('stroke', 'white')
      .style('stroke-width', 2)
      .style('cursor', 'pointer')
      .on('mouseover', function (event, d: d3.PieArcDatum<DevicePerformanceData>) {
        d3.select(this)
          .transition()
          .duration(200)
          .style('opacity', 0.8)
          .attr('transform', 'scale(1.05)')

        tooltip.transition().duration(200).style('opacity', 0.9)
        tooltip.html(`
        <strong>${d.data.name}</strong><br/>
        <strong>Performance:</strong> ${d.data.value.toFixed(1)}%<br/>
        <strong>Status:</strong> ${d.data.status}
      `)
          .style('left', (event.pageX + 10) + 'px')
          .style('top', (event.pageY - 28) + 'px')
      })
      .on('mouseout', function () {
        d3.select(this)
          .transition()
          .duration(200)
          .style('opacity', 1)
          .attr('transform', 'scale(1)')

        tooltip.transition().duration(500).style('opacity', 0)
      })
      .on('click', function (event, d: d3.PieArcDatum<DevicePerformanceData>) {
        openDeviceAnalytics(d.data.name)
      })

    // Add labels with better positioning
    arcs.append('text')
      .attr('transform', (d: d3.PieArcDatum<DevicePerformanceData>) => `translate(${arc.centroid(d)})`)
      .attr('text-anchor', 'middle')
      .style('font-size', '11px')
      .style('font-weight', 'bold')
      .style('fill', 'white')
      .text((d: d3.PieArcDatum<DevicePerformanceData>) => {
        const name = d.data.name.split(' ')[0]
        return name.length > 8 ? name.slice(0, 8) + '...' : name
      })

    // Add center text
    svg.append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'middle')
      .style('font-size', '14px')
      .style('font-weight', 'bold')
      .style('fill', '#666')
      .text('Device Performance')
  }

  const initCorrelationChart = () => {
    if (!correlationChart.value) return

    const container = d3.select(correlationChart.value)
    container.selectAll('*').remove()

    const margin = { top: 50, right: 50, bottom: 50, left: 50 }
    const width = correlationChart.value.clientWidth - margin.left - margin.right
    const height = 350 - margin.top - margin.bottom

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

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
          yLabel: metrics[i],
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

  const openDeviceAnalytics = (deviceName: string) => {
    const device = appStore.devices.find((d: Device) => d.name === deviceName)
    if (device) {
      selectedDevice.value = device.id
      showDeviceModal.value = true
      setTimeout(() => {
        initDeviceDetailChart()
      }, 100)
    }
  }

  const initDeviceDetailChart = () => {
    if (!deviceDetailChart.value || !selectedDevice.value) return

    const container = d3.select(deviceDetailChart.value)
    container.selectAll('*').remove()

    const margin = { top: 20, right: 30, bottom: 40, left: 60 }
    const width = deviceDetailChart.value.clientWidth - margin.left - margin.right
    const height = 300 - margin.top - margin.bottom

    const svg = container
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    // Generate sample device-specific data
    const deviceData = generateDeviceData(selectedDevice.value)

    const xScale = d3.scaleTime()
      .domain(d3.extent(deviceData, (d: ChartDataPoint) => d.time) as [Date, Date])
      .range([0, width])

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(deviceData, (d: ChartDataPoint) => Math.max(d.aqi, d.pm25, d.temperature)) || 100])
      .range([height, 0])

    // Create multiple lines for different metrics
    const metrics = [
      { key: 'aqi', color: '#f44336', label: 'AQI' },
      { key: 'pm25', color: '#ff9800', label: 'PM2.5' },
      { key: 'temperature', color: '#2196f3', label: 'Temperature' },
    ]

    for (const metric of metrics) {
      const line = d3.line<ChartDataPoint>()
        .x((d: ChartDataPoint) => xScale(d.time))
        .y((d: ChartDataPoint) => yScale((d as any)[metric.key]))
        .curve(d3.curveMonotoneX)

      svg.append('path')
        .datum(deviceData)
        .attr('fill', 'none')
        .attr('stroke', metric.color)
        .attr('stroke-width', 2)
        .attr('d', line)
        .style('opacity', 0)
        .transition()
        .duration(1000)
        .style('opacity', 1)
    }

    // Add axes
    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale).tickFormat((domainValue: d3.AxisDomain) => {
        return d3.timeFormat('%H:%M')(domainValue as Date)
      }))

    svg.append('g')
      .call(d3.axisLeft(yScale))

    // Add legend
    const legend = svg.selectAll('.legend')
      .data(metrics)
      .enter().append('g')
      .attr('class', 'legend')
      .attr('transform', (d, i) => `translate(${width - 100}, ${i * 20 + 20})`)

    legend.append('rect')
      .attr('x', 0)
      .attr('width', 18)
      .attr('height', 18)
      .style('fill', d => d.color)

    legend.append('text')
      .attr('x', 24)
      .attr('y', 9)
      .attr('dy', '.35em')
      .style('text-anchor', 'start')
      .style('font-size', '12px')
      .text(d => d.label)
  }

  const generateDeviceData = (deviceId: string): ChartDataPoint[] => {
    const data: ChartDataPoint[] = []
    const now = new Date()

    for (let i = 23; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60 * 60 * 1000)
      data.push({
        time,
        aqi: 50 + Math.random() * 50 + Math.sin(i * 0.5) * 20,
        pm25: 20 + Math.random() * 30 + Math.sin(i * 0.3) * 10,
        pm10: 25 + Math.random() * 35 + Math.sin(i * 0.4) * 15,
        temperature: 20 + Math.random() * 15 + Math.sin(i * 0.2) * 5,
        humidity: 40 + Math.random() * 30 + Math.sin(i * 0.6) * 10,
        co2: 400 + Math.random() * 200 + Math.sin(i * 0.7) * 50,
      })
    }

    return data
  }

  const getSelectedDeviceData = computed(() => {
    if (!selectedDevice.value) return null
    return appStore.devices.find((d: Device) => d.id === selectedDevice.value)
  })

  const getSelectedDeviceSensorData = computed(() => {
    if (!selectedDevice.value) return null
    return appStore.getSensorData(selectedDevice.value)
  })

  // Watch for chart type changes to update trend chart
  watch(chartType, () => {
    setTimeout(() => {
      initTrendChart()
    }, 100)
  })

  // Watch for timeframe changes to update all charts
  watch(selectedTimeframe, () => {
    setTimeout(() => {
      initTrendChart()
      initPerformanceChart()
      initCorrelationChart()
    }, 100)
  })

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
