<template>
	<v-card class="stats-card h-100" :class="{ 'stats-card--animated': animated }" variant="flat" @click="handleCardClick"
		:style="cardStyle">
		<v-card-text class="pa-4">
			<div class="d-flex align-center justify-space-between mb-3">
				<div class="stats-icon-container">
					<v-avatar :size="48" :color="color" variant="tonal">
						<v-icon :icon="icon" size="24" />
					</v-avatar>
				</div>

				<div v-if="trend" class="trend-indicator">
					<v-chip :color="trendColor" size="small" variant="flat" class="trend-chip">
						<v-icon :icon="trendIcon" size="14" start class="trend-icon" />
						{{ Math.abs(trend.value) }}{{ trend.unit || '' }}
					</v-chip>
				</div>
			</div>

			<div class="stats-content">
				<div class="stats-value mb-1">
					<span class="text-h4 font-weight-bold">{{ displayValue }}</span>
					<span v-if="valueUnit" class="text-subtitle-1 text-medium-emphasis ml-1">
						{{ valueUnit }}
					</span>
				</div>

				<div class="stats-title text-subtitle-1 font-weight-medium mb-1">
					{{ title }}
				</div>

				<div class="stats-subtitle text-caption text-medium-emphasis">
					{{ subtitle }}
				</div>
			</div>

			<!-- Progress indicator for percentage values -->
			<div v-if="showProgress" class="mt-3">
				<v-progress-linear :model-value="progressValue" :color="color" height="4" rounded class="progress-bar" />
				<div class="text-caption text-medium-emphasis mt-1">
					{{ progressLabel }}
				</div>
			</div>

			<!-- Additional metrics -->
			<div v-if="additionalMetrics?.length" class="additional-metrics mt-3 pt-3">
				<v-divider class="mb-3" />
				<div class="d-flex justify-space-between">
					<div v-for="metric in additionalMetrics" :key="metric.label" class="additional-metric text-center">
						<div class="text-subtitle-2 font-weight-bold">
							{{ metric.value }}
						</div>
						<div class="text-caption text-medium-emphasis">
							{{ metric.label }}
						</div>
					</div>
				</div>
			</div>
		</v-card-text>

		<!-- Loading overlay -->
		<v-overlay :model-value="loading" contained class="align-center justify-center">
			<v-progress-circular indeterminate :color="color" size="32" />
		</v-overlay>
	</v-card>
</template>

