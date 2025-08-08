<template>
  <div class="real-time-chart">
    <div class="chart-controls mb-4">
      <v-row align="center">
        <v-col cols="12" md="6">
          <v-select
            v-model="selectedMetric"
            density="compact"
            item-title="label"
            item-value="key"
            :items="metrics"
            label="Metric"
            variant="outlined"
          />
        </v-col>
        <v-col cols="12" md="6">
          <v-select
            v-model="timeRange"
            density="compact"
            item-title="label"
            item-value="value"
            :items="timeRanges"
            label="Time Range"
            variant="outlined"
          />
        </v-col>
      </v-row>
    </div>

    <div ref="chartContainer" class="chart-container" style="height: 400px; width: 100%;" />

    <div class="chart-legend mt-4">
      <v-row>
        <v-col cols="12" md="6">
          <div class="d-flex align-center">
            <div class="legend-color" :style="{ backgroundColor: currentMetric.color }" />
            <span class="text-body-2 ml-2">{{ currentMetric.label }}</span>
            <v-spacer />
            <span class="text-h6 font-weight-bold">{{ latestValue }} {{ currentMetric.unit }}</span>
          </div>
        </v-col>
        <v-col cols="12" md="6">
          <div class="text-right">
            <div class="text-caption text-grey">Last updated: {{ lastUpdate }}</div>
          </div>
        </v-col>
      </v-row>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import * as d3 from 'd3'
  import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

  interface ChartDataPoint {
    time: Date
    deviceId: string
    pm25: number
    pm10: number
    co2: number
    aqi: number
  }

  interface Props {
    data: ChartDataPoint[]
    selectedDevice: string
  }

  const props = defineProps<Props>()

  // Reactive data
  const chartContainer = ref<HTMLElement>()
  const selectedMetric = ref('pm25')
  const timeRange = ref(30) // minutes

  // Chart configuration
  const metrics = [
    { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', color: '#ff5722', threshold: 35 },
    { key: 'pm10', label: 'PM10', unit: 'µg/m³', color: '#ff9800', threshold: 50 },
    { key: 'co2', label: 'CO2', unit: 'ppm', color: '#2196f3', threshold: 1000 },
    { key: 'aqi', label: 'AQI', unit: '', color: '#9c27b0', threshold: 100 },
  ]

  const timeRanges = [
    { label: '15 minutes', value: 15 },
    { label: '30 minutes', value: 30 },
    { label: '1 hour', value: 60 },
    { label: '3 hours', value: 180 },
    { label: '6 hours', value: 360 },
  ]

  // Computed properties
  const currentMetric = computed(() => {
    return metrics.find(m => m.key === selectedMetric.value) || metrics[0]
  })

  const filteredData = computed(() => {
    const now = new Date()
    const cutoff = new Date(now.getTime() - timeRange.value * 60 * 1000)

    return props.data
      .filter(d => {
        const isInTimeRange = d.time >= cutoff
        const isSelectedDevice = !props.selectedDevice || d.deviceId === props.selectedDevice
        return isInTimeRange && isSelectedDevice
      })
      .sort((a, b) => a.time.getTime() - b.time.getTime())
  })

  const latestValue = computed(() => {
    const latest = filteredData.value.at(-1)
    return latest ? Math.round(latest[selectedMetric.value as keyof ChartDataPoint] as number * 10) / 10 : 0
  })

  const lastUpdate = computed(() => {
    const latest = filteredData.value.at(-1)
    return latest ? latest.time.toLocaleTimeString() : 'No data'
  })

  // D3 Chart
  let svg: d3.Selection<SVGGElement, unknown, null, undefined>
  let xScale: d3.ScaleTime<number, number>
  let yScale: d3.ScaleLinear<number, number>
  let line: d3.Line<ChartDataPoint>
  let xAxis: d3.Selection<SVGGElement, unknown, null, undefined>
  let yAxis: d3.Selection<SVGGElement, unknown, null, undefined>
  let path: d3.Selection<SVGPathElement, unknown, null, undefined>
  let thresholdLine: d3.Selection<SVGLineElement, unknown, null, undefined>

  const margin = { top: 20, right: 30, bottom: 40, left: 60 }

  const initChart = () => {
    if (!chartContainer.value) return

    const container = d3.select(chartContainer.value)
    container.selectAll('*').remove()

    const containerRect = chartContainer.value.getBoundingClientRect()
    const width = containerRect.width - margin.left - margin.right
    const height = 400 - margin.top - margin.bottom

    const svgContainer = container
      .append('svg')
      .attr('width', containerRect.width)
      .attr('height', 400)

    svg = svgContainer
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    // Initialize scales
    xScale = d3.scaleTime().range([0, width])
    yScale = d3.scaleLinear().range([height, 0])

    // Initialize line generator
    line = d3.line<ChartDataPoint>()
      .x(d => xScale(d.time))
      .y(d => yScale(d[selectedMetric.value as keyof ChartDataPoint] as number))
      .curve(d3.curveMonotoneX)

    // Add axes
    xAxis = svg.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${height})`)

    yAxis = svg.append('g')
      .attr('class', 'y-axis')

    // Add threshold line
    thresholdLine = svg.append('line')
      .attr('class', 'threshold-line')
      .style('stroke', '#ff4444')
      .style('stroke-width', 2)
      .style('stroke-dasharray', '5,5')
      .style('opacity', 0.7)

    // Add path for the line
    path = svg.append('path')
      .attr('class', 'line')
      .style('fill', 'none')
      .style('stroke-width', 3)

    // Add grid lines
    svg.append('g')
      .attr('class', 'grid')
      .attr('transform', `translate(0,${height})`)

    svg.append('g')
      .attr('class', 'grid')

    updateChart()
  }

  const updateChart = () => {
    if (!svg || filteredData.value.length === 0) return

    const containerRect = chartContainer.value?.getBoundingClientRect()
    if (!containerRect) return

    const width = containerRect.width - margin.left - margin.right
    const height = 400 - margin.top - margin.bottom

    // Update scales
    const xExtent = d3.extent(filteredData.value, d => d.time) as [Date, Date]
    const yExtent = d3.extent(filteredData.value, d => d[selectedMetric.value as keyof ChartDataPoint] as number) as [number, number]

    // Add some padding to y scale
    const yPadding = (yExtent[1] - yExtent[0]) * 0.1

    xScale.domain(xExtent).range([0, width])
    yScale.domain([Math.max(0, yExtent[0] - yPadding), yExtent[1] + yPadding]).range([height, 0])

    // Update line generator
    line.x(d => xScale(d.time))
      .y(d => yScale(d[selectedMetric.value as keyof ChartDataPoint] as number))

    // Update axes
    xAxis.transition()
      .duration(500)
      .call(d3.axisBottom(xScale)
        .tickFormat(d3.timeFormat('%H:%M'))
        .ticks(6))

    yAxis.transition()
      .duration(500)
      .call(d3.axisLeft(yScale)
        .tickFormat(d => `${d}${currentMetric.value.unit}`))

    // Update threshold line
    const threshold = currentMetric.value.threshold
    if (threshold && yScale.domain()[1] >= threshold) {
      thresholdLine
        .attr('x1', 0)
        .attr('x2', width)
        .attr('y1', yScale(threshold))
        .attr('y2', yScale(threshold))
        .style('opacity', 0.7)
    } else {
      thresholdLine.style('opacity', 0)
    }

    // Update path
    path.datum(filteredData.value)
      .transition()
      .duration(500)
      .attr('d', line)
      .style('stroke', currentMetric.value.color)

    // Add data points
    const circles = svg.selectAll('.data-point')
      .data(filteredData.value, (d: any) => d.time.getTime())

    circles.enter()
      .append('circle')
      .attr('class', 'data-point')
      .attr('r', 0)
      .attr('cx', d => xScale(d.time))
      .attr('cy', d => yScale(d[selectedMetric.value as keyof ChartDataPoint] as number))
      .style('fill', currentMetric.value.color)
      .style('stroke', 'white')
      .style('stroke-width', 2)
      .transition()
      .duration(300)
      .attr('r', 4)

    circles.transition()
      .duration(500)
      .attr('cx', d => xScale(d.time))
      .attr('cy', d => yScale(d[selectedMetric.value as keyof ChartDataPoint] as number))
      .style('fill', currentMetric.value.color)

    circles.exit()
      .transition()
      .duration(300)
      .attr('r', 0)
      .remove()

    // Update grid lines
    svg.select('.grid')
      .transition()
      .duration(500)
      .call(d3.axisBottom(xScale)
        .tickSize(-height)
        .tickFormat(() => ''))

    svg.selectAll('.grid line')
      .style('stroke', '#e0e0e0')
      .style('stroke-width', 1)

    svg.selectAll('.grid path')
      .style('stroke-width', 0)
  }

  // Watch for changes
  watch(() => props.data, () => {
    nextTick(() => updateChart())
  }, { deep: true })

  watch(selectedMetric, () => {
    nextTick(() => updateChart())
  })

  watch(timeRange, () => {
    nextTick(() => updateChart())
  })

  watch(() => props.selectedDevice, () => {
    nextTick(() => updateChart())
  })

  // Handle window resize
  const handleResize = () => {
    nextTick(() => {
      if (chartContainer.value) {
        initChart()
      }
    })
  }

  onMounted(() => {
    nextTick(() => {
      initChart()
      window.addEventListener('resize', handleResize)
    })
  })

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
  })
</script>

<style scoped>
	.real-time-chart {
		width: 100%;
	}

	.chart-container {
		border: 1px solid #e0e0e0;
		border-radius: 8px;
		background: white;
		overflow: hidden;
	}

	.legend-color {
		width: 16px;
		height: 16px;
		border-radius: 2px;
	}

	:deep(.tick text) {
		font-size: 12px;
		fill: #666;
	}

	:deep(.grid line) {
		stroke: #e0e0e0;
		stroke-dasharray: 2, 2;
	}

	:deep(.threshold-line) {
		stroke: #ff4444;
		stroke-width: 2;
		stroke-dasharray: 5, 5;
		opacity: 0.7;
	}

	:deep(.data-point) {
		cursor: pointer;
	}

	:deep(.data-point:hover) {
		r: 6;
	}
</style>
