<template>
  <div class="health-score">
    <!-- Circular Health Score -->
    <div ref="scoreContainer" class="score-circle-container">
      <div class="score-content">
        <div class="score-number" :class="scoreColorClass">{{ score }}</div>
        <div class="score-label">Health Score</div>
        <div class="score-category" :class="scoreColorClass">{{ category }}</div>
      </div>
    </div>

    <!-- Health Details -->
    <div class="health-details mt-6">
      <!-- Category Badge -->
      <div class="text-center mb-4">
        <v-chip class="px-6 py-2" :color="scoreColor" :prepend-icon="scoreIcon" size="large">
          <span class="text-h6 font-weight-bold">{{ category }}</span>
        </v-chip>
      </div>

      <!-- Score Breakdown -->
      <v-card class="mb-4" elevation="2">
        <v-card-title class="text-center bg-grey-lighten-4">
          <v-icon class="mr-2" icon="mdi-chart-donut" />
          Score Breakdown
        </v-card-title>
        <v-card-text class="pa-4">
          <div class="score-factors">
            <div v-for="factor in scoreFactors" :key="factor.name" class="factor-item">
              <div class="d-flex align-center justify-space-between mb-2">
                <span class="text-body-2 font-weight-medium">{{ factor.name }}</span>
                <span class="text-body-2" :class="getFactorColorClass(factor.impact)">
                  {{ factor.value }} {{ factor.unit }}
                </span>
              </div>
              <v-progress-linear
                :color="getFactorColor(factor.impact)"
                height="6"
                :model-value="factor.normalizedScore"
                rounded
              />
              <div class="text-caption text-grey mt-1">{{ factor.description }}</div>
            </div>
          </div>
        </v-card-text>
      </v-card>

      <!-- Primary Concerns -->
      <v-card v-if="concerns.length > 0" class="mb-4" elevation="2">
        <v-card-title class="bg-error text-white">
          <v-icon class="mr-2" icon="mdi-alert-circle" />
          Primary Concerns
        </v-card-title>
        <v-card-text class="pa-0">
          <v-list density="compact">
            <v-list-item v-for="(concern, index) in concerns" :key="index">
              <template #prepend>
                <v-icon color="error" icon="mdi-alert" size="small" />
              </template>
              <v-list-item-title class="text-body-2">{{ concern }}</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-card-text>
      </v-card>

      <!-- Health Recommendations -->
      <v-card elevation="2">
        <v-card-title class="bg-info text-white">
          <v-icon class="mr-2" icon="mdi-medical-bag" />
          Health Recommendations
        </v-card-title>
        <v-card-text class="pa-4">
          <v-list density="compact">
            <v-list-item v-for="(recommendation, index) in healthRecommendations" :key="index">
              <template #prepend>
                <v-icon :color="recommendation.color" :icon="recommendation.icon" size="small" />
              </template>
              <v-list-item-title class="text-body-2">{{ recommendation.text }}</v-list-item-title>
              <v-list-item-subtitle class="text-caption">{{ recommendation.category }}</v-list-item-subtitle>
            </v-list-item>
          </v-list>
        </v-card-text>
      </v-card>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import * as d3 from 'd3'
  import { computed, nextTick, onMounted, ref, watch } from 'vue'

  interface Props {
    score: number
    category: string
    concerns: string[]
  }

  const props = defineProps<Props>()

  const scoreContainer = ref<HTMLElement>()

  // Computed properties
  const scoreColor = computed(() => {
    if (props.score >= 80) return 'success'
    if (props.score >= 60) return 'info'
    if (props.score >= 40) return 'warning'
    if (props.score >= 20) return 'orange'
    return 'error'
  })

  const scoreColorClass = computed(() => `text-${scoreColor.value}`)

  const scoreIcon = computed(() => {
    if (props.score >= 80) return 'mdi-heart'
    if (props.score >= 60) return 'mdi-heart-pulse'
    if (props.score >= 40) return 'mdi-heart-half'
    if (props.score >= 20) return 'mdi-heart-broken'
    return 'mdi-heart-off'
  })

  // Mock score factors (in a real app, this would come from the backend)
  const scoreFactors = computed(() => [
    {
      name: 'PM2.5 Impact',
      value: 15, // This would be actual PM2.5 value
      unit: 'µg/m³',
      normalizedScore: Math.max(0, Math.min(100, 100 - (15 / 35) * 100)),
      impact: 15 > 35 ? 'negative' : (15 > 12 ? 'moderate' : 'positive'),
      description: 'Fine particulate matter effect on respiratory health',
    },
    {
      name: 'Air Quality',
      value: Math.round((props.score / 100) * 150), // Mock AQI based on score
      unit: 'AQI',
      normalizedScore: props.score,
      impact: props.score > 80 ? 'positive' : (props.score > 40 ? 'moderate' : 'negative'),
      description: 'Overall air quality index impact',
    },
    {
      name: 'Chemical Exposure',
      value: 85, // Mock value
      unit: 'ppb',
      normalizedScore: Math.max(0, Math.min(100, 100 - (85 / 200) * 100)),
      impact: 85 > 150 ? 'negative' : (85 > 75 ? 'moderate' : 'positive'),
      description: 'Volatile organic compounds and gases',
    },
    {
      name: 'Environmental',
      value: 78, // Mock combined environmental score
      unit: '%',
      normalizedScore: 78,
      impact: 78 > 70 ? 'positive' : (78 > 50 ? 'moderate' : 'negative'),
      description: 'Temperature, humidity, and pressure conditions',
    },
  ])

  const getFactorColor = (impact: string) => {
    switch (impact) {
      case 'positive': { return 'success'
      }
      case 'moderate': { return 'warning'
      }
      case 'negative': { return 'error'
      }
      default: { return 'grey'
      }
    }
  }

  const getFactorColorClass = (impact: string) => {
    switch (impact) {
      case 'positive': { return 'text-success'
      }
      case 'moderate': { return 'text-warning'
      }
      case 'negative': { return 'text-error'
      }
      default: { return 'text-grey'
      }
    }
  }

  const healthRecommendations = computed(() => {
    const recommendations = []

    if (props.score < 50) {
      recommendations.push({
        text: 'Limit outdoor activities, especially for sensitive individuals',
        category: 'Activity',
        icon: 'mdi-run-fast',
        color: 'error',
      })
      recommendations.push({
        text: 'Use air purifiers indoors with HEPA filters',
        category: 'Indoor Air',
        icon: 'mdi-air-filter',
        color: 'info',
      })
      recommendations.push({
        text: 'Keep windows closed during poor air quality periods',
        category: 'Ventilation',
        icon: 'mdi-window-closed',
        color: 'warning',
      })
    } else if (props.score < 75) {
      recommendations.push({
        text: 'Consider wearing masks outdoors if sensitive',
        category: 'Protection',
        icon: 'mdi-face-mask',
        color: 'warning',
      })
      recommendations.push({
        text: 'Maintain good indoor ventilation',
        category: 'Ventilation',
        icon: 'mdi-fan',
        color: 'info',
      })
    } else {
      recommendations.push({
        text: 'Excellent air quality - enjoy outdoor activities',
        category: 'Activity',
        icon: 'mdi-weather-sunny',
        color: 'success',
      })
      recommendations.push({
        text: 'Consider opening windows for natural ventilation',
        category: 'Ventilation',
        icon: 'mdi-window-open',
        color: 'success',
      })
    }

    // Add concern-specific recommendations
    if (props.concerns.includes('High PM2.5 levels')) {
      recommendations.push({
        text: 'Avoid vigorous outdoor exercise',
        category: 'Exercise',
        icon: 'mdi-dumbbell',
        color: 'error',
      })
    }

    if (props.concerns.includes('Elevated CO2')) {
      recommendations.push({
        text: 'Increase ventilation to reduce CO2 buildup',
        category: 'Ventilation',
        icon: 'mdi-air-purifier',
        color: 'warning',
      })
    }

    return recommendations
  })

  // D3 Circular Progress
  let svg: d3.Selection<SVGGElement, unknown, null, undefined>

  const initScoreCircle = () => {
    if (!scoreContainer.value) return

    const container = d3.select(scoreContainer.value)
    container.selectAll('svg').remove()

    const size = 200
    const radius = size / 2 - 20
    const strokeWidth = 12

    const svgContainer = container
      .append('svg')
      .attr('width', size)
      .attr('height', size)
      .style('position', 'absolute')
      .style('top', '0')
      .style('left', '50%')
      .style('transform', 'translateX(-50%)')

    svg = svgContainer
      .append('g')
      .attr('transform', `translate(${size / 2}, ${size / 2})`)

    // Background circle
    svg.append('circle')
      .attr('r', radius)
      .style('fill', 'none')
      .style('stroke', '#e0e0e0')
      .style('stroke-width', strokeWidth)

    // Progress circle

    updateScoreCircle()
  }

  const updateScoreCircle = () => {
    if (!svg) return

    const radius = 80
    const circumference = 2 * Math.PI * radius
    const progress = (props.score / 100) * circumference

    const progressCircle = svg.select('circle:nth-child(2)')

    progressCircle
      .style('stroke-dasharray', `${circumference} ${circumference}`)
      .style('stroke-dashoffset', circumference)
      .style('stroke', getColorHex(scoreColor.value))
      .transition()
      .duration(1500)
      .ease(d3.easeCircleOut)
      .style('stroke-dashoffset', circumference - progress)
  }

  const getColorHex = (colorName: string): string => {
    const colors: Record<string, string> = {
      success: '#4caf50',
      info: '#2196f3',
      warning: '#ff9800',
      orange: '#ff5722',
      error: '#f44336',
    }
    return colors[colorName] || '#666666'
  }

  // Watch for score changes
  watch(() => props.score, () => {
    nextTick(() => updateScoreCircle())
  })

  onMounted(() => {
    nextTick(() => initScoreCircle())
  })
</script>

<style scoped>
	.health-score {
		width: 100%;
	}

	.score-circle-container {
		position: relative;
		height: 200px;
		margin-bottom: 20px;
	}

	.score-content {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		text-align: center;
		z-index: 1;
	}

	.score-number {
		font-size: 3rem;
		font-weight: bold;
		line-height: 1;
	}

	.score-label {
		font-size: 0.875rem;
		color: #666;
		margin-top: -4px;
	}

	.score-category {
		font-size: 1rem;
		font-weight: 600;
		margin-top: 4px;
	}

	.factor-item {
		margin-bottom: 20px;
		padding: 12px;
		border-radius: 8px;
		background: rgba(0, 0, 0, 0.02);
	}

	.factor-item:last-child {
		margin-bottom: 0;
	}

	.health-details {
		animation: fadeInUp 0.6s ease-out;
	}

	@keyframes fadeInUp {
		from {
			opacity: 0;
			transform: translateY(20px);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.text-orange {
		color: #ff5722 !important;
	}

	@media (max-width: 768px) {
		.score-circle-container {
			height: 160px;
		}

		.score-number {
			font-size: 2.5rem;
		}

		.factor-item {
			padding: 8px;
		}
	}
</style>
