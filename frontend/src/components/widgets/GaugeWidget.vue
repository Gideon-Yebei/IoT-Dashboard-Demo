<template>
  <div class="gauge-widget">
    <!-- Main Gauge Display -->
    <div class="gauge-container" ref="gaugeContainer">
      <svg 
        :width="size" 
        :height="size" 
        :viewBox="`0 0 ${size} ${size}`"
        class="gauge-svg"
      >
        <!-- Background Arc -->
        <path
          :d="backgroundArcPath"
          :stroke="backgroundColor"
          :stroke-width="strokeWidth"
          fill="none"
          class="gauge-background"
        />
        
        <!-- Progress Arc -->
        <path
          :d="progressArcPath"
          :stroke="gaugeColor"
          :stroke-width="strokeWidth"
          fill="none"
          class="gauge-progress"
          :style="{ strokeDasharray: progressDashArray, strokeDashoffset: progressDashOffset }"
        />
        
        <!-- Gradient Definition -->
        <defs>
          <linearGradient :id="`gauge-gradient-${widget.id}`" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" :stop-color="gradientStart" />
            <stop offset="100%" :stop-color="gradientEnd" />
          </linearGradient>
        </defs>
        
        <!-- Center Circle -->
        <circle
          :cx="center"
          :cy="center"
          :r="centerRadius"
          :fill="centerFill"
          class="gauge-center"
        />
        
        <!-- Value Text -->
        <text
          :x="center"
          :y="center - 10"
          text-anchor="middle"
          class="gauge-value-text"
          :font-size="valueFontSize"
        >
          {{ displayValue }}
        </text>
        
        <!-- Unit Text -->
        <text
          :x="center"
          :y="center + 15"
          text-anchor="middle"
          class="gauge-unit-text"
          :font-size="unitFontSize"
        >
          {{ config.unit || '' }}
        </text>
        
        <!-- Status Indicator -->
        <circle
          v-if="config.showStatus"
          :cx="center + radius * 0.7"
          :cy="center - radius * 0.7"
          r="8"
          :fill="statusColor"
          class="status-indicator pulse-animation"
        />
      </svg>
      
      <!-- Threshold Markers -->
      <div v-if="config.showThresholds && config.thresholds" class="threshold-markers">
        <div
          v-for="(threshold, index) in config.thresholds"
          :key="index"
          class="threshold-marker"
          :style="getThresholdStyle(threshold)"
        >
          <div class="threshold-line" :style="{ backgroundColor: threshold.color }" />
          <div class="threshold-label">{{ threshold.label }}</div>
        </div>
      </div>
    </div>
    
    <!-- Gauge Info -->
    <div class="gauge-info">
      <div class="gauge-stats">
        <div class="stat-item">
          <span class="stat-label">Current</span>
          <span class="stat-value" :style="{ color: gaugeColor }">
            {{ displayValue }}{{ config.unit }}
          </span>
        </div>
        
        <div v-if="config.showMinMax" class="stat-item">
          <span class="stat-label">Range</span>
          <span class="stat-value">
            {{ config.min || 0 }} - {{ config.max || 100 }}
          </span>
        </div>
        
        <div v-if="data.trend !== undefined" class="stat-item">
          <span class="stat-label">Trend</span>
          <span class="stat-value" :class="trendClass">
            <v-icon :icon="trendIcon" size="16" />
            {{ Math.abs(data.trend).toFixed(1) }}%
          </span>
        </div>
      </div>
      
      <!-- Status Message -->
      <div v-if="statusMessage" class="status-message" :class="statusClass">
        <v-icon :icon="statusIcon" size="16" class="me-1" />
        {{ statusMessage }}
      </div>
      
      <!-- Threshold Legend -->
      <div v-if="config.showThresholds && config.thresholds" class="threshold-legend">
        <div
          v-for="(threshold, index) in config.thresholds"
          :key="index"
          class="legend-item"
        >
          <div class="legend-color" :style="{ backgroundColor: threshold.color }" />
          <span class="legend-text">{{ threshold.label }}</span>
          <span class="legend-value">{{ threshold.value }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch, onMounted } from 'vue'
import type { DashboardWidget } from '~/stores/dashboard'

interface Props {
  widget: DashboardWidget
  data: {
    value: number
    max?: number
    min?: number
    status?: string
    trend?: number
    unit?: string
  }
  config: {
    metric?: string
    unit?: string
    min?: number
    max?: number
    thresholds?: Array<{
      value: number
      color: string
      label: string
    }>
    showThresholds?: boolean
    showStatus?: boolean
    showMinMax?: boolean
    gaugeType?: 'arc' | 'circle' | 'speedometer'
    colorScheme?: 'default' | 'health' | 'performance' | 'custom'
    customColors?: {
      background: string
      progress: string
      text: string
    }
  }
}