<script lang="ts" setup>
	import { computed, ref, onMounted } from 'vue'

	interface Trend {
		value: number
		direction: 'up' | 'down' | 'stable'
		unit?: string
	}

	interface AdditionalMetric {
		label: string
		value: string | number
	}

	interface Props {
		title: string
		value: string | number
		valueUnit?: string
		icon: string
		color?: string
		subtitle?: string
		trend?: Trend
		loading?: boolean
		clickable?: boolean
		animated?: boolean
		showProgress?: boolean
		progressValue?: number
		progressLabel?: string
		additionalMetrics?: AdditionalMetric[]
	}

	const props = withDefaults(defineProps<Props>(), {
		color: 'primary',
		loading: false,
		clickable: false,
		animated: true,
		showProgress: false,
		progressValue: 0
	})

	const emit = defineEmits<{
		click: []
	}>()

	// Local state
	const cardHovered = ref(false)

	// Computed properties
	const displayValue = computed(() => {
		if (typeof props.value === 'number') {
			// Format large numbers with appropriate suffixes
			if (props.value >= 1000000) {
				return (props.value / 1000000).toFixed(1) + 'M'
			} else if (props.value >= 1000) {
				return (props.value / 1000).toFixed(1) + 'K'
			}
			return props.value.toString()
		}
		return props.value
	})

	const trendColor = computed(() => {
		if (!props.trend) return 'primary'

		switch (props.trend.direction) {
			case 'up':
				return 'success'
			case 'down':
				return 'error'
			default:
				return 'warning'
		}
	})

	const trendIcon = computed(() => {
		if (!props.trend) return 'mdi-minus'

		switch (props.trend.direction) {
			case 'up':
				return 'mdi-trending-up'
			case 'down':
				return 'mdi-trending-down'
			default:
				return 'mdi-minus'
		}
	})

	const cardStyle = computed(() => {
		const baseStyle = {
			cursor: props.clickable ? 'pointer' : 'default',
			transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
			border: `1px solid rgba(var(--v-theme-${props.color}), 0.12)`,
			background: `linear-gradient(135deg, rgba(var(--v-theme-${props.color}), 0.02) 0%, rgba(var(--v-theme-surface), 1) 100%)`
		}

		if (cardHovered.value && props.clickable) {
			return {
				...baseStyle,
				transform: 'translateY(-4px)',
				boxShadow: `0 8px 30px rgba(var(--v-theme-${props.color}), 0.15)`
			}
		}

		return baseStyle
	})

	// Methods
	const handleCardClick = () => {
		if (props.clickable) {
			emit('click')
		}
	}

	const handleMouseEnter = () => {
		cardHovered.value = true
	}

	const handleMouseLeave = () => {
		cardHovered.value = false
	}

	// Lifecycle
	onMounted(() => {
		if (props.clickable) {
			// Add mouse event listeners for hover effects
			const card = document.querySelector('.stats-card')
			if (card) {
				card.addEventListener('mouseenter', handleMouseEnter)
				card.addEventListener('mouseleave', handleMouseLeave)
			}
		}
	})
</script>

<style scoped>
	.stats-card {
		position: relative;
		overflow: hidden;
	}

	.stats-card--animated {
		animation: slideInUp 0.6s ease-out;
	}

	.stats-icon-container {
		position: relative;
	}

	.stats-icon-container::before {
		content: '';
		position: absolute;
		top: -8px;
		left: -8px;
		right: -8px;
		bottom: -8px;
		background: radial-gradient(circle, rgba(var(--v-theme-primary), 0.1) 0%, transparent 70%);
		border-radius: 50%;
		z-index: 0;
	}

	.stats-content {
		position: relative;
		z-index: 1;
	}

	.stats-value {
		line-height: 1.2;
	}

	.trend-indicator {
		animation: fadeIn 0.8s ease-out 0.3s both;
	}

	.trend-chip {
		font-weight: 600;
		letter-spacing: 0.5px;
	}

	.trend-icon {
		animation: bounce 2s infinite;
	}

	.progress-bar {
		border-radius: 2px;
		overflow: hidden;
	}

	.additional-metrics {
		border-top: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.additional-metric {
		flex: 1;
		padding: 0 4px;
	}

	.additional-metric:not(:last-child) {
		border-right: 1px solid rgba(var(--v-border-color), 0.12);
	}

	@keyframes slideInUp {
		from {
			opacity: 0;
			transform: translateY(20px);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}

		to {
			opacity: 1;
		}
	}

	@keyframes bounce {

		0%,
		20%,
		50%,
		80%,
		100% {
			transform: translateY(0);
		}

		40% {
			transform: translateY(-3px);
		}

		60% {
			transform: translateY(-1px);
		}
	}

	/* Responsive design */
	@media (max-width: 768px) {
		.stats-card {
			margin-bottom: 16px;
		}

		.additional-metric {
			font-size: 0.875rem;
		}
	}

	/* Dark theme adjustments */
	.v-theme--dark .stats-card {
		backdrop-filter: blur(10px);
	}

	/* High contrast mode */
	@media (prefers-contrast: high) {
		.stats-card {
			border: 2px solid rgba(var(--v-border-color), 0.6);
		}
	}

	/* Reduced motion */
	@media (prefers-reduced-motion: reduce) {

		.stats-card--animated,
		.trend-icon {
			animation: none;
		}

		.stats-card {
			transition: none;
		}
	}
</style>
