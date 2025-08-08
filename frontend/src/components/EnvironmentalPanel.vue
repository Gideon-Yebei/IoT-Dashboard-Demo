<template>
  <div class="environmental-panel">
    <v-row>
      <!-- Temperature -->
      <v-col cols="12" md="4">
        <v-card class="h-100" elevation="2">
          <v-card-text class="text-center pa-6">
            <v-avatar class="mb-3" color="orange" size="60">
              <v-icon color="white" icon="mdi-thermometer" size="30" />
            </v-avatar>
            <div class="text-h3 font-weight-bold mb-2">
              {{ formatValue(data?.temperature, '°C') }}
            </div>
            <div class="text-subtitle-1 text-grey-darken-1 mb-3">Temperature</div>
            <v-progress-linear
              :color="temperatureColor"
              height="6"
              :model-value="temperatureProgress"
              rounded
            />
            <div class="text-caption mt-2" :class="temperatureColor + '--text'">
              {{ getTemperatureStatus(data?.temperature) }}
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Humidity -->
      <v-col cols="12" md="4">
        <v-card class="h-100" elevation="2">
          <v-card-text class="text-center pa-6">
            <v-avatar class="mb-3" color="blue" size="60">
              <v-icon color="white" icon="mdi-water-percent" size="30" />
            </v-avatar>
            <div class="text-h3 font-weight-bold mb-2">
              {{ formatValue(data?.humidity, '%') }}
            </div>
            <div class="text-subtitle-1 text-grey-darken-1 mb-3">Humidity</div>
            <v-progress-linear
              :color="humidityColor"
              height="6"
              :model-value="data?.humidity || 0"
              rounded
            />
            <div class="text-caption mt-2" :class="humidityColor + '--text'">
              {{ getHumidityStatus(data?.humidity) }}
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Pressure -->
      <v-col cols="12" md="4">
        <v-card class="h-100" elevation="2">
          <v-card-text class="text-center pa-6">
            <v-avatar class="mb-3" color="purple" size="60">
              <v-icon color="white" icon="mdi-gauge" size="30" />
            </v-avatar>
            <div class="text-h3 font-weight-bold mb-2">
              {{ formatValue(data?.pressure, ' hPa') }}
            </div>
            <div class="text-subtitle-1 text-grey-darken-1 mb-3">Pressure</div>
            <v-progress-linear
              :color="pressureColor"
              height="6"
              :model-value="pressureProgress"
              rounded
            />
            <div class="text-caption mt-2" :class="pressureColor + '--text'">
              {{ getPressureStatus(data?.pressure) }}
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Detailed Conditions -->
    <v-row class="mt-4">
      <v-col cols="12">
        <v-card elevation="2">
          <v-card-title class="bg-grey-lighten-4">
            <v-icon class="mr-2" icon="mdi-information" />
            Environmental Conditions Analysis
          </v-card-title>
          <v-card-text class="pa-6">
            <v-row>
              <!-- Comfort Index -->
              <v-col cols="12" md="6">
                <div class="condition-item">
                  <div class="d-flex align-center mb-2">
                    <v-icon class="mr-2" :color="comfortIndex.color" :icon="comfortIndex.icon" />
                    <span class="text-h6 font-weight-bold">Comfort Index</span>
                    <v-spacer />
                    <v-chip :color="comfortIndex.color" size="small">{{ comfortIndex.score }}/100</v-chip>
                  </div>
                  <div class="text-body-2 text-grey-darken-1">{{ comfortIndex.description }}</div>
                </div>
              </v-col>

              <!-- Heat Index -->
              <v-col cols="12" md="6">
                <div class="condition-item">
                  <div class="d-flex align-center mb-2">
                    <v-icon class="mr-2" :color="heatIndex.color" :icon="heatIndex.icon" />
                    <span class="text-h6 font-weight-bold">Heat Index</span>
                    <v-spacer />
                    <v-chip :color="heatIndex.color" size="small">{{ formatValue(heatIndex.value, '°C') }}</v-chip>
                  </div>
                  <div class="text-body-2 text-grey-darken-1">{{ heatIndex.description }}</div>
                </div>
              </v-col>

              <!-- Dew Point -->
              <v-col cols="12" md="6">
                <div class="condition-item">
                  <div class="d-flex align-center mb-2">
                    <v-icon class="mr-2" color="info" icon="mdi-water-outline" />
                    <span class="text-h6 font-weight-bold">Dew Point</span>
                    <v-spacer />
                    <v-chip color="info" size="small">{{ formatValue(dewPoint, '°C') }}</v-chip>
                  </div>
                  <div class="text-body-2 text-grey-darken-1">{{ getDewPointDescription(dewPoint) }}</div>
                </div>
              </v-col>

              <!-- Pressure Trend -->
              <v-col cols="12" md="6">
                <div class="condition-item">
                  <div class="d-flex align-center mb-2">
                    <v-icon class="mr-2" :color="pressureTrend.color" :icon="pressureTrend.icon" />
                    <span class="text-h6 font-weight-bold">Pressure Trend</span>
                    <v-spacer />
                    <v-chip :color="pressureTrend.color" size="small">{{ pressureTrend.label }}</v-chip>
                  </div>
                  <div class="text-body-2 text-grey-darken-1">{{ pressureTrend.description }}</div>
                </div>
              </v-col>
            </v-row>

            <!-- Environmental Recommendations -->
            <v-divider class="my-4" />
            <div class="mb-3">
              <v-icon class="mr-2" color="warning" icon="mdi-lightbulb" />
              <span class="text-h6 font-weight-bold">Recommendations</span>
            </div>
            <v-list density="compact">
              <v-list-item v-for="(recommendation, index) in environmentalRecommendations" :key="index">
                <template #prepend>
                  <v-icon :color="recommendation.color" :icon="recommendation.icon" size="small" />
                </template>
                <v-list-item-title class="text-body-2">{{ recommendation.text }}</v-list-item-title>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script lang="ts" setup>
  import { computed } from 'vue'

  interface EnvironmentalData {
    temperature: number
    humidity: number
    pressure: number
  }

  interface Props {
    data: EnvironmentalData | null
  }

  const props = defineProps<Props>()

  // Utility functions
  const formatValue = (value: number | undefined, unit = ''): string => {
    if (value === undefined || value === null) return 'N/A'
    return `${Math.round(value * 10) / 10}${unit}`
  }

  // Temperature calculations
  const temperatureProgress = computed(() => {
    if (!props.data?.temperature) return 0
    // Scale temperature from -10°C to 40°C to 0-100%
    return Math.max(0, Math.min(100, ((props.data.temperature + 10) / 50) * 100))
  })

  const temperatureColor = computed(() => {
    const temp = props.data?.temperature || 0
    if (temp < 10) return 'blue'
    if (temp < 18) return 'light-blue'
    if (temp < 25) return 'green'
    if (temp < 30) return 'orange'
    return 'red'
  })

  const getTemperatureStatus = (temp: number | undefined): string => {
    if (!temp) return 'No data'
    if (temp < 10) return 'Too Cold'
    if (temp < 18) return 'Cool'
    if (temp < 25) return 'Comfortable'
    if (temp < 30) return 'Warm'
    return 'Too Hot'
  }

  // Humidity calculations
  const humidityColor = computed(() => {
    const humidity = props.data?.humidity || 0
    if (humidity < 30) return 'orange'
    if (humidity < 60) return 'green'
    if (humidity < 80) return 'yellow'
    return 'red'
  })

  const getHumidityStatus = (humidity: number | undefined): string => {
    if (!humidity) return 'No data'
    if (humidity < 30) return 'Too Dry'
    if (humidity < 60) return 'Comfortable'
    if (humidity < 80) return 'Humid'
    return 'Too Humid'
  }

  // Pressure calculations
  const pressureProgress = computed(() => {
    if (!props.data?.pressure) return 0
    // Scale pressure from 980 to 1030 hPa to 0-100%
    return Math.max(0, Math.min(100, ((props.data.pressure - 980) / 50) * 100))
  })

  const pressureColor = computed(() => {
    const pressure = props.data?.pressure || 1013
    if (pressure < 1000) return 'red'
    if (pressure < 1010) return 'orange'
    if (pressure < 1020) return 'green'
    return 'blue'
  })

  const getPressureStatus = (pressure: number | undefined): string => {
    if (!pressure) return 'No data'
    if (pressure < 1000) return 'Very Low'
    if (pressure < 1010) return 'Low'
    if (pressure < 1020) return 'Normal'
    return 'High'
  }

  // Advanced calculations
  const comfortIndex = computed(() => {
    if (!props.data) return { score: 0, color: 'grey', icon: 'mdi-help', description: 'No data available' }

    const { temperature, humidity } = props.data

    // Simple comfort index calculation
    let score = 100

    // Temperature comfort (20-24°C is optimal)
    if (temperature < 18 || temperature > 26) score -= 20
    else if (temperature < 20 || temperature > 24) score -= 10

    // Humidity comfort (40-60% is optimal)
    if (humidity < 30 || humidity > 70) score -= 20
    else if (humidity < 40 || humidity > 60) score -= 10

    score = Math.max(0, score)

    let color = 'green'
    let icon = 'mdi-emoticon-happy'
    let description = 'Excellent comfort conditions'

    if (score < 50) {
      color = 'red'
      icon = 'mdi-emoticon-sad'
      description = 'Poor comfort conditions'
    } else if (score < 75) {
      color = 'orange'
      icon = 'mdi-emoticon-neutral'
      description = 'Fair comfort conditions'
    }

    return { score, color, icon, description }
  })

  const heatIndex = computed(() => {
    if (!props.data) return { value: 0, color: 'grey', icon: 'mdi-help', description: 'No data available' }

    const { temperature, humidity } = props.data

    // Simplified heat index calculation
    let heatIndex = temperature
    if (temperature > 26) {
      heatIndex = temperature + (humidity - 40) * 0.1
    }

    let color = 'green'
    let icon = 'mdi-thermometer'
    let description = 'Comfortable temperature'

    if (heatIndex > 32) {
      color = 'red'
      icon = 'mdi-thermometer-alert'
      description = 'Extreme caution advised'
    } else if (heatIndex > 27) {
      color = 'orange'
      icon = 'mdi-thermometer-high'
      description = 'Caution advised'
    }

    return { value: heatIndex, color, icon, description }
  })

  const dewPoint = computed(() => {
    if (!props.data) return 0

    const { temperature, humidity } = props.data

    // Simplified dew point calculation
    const a = 17.27
    const b = 237.7
    const alpha = ((a * temperature) / (b + temperature)) + Math.log(humidity / 100)

    return (b * alpha) / (a - alpha)
  })

  const getDewPointDescription = (dewPoint: number): string => {
    if (dewPoint < 10) return 'Very dry conditions'
    if (dewPoint < 16) return 'Comfortable conditions'
    if (dewPoint < 21) return 'Somewhat humid'
    if (dewPoint < 24) return 'Very humid and uncomfortable'
    return 'Extremely humid'
  }

  const pressureTrend = computed(() => {
    // This would normally use historical data to determine trend
    // For now, we'll use a simple static analysis
    const pressure = props.data?.pressure || 1013

    if (pressure > 1020) {
      return {
        label: 'Rising',
        color: 'blue',
        icon: 'mdi-trending-up',
        description: 'High pressure, fair weather expected',
      }
    } else if (pressure < 1000) {
      return {
        label: 'Falling',
        color: 'red',
        icon: 'mdi-trending-down',
        description: 'Low pressure, unsettled weather possible',
      }
    } else {
      return {
        label: 'Stable',
        color: 'green',
        icon: 'mdi-trending-neutral',
        description: 'Stable pressure, conditions should persist',
      }
    }
  })

  const environmentalRecommendations = computed(() => {
    if (!props.data) return []

    const { temperature, humidity, pressure } = props.data
    const recommendations = []

    if (temperature < 18) {
      recommendations.push({
        text: 'Consider increasing heating for comfort',
        icon: 'mdi-fire',
        color: 'orange',
      })
    } else if (temperature > 26) {
      recommendations.push({
        text: 'Consider cooling to improve comfort',
        icon: 'mdi-snowflake',
        color: 'blue',
      })
    }

    if (humidity < 30) {
      recommendations.push({
        text: 'Use a humidifier to increase moisture',
        icon: 'mdi-water-plus',
        color: 'blue',
      })
    } else if (humidity > 70) {
      recommendations.push({
        text: 'Use a dehumidifier to reduce moisture',
        icon: 'mdi-water-minus',
        color: 'orange',
      })
    }

    if (pressure < 1000) {
      recommendations.push({
        text: 'Monitor for weather changes',
        icon: 'mdi-weather-cloudy',
        color: 'grey',
      })
    }

    if (recommendations.length === 0) {
      recommendations.push({
        text: 'Environmental conditions are optimal',
        icon: 'mdi-check-circle',
        color: 'green',
      })
    }

    return recommendations
  })
</script>

<style scoped>
	.environmental-panel {
		width: 100%;
	}

	.condition-item {
		padding: 16px;
		border-radius: 8px;
		background: rgba(0, 0, 0, 0.02);
		margin-bottom: 16px;
	}

	.condition-item:last-child {
		margin-bottom: 0;
	}

	.v-progress-linear {
		border-radius: 3px;
	}

	.v-card {
		transition: all 0.3s ease;
	}

	.v-card:hover {
		transform: translateY(-2px);
	}

	@media (max-width: 768px) {
		.condition-item {
			padding: 12px;
		}
	}
</style>