const props = defineProps<Props>()

const gaugeContainer = ref<HTMLElement>()

// Computed properties
const size = computed(() => 200)
const center = computed(() => size.value / 2)
const radius = computed(() => (size.value - 40) / 2)
const strokeWidth = computed(() => 12)
const centerRadius = computed(() => radius.value * 0.15)

const minValue = computed(() => props.config.min ?? props.data.min ?? 0)
const maxValue = computed(() => props.config.max ?? props.data.max ?? 100)
const currentValue = computed(() => Math.max(minValue.value, Math.min(maxValue.value, props.data.value || 0)))

const normalizedValue = computed(() => {
  const range = maxValue.value - minValue.value
  return range > 0 ? (currentValue.value - minValue.value) / range : 0
})

const displayValue = computed(() => {
  if (currentValue.value >= 1000) {
    return (currentValue.value / 1000).toFixed(1) + 'K'
  }
  return currentValue.value.toFixed(1)
})

// Arc calculations
const startAngle = computed(() => -Math.PI * 0.75) // -135 degrees
const endAngle = computed(() => Math.PI * 0.75)   // 135 degrees
const angleRange = computed(() => endAngle.value - startAngle.value)

const backgroundArcPath = computed(() => {
  return describeArc(center.value, center.value, radius.value, startAngle.value, endAngle.value)
})

const progressAngle = computed(() => startAngle.value + angleRange.value * normalizedValue.value)
const progressArcPath = computed(() => {
  return describeArc(center.value, center.value, radius.value, startAngle.value, progressAngle.value)
})

const arcLength = computed(() => radius.value * angleRange.value)
const progressDashArray = computed(() => `${arcLength.value} ${arcLength.value}`)
const progressDashOffset = computed(() => arcLength.value * (1 - normalizedValue.value))

// Colors
const gaugeColor = computed(() => {
  if (props.config.customColors?.progress) {
    return props.config.customColors.progress
  }
  
  // Color based on thresholds
  if (props.config.thresholds) {
    const sortedThresholds = [...props.config.thresholds].sort((a, b) => a.value - b.value)
    for (let i = sortedThresholds.length - 1; i >= 0; i--) {
      if (currentValue.value >= sortedThresholds[i].value) {
        return `rgb(var(--v-theme-${sortedThresholds[i].color}))`
      }
    }
  }
  
  // Default color schemes
  switch (props.config.colorScheme) {
    case 'health':
      if (normalizedValue.value < 0.3) return 'rgb(var(--v-theme-success))'
      if (normalizedValue.value < 0.7) return 'rgb(var(--v-theme-warning))'
      return 'rgb(var(--v-theme-error))'
    
    case 'performance':
      if (normalizedValue.value > 0.8) return 'rgb(var(--v-theme-success))'
      if (normalizedValue.value > 0.6) return 'rgb(var(--v-theme-warning))'
      return 'rgb(var(--v-theme-error))'
    
    default:
      return 'rgb(var(--v-theme-primary))'
  }
})

const backgroundColor = computed(() => {
  return props.config.customColors?.background || 'rgba(var(--v-border-color), 0.2)'
})

const gradientStart = computed(() => gaugeColor.value)
const gradientEnd = computed(() => {
  // Slightly lighter version of the gauge color
  return gaugeColor.value.replace('rgb(', 'rgba(').replace(')', ', 0.7)')
})

const centerFill = computed(() => {
  return 'rgba(var(--v-theme-surface), 0.9)'
})

const valueFontSize = computed(() => {
  const baseSize = size.value * 0.12
  return Math.max(16, Math.min(24, baseSize))
})

const unitFontSize = computed(() => {
  return valueFontSize.value * 0.6
})

// Status
const currentStatus = computed(() => {
  if (props.data.status) return props.data.status
  
  // Determine status from thresholds
  if (props.config.thresholds) {
    const criticalThreshold = props.config.thresholds.find(t => t.color === 'error' || t.color === 'critical')
    const warningThreshold = props.config.thresholds.find(t => t.color === 'warning')
    
    if (criticalThreshold && currentValue.value >= criticalThreshold.value) return 'critical'
    if (warningThreshold && currentValue.value >= warningThreshold.value) return 'warning'
    return 'normal'
  }
  
  return 'normal'
})

const statusColor = computed(() => {
  switch (currentStatus.value) {
    case 'critical': return 'rgb(var(--v-theme-error))'
    case 'warning': return 'rgb(var(--v-theme-warning))'
    case 'normal': return 'rgb(var(--v-theme-success))'
    default: return 'rgb(var(--v-theme-info))'
  }
})

