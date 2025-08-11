<template>
	<div class="notification-item" :class="{
		'notification-item--unread': !notification.read,
		'notification-item--clickable': clickable
	}" @click="handleClick">
		<div class="notification-content pa-3">
			<div class="d-flex align-start">
				<!-- Type Icon -->
				<v-avatar :color="typeColor" size="32" class="me-3 notification-icon">
					<v-icon :icon="typeIcon" size="18" color="white" />
				</v-avatar>

				<!-- Content -->
				<div class="flex-grow-1">
					<div class="d-flex align-center justify-space-between mb-1">
						<h4 class="text-subtitle-2 font-weight-bold notification-title">
							{{ notification.title }}
						</h4>

						<div class="d-flex align-center">
							<!-- Unread indicator -->
							<v-chip v-if="!notification.read" color="primary" size="x-small" variant="flat" class="me-2">
								New
							</v-chip>

							<!-- Timestamp -->
							<span class="text-caption text-medium-emphasis">
								{{ formatTime(notification.timestamp) }}
							</span>
						</div>
					</div>

					<p class="text-body-2 notification-message mb-2">
						{{ notification.message }}
					</p>

					<!-- Action Button -->
					<div v-if="notification.action" class="notification-actions">
						<v-btn :color="typeColor" variant="outlined" size="small" @click.stop="handleAction">
							{{ notification.action.label }}
						</v-btn>
					</div>
				</div>

				<!-- Actions Menu -->
				<v-menu location="bottom end">
					<template #activator="{ props }">
						<v-btn icon variant="text" size="small" v-bind="props" @click.stop>
							<v-icon>mdi-dots-vertical</v-icon>
						</v-btn>
					</template>

					<v-list density="compact">
						<v-list-item v-if="!notification.read" prepend-icon="mdi-check" title="Mark as read" @click="markAsRead" />

						<v-list-item prepend-icon="mdi-delete" title="Remove" @click="remove" />

						<v-list-item v-if="notification.persistent" prepend-icon="mdi-pin-off" title="Dismiss" @click="remove" />
					</v-list>
				</v-menu>
			</div>
		</div>

		<!-- Progress bar for persistent notifications -->
		<v-progress-linear v-if="notification.persistent && showProgress" :model-value="progressValue" :color="typeColor"
			height="2" class="notification-progress" />
	</div>
</template>

<script lang="ts" setup>
	import { computed, ref, onMounted, onUnmounted } from 'vue'
	import { formatDistanceToNow } from 'date-fns'

	interface Notification {
		id: string
		title: string
		message: string
		type: 'success' | 'error' | 'warning' | 'info'
		timestamp: Date
		read: boolean
		persistent?: boolean
		action?: {
			label: string
			handler: () => void
		}
		duration?: number
	}

	interface Props {
		notification: Notification
		clickable?: boolean
	}

	const props = withDefaults(defineProps<Props>(), {
		clickable: true
	})

	const emit = defineEmits<{
		click: [notification: Notification]
		'mark-read': [id: string]
		remove: [id: string]
		action: [notification: Notification]
	}>()

	// Local state
	const progressValue = ref(0)
	const showProgress = ref(false)

	// Computed properties
	const typeColor = computed(() => {
		const colorMap = {
			success: 'success',
			error: 'error',
			warning: 'warning',
			info: 'info'
		}
		return colorMap[props.notification.type] || 'info'
	})

	const typeIcon = computed(() => {
		const iconMap = {
			success: 'mdi-check-circle',
			error: 'mdi-alert-circle',
			warning: 'mdi-alert',
			info: 'mdi-information'
		}
		return iconMap[props.notification.type] || 'mdi-information'
	})

	const formatTime = (timestamp: Date) => {
		try {
			return formatDistanceToNow(timestamp, { addSuffix: true })
		} catch (error) {
			return 'Unknown time'
		}
	}

	// Methods
	const handleClick = () => {
		if (props.clickable) {
			emit('click', props.notification)
		}
	}

	const markAsRead = () => {
		emit('mark-read', props.notification.id)
	}

	const remove = () => {
		emit('remove', props.notification.id)
	}

	const handleAction = () => {
		emit('action', props.notification)
	}

	// Auto-dismiss timer for non-persistent notifications
	let dismissTimer: NodeJS.Timeout | null = null

	const startDismissTimer = () => {
		if (props.notification.persistent || !props.notification.duration) return

		const duration = props.notification.duration
		showProgress.value = true
		progressValue.value = 100

		// Animate progress bar
		const interval = 50 // Update every 50ms
		const steps = duration / interval
		const decrement = 100 / steps

		const progressInterval = setInterval(() => {
			progressValue.value -= decrement
			if (progressValue.value <= 0) {
				clearInterval(progressInterval)
				showProgress.value = false
				remove()
			}
		}, interval)

		dismissTimer = setTimeout(() => {
			clearInterval(progressInterval)
			remove()
		}, duration)
	}

	const stopDismissTimer = () => {
		if (dismissTimer) {
			clearTimeout(dismissTimer)
			dismissTimer = null
			showProgress.value = false
		}
	}

	// Lifecycle
	onMounted(() => {
		// Start auto-dismiss timer if needed
		if (!props.notification.read && !props.notification.persistent) {
			startDismissTimer()
		}
	})

	onUnmounted(() => {
		stopDismissTimer()
	})
</script>

<style scoped>
	.notification-item {
		border-bottom: 1px solid rgba(var(--v-border-color), 0.08);
		transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		position: relative;
		background: rgb(var(--v-theme-surface));
	}

	.notification-item--clickable {
		cursor: pointer;
	}

	.notification-item--clickable:hover {
		background: rgba(var(--v-theme-surface-variant), 0.5);
	}

	.notification-item--unread {
		background: rgba(var(--v-theme-primary), 0.02);
		border-left: 3px solid rgb(var(--v-theme-primary));
	}

	.notification-content {
		position: relative;
	}

	.notification-icon {
		flex-shrink: 0;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	.notification-title {
		line-height: 1.3;
		max-width: 200px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.notification-message {
		line-height: 1.4;
		max-height: 3.6em;
		/* Approximately 2-3 lines */
		overflow: hidden;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
	}

	.notification-actions {
		margin-top: 8px;
	}

	.notification-progress {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		border-radius: 0;
	}

	/* Animation for new notifications */
	.notification-item {
		animation: slideInRight 0.4s cubic-bezier(0.4, 0, 0.2, 1);
	}

	@keyframes slideInRight {
		from {
			opacity: 0;
			transform: translateX(100px);
		}

		to {
			opacity: 1;
			transform: translateX(0);
		}
	}

	/* Responsive adjustments */
	@media (max-width: 480px) {
		.notification-title {
			max-width: 150px;
		}

		.notification-content {
			padding: 12px !important;
		}

		.notification-icon {
			margin-right: 12px !important;
		}
	}

	/* Dark theme adjustments */
	.v-theme--dark .notification-item {
		border-bottom-color: rgba(var(--v-border-color), 0.12);
	}

	.v-theme--dark .notification-item--unread {
		background: rgba(var(--v-theme-primary), 0.05);
	}

	/* High contrast mode */
	@media (prefers-contrast: high) {
		.notification-item {
			border-bottom-width: 2px;
		}

		.notification-item--unread {
			border-left-width: 4px;
		}
	}

	/* Reduced motion */
	@media (prefers-reduced-motion: reduce) {
		.notification-item {
			animation: none;
			transition: none;
		}
	}
</style>
