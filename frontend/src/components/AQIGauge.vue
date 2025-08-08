<template>
  <div class="aqi-gauge">
    <div ref="gaugeContainer" class="gauge-container">
      <div class="gauge-value">
        <div class="aqi-number">{{ Math.round(value) }}</div>
        <div class="aqi-label">AQI</div>
        <div class="aqi-category" :class="categoryClass">{{ category }}</div>
      </div>
    </div>

    <div class="aqi-info mt-4">
      <v-row>
        <v-col cols="12" md="6">
          <div class="text-center">
            <div class="text-h6 font-weight-bold">{{ deviceName }}</div>
            <div class="text-caption text-grey">Current Device</div>
          </div>
        </v-col>
        <v-col cols="12" md="6">
          <div class="text-center">
            <div class="text-h6 font-weight-bold" :class="categoryClass">{{ healthMessage }}</div>
            <div class="text-caption text-grey">Health Impact</div>
          </div>
        </v-col>
      </v-row>
    </div>

    <div class="aqi-scale mt-4">
      <div v-for="scale in aqiScale" :key="scale.label" class="scale-item">
        <div class="scale-color" :style="{ backgroundColor: scale.color }" />
        <div class="scale-info">
          <div class="scale-range">{{ scale.range }}</div>
          <div class="scale-label">{{ scale.label }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import * as d3 from 'd3'
  import { computed, nextTick, onMounted, ref, watch } from 'vue'

  interface Props {
    value: number
    deviceName: string
  }

  const props = defineProps<Props>()

  const gaugeContainer = ref<HTMLElement>()

  // AQI Scale definitions
  const aqiScale = [
    { range: '0-50', label: 'Good', color: '#00e400', min: 0, max: 50 },
    { range: '51-100', label: 'Moderate', color: '#ffff00', min: 51, max: 100 },
    { range: '101-150', label: 'Unhealthy for Sensitive', color: '#ff7e00', min: 101, max: 150 },
    { range: '151-200', label: 'Unhealthy', color: '#ff0000', min: 151, max: 200 },
    { range: '201-300', label: 'Very Unhealthy', color: '#8f3f97', min: 201, max: 300 },
    { range: '301+', label: 'Hazardous', color: '#7e0023', min: 301, max: 500 },
  ]

  // Computed properties
  const category = computed(() => {
    const scale = aqiScale.find(s => props.value >= s.min && props.value <= s.max)
    return scale?.label || 'Unknown'
  })

  const categoryColor = computed(() => {
    const scale = aqiScale.find(s => props.value >= s.min && props.value <= s.max)
    return scale?.color || '#666666'
  })

  const categoryClass = computed(() => {
    const val = props.value
    if (val <= 50) return 'text-success'
    if (val <= 100) return 'text-warning'
    if (val <= 150) return 'text-orange'
    if (val <= 200) return 'text-error'
    return 'text-purple'
  })

  const healthMessage = computed(() => {
    const val = props.value
    if (val <= 50) return 'Excellent'
    if (val <= 100) return 'Acceptable'
    if (val <= 150) return 'Sensitive Groups'
    if (val <= 200) return 'Everyone'
    if (val <= 300) return 'Very Unhealthy'
    return 'Hazardous'
  })

  // D3 Gauge
  let svg: d3.Selection<SVGGElement, unknown, null, undefined>
  let arc: d3.Arc<any, d3.DefaultArcObject>
  let needle: d3.Selection<SVGLineElement, unknown, null, undefined>

  const initGauge = () => {
    if (!gaugeContainer.value) return

    const container = d3.select(gaugeContainer.value)
    container.selectAll('*').remove()

    const size = 300
    const radius = size / 2 - 20
    const innerRadius = radius - 40

    const svgContainer = container
      .append('svg')
      .attr('width', size)
      .attr('height', size / 2 + 50)
      .style('display', 'block')
      .style('margin', '0 auto')

    svg = svgContainer
      .append('g')
      .attr('transform', `translate(${size / 2}, ${size / 2})`)

    // Create arc generator
    arc = d3.arc()
      .innerRadius(innerRadius)
      .outerRadius(radius)

    // Draw AQI segments
    const angleScale = d3.scaleLinear()
      .domain([0, 500])
      .range([-Math.PI / 2, Math.PI / 2])

    for (const scale of aqiScale) {
      const startAngle = angleScale(scale.min)
      const endAngle = angleScale(Math.min(scale.max, 500))

      svg.append('path')
        .datum({
          startAngle: startAngle,
          endAngle: endAngle,
        })
        .style('fill', scale.color)
        .style('opacity', 0.8)
        .attr('d', arc)
    }

    // Add tick marks
    const ticks = [0, 50, 100, 150, 200, 300, 500]
    for (const tick of ticks) {
      const angle = angleScale(tick)
      const x1 = Math.cos(angle) * (radius - 10)
      const y1 = Math.sin(angle) * (radius - 10)
      const x2 = Math.cos(angle) * radius
      const y2 = Math.sin(angle) * radius

      svg.append('line')
        .attr('x1', x1)
        .attr('y1', y1)
        .attr('x2', x2)
        .attr('y2', y2)
        .style('stroke', '#333')
        .style('stroke-width', 2)

      // Add tick labels
      const labelX = Math.cos(angle) * (radius + 15)
      const labelY = Math.sin(angle) * (radius + 15)

      svg.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .style('font-size', '12px')
        .style('font-weight', 'bold')
        .style('fill', '#333')
        .text(tick)
    }

    // Add needle
    needle = svg.append('line')
      .attr('x1', 0)
      .attr('y1', 0)
      .style('stroke', '#333')
      .style('stroke-width', 4)
      .style('stroke-linecap', 'round')

    // Add center circle
    svg.append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', 8)
      .style('fill', '#333')

    updateGauge()
  }

  const updateGauge = () => {
    if (!svg || !needle) return

    const angleScale = d3.scaleLinear()
      .domain([0, 500])
      .range([-Math.PI / 2, Math.PI / 2])

    const radius = 130
    const angle = angleScale(Math.min(props.value, 500))
    const x2 = Math.cos(angle) * (radius - 30)
    const y2 = Math.sin(angle) * (radius - 30)

    needle
      .transition()
      .duration(1000)
      .ease(d3.easeElastic)
      .attr('x2', x2)
      .attr('y2', y2)
      .style('stroke', categoryColor.value)
  }

  // Watch for value changes
  watch(() => props.value, () => {
    nextTick(() => updateGauge())
  })

  onMounted(() => {
    nextTick(() => initGauge())
  })
</script>

<style scoped>
	.aqi-gauge {
		text-align: center;
	}

	.gauge-container {
		position: relative;
		width: 100%;
		height: 200px;
	}

	.gauge-value {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		text-align: center;
	}

	.aqi-number {
		font-size: 3rem;
		font-weight: bold;
		line-height: 1;
	}

	.aqi-label {
		font-size: 1rem;
		color: #666;
		margin-top: -8px;
	}

	.aqi-category {
		font-size: 0.875rem;
		font-weight: 600;
		margin-top: 4px;
	}

	.aqi-scale {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 8px;
		margin-top: 20px;
	}

	.scale-item {
		display: flex;
		align-items: center;
		padding: 8px;
		border-radius: 8px;
		background: rgba(0, 0, 0, 0.02);
	}

	.scale-color {
		width: 20px;
		height: 20px;
		border-radius: 4px;
		margin-right: 12px;
	}

	.scale-info {
		flex: 1;
		text-align: left;
	}

	.scale-range {
		font-weight: 600;
		font-size: 0.875rem;
	}

	.scale-label {
		font-size: 0.75rem;
		color: #666;
	}

	.text-orange {
		color: #ff7e00 !important;
	}

	.text-purple {
		color: #8f3f97 !important;
	}
</style>