const statusMessage = computed(() => {
  if (props.config.thresholds) {
    const threshold = props.config.thresholds.find(t => currentValue.value >= t.value)
    return threshold?.label || 'Normal'
  }
  return currentStatus.value.charAt(0).toUpperCase() + currentStatus.value.slice(1)
})

const statusClass = computed(() => {
  return `status-${currentStatus.value}`
})

const statusIcon = computed(() => {
  switch (currentStatus.value) {
    case 'critical': return 'mdi-alert-circle'
    case 'warning': return 'mdi-alert'
    case 'normal': return 'mdi-check-circle'
    default: return 'mdi-information'
  }
})

// Trend
const trendClass = computed(() => {
  if (props.data.trend === undefined) return ''
  return props.data.trend > 0 ? 'trend-up' : props.data.trend < 0 ? 'trend-down' : 'trend-stable'
})

const trendIcon = computed(() => {
  if (props.data.trend === undefined) return 'mdi-minus'
  return props.data.trend > 0 ? 'mdi-trending-up' : props.data.trend < 0 ? 'mdi-trending-down' : 'mdi-minus'
})

// Methods
function describeArc(x: number, y: number, radius: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(x, y, radius, endAngle)
  const end = polarToCartesian(x, y, radius, startAngle)
  const largeArcFlag = endAngle - startAngle <= Math.PI ? "0" : "1"
  
  return [
    "M", start.x, start.y, 
    "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y
  ].join(" ")
}

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInRadians: number) {
  return {
    x: centerX + (radius * Math.cos(angleInRadians)),
    y: centerY + (radius * Math.sin(angleInRadians))
  }
}

function getThresholdStyle(threshold: any) {
  const angle = startAngle.value + angleRange.value * (threshold.value / maxValue.value)
  const position = polarToCartesian(center.value, center.value, radius.value + 20, angle)
  
  return {
    position: 'absolute',
    left: `${position.x}px`,
    top: `${position.y}px`,
    transform: 'translate(-50%, -50%)'
  }
}
</script>

<style scoped>
.gauge-widget {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  padding: 16px;
}

.gauge-container {
  position: relative;
  margin-bottom: 16px;
}

.gauge-svg {
  transform: rotate(-90deg);
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.1));
}

.gauge-background {
  opacity: 0.3;
}

.gauge-progress {
  transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  stroke-linecap: round;
}

.gauge-center {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
}

.gauge-value-text {
  font-family: 'Inter', monospace;
  font-weight: 600;
  fill: rgba(var(--v-theme-on-surface), 0.87);
  transform: rotate(90deg);
  transform-origin: center;
}

.gauge-unit-text {
  font-family: 'Inter', sans-serif;
  font-weight: 400;
  fill: rgba(var(--v-theme-on-surface), 0.6);
  transform: rotate(90deg);
  transform-origin: center;
}

.status-indicator {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.pulse-animation {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.1);
  }
}

.threshold-markers {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.threshold-marker {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.threshold-line {
  width: 2px;
  height: 12px;
  border-radius: 1px;
}

.threshold-label {
  font-size: 10px;
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), 0.7);
  margin-top: 4px;
  white-space: nowrap;
  background: rgba(var(--v-theme-surface), 0.9);
  padding: 2px 4px;
  border-radius: 4px;
  backdrop-filter: blur(4px);
}

.gauge-info {
  flex: 1;
  width: 100%;
  max-width: 280px;
}

.gauge-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.stat-item {
  text-align: center;
  padding: 8px;
  background: rgba(var(--v-theme-surface-variant), 0.3);
  border-radius: 8px;
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

.stat-label {
  display: block;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-weight: 500;
  margin-bottom: 4px;
}

.stat-value {
  display: block;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), 0.87);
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

.status-message {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 12px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 500;
  margin-bottom: 12px;
}

.status-normal {
  background: rgba(var(--v-theme-success), 0.1);
  color: rgb(var(--v-theme-success));
  border: 1px solid rgba(var(--v-theme-success), 0.3);
}

.status-warning {
  background: rgba(var(--v-theme-warning), 0.1);
  color: rgb(var(--v-theme-warning));
  border: 1px solid rgba(var(--v-theme-warning), 0.3);
}

.status-critical {
  background: rgba(var(--v-theme-error), 0.1);
  color: rgb(var(--v-theme-error));
  border: 1px solid rgba(var(--v-theme-error), 0.3);
}

.threshold-legend {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-text {
  flex: 1;
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.legend-value {
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), 0.87);
}

/* Responsive adjustments */
@media (max-width: 480px) {
  .gauge-widget {
    padding: 12px;
  }
  
  .gauge-stats {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  
  .stat-item {
    padding: 6px;
  }
  
  .stat-label {
    font-size: 0.7rem;
  }
  
  .stat-value {
    font-size: 0.8rem;
  }
}
</style>
