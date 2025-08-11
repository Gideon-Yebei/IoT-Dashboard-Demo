<template>
	<div class="notification-panel h-100">
		<!-- Header -->
		<div class="panel-header pa-4 border-b">
			<div class="d-flex align-center justify-space-between">
				<div>
					<h3 class="text-h6 font-weight-bold mb-1">Notifications</h3>
					<p class="text-caption text-medium-emphasis mb-0">
						{{ unreadCount }} unread • {{ totalCount }} total
					</p>
				</div>

				<div class="d-flex align-center">
					<v-btn icon variant="text" size="small" @click="markAllAsRead" :disabled="unreadCount === 0">
						<v-icon>mdi-check-all</v-icon>
						<v-tooltip activator="parent">Mark all as read</v-tooltip>
					</v-btn>

					<v-btn icon variant="text" size="small" @click="clearAll" :disabled="totalCount === 0">
						<v-icon>mdi-delete-sweep</v-icon>
						<v-tooltip activator="parent">Clear all</v-tooltip>
					</v-btn>

					<v-btn icon variant="text" size="small" @click="closePanel">
						<v-icon>mdi-close</v-icon>
					</v-btn>
				</div>
			</div>
		</div>

		<!-- Filter Tabs -->
		<v-tabs v-model="activeTab" bg-color="transparent" color="primary" grow class="filter-tabs">
			<v-tab value="all">All</v-tab>
			<v-tab value="unread">Unread</v-tab>
			<v-tab value="alerts">Alerts</v-tab>
			<v-tab value="system">System</v-tab>
		</v-tabs>

		<!-- Notifications List -->
		<div class="notifications-list flex-grow-1">
			<v-virtual-scroll :items="filteredNotifications" height="100%" item-height="80">
				<template #default="{ item }">
					<NotificationItem :notification="item" @click="handleNotificationClick(item)" @mark-read="markAsRead(item.id)"
						@remove="removeNotification(item.id)" @action="handleNotificationAction(item)" />
				</template>
			</v-virtual-scroll>

			<!-- Empty State -->
			<div v-if="filteredNotifications.length === 0" class="empty-state pa-6 text-center">
				<v-icon size="64" color="grey-lighten-1" class="mb-4">
					{{ emptyStateIcon }}
				</v-icon>
				<h4 class="text-h6 mb-2">{{ emptyStateTitle }}</h4>
				<p class="text-body-2 text-medium-emphasis">
					{{ emptyStateMessage }}
				</p>
			</div>
		</div>

		<!-- Quick Actions Footer -->
		<div class="panel-footer pa-3 border-t">
			<v-row dense>
				<v-col cols="6">
					<v-btn variant="outlined" size="small" block @click="refreshNotifications" :loading="loading">
						<v-icon start>mdi-refresh</v-icon>
						Refresh
					</v-btn>
				</v-col>
				<v-col cols="6">
					<v-btn variant="outlined" size="small" block to="/notifications" @click="closePanel">
						<v-icon start>mdi-view-list</v-icon>
						View All
					</v-btn>
				</v-col>
			</v-row>
		</div>
	</div>
</template>

<script lang="ts" setup>
	import { computed, ref } from 'vue'
	import { useNotificationStore } from '@/stores/notifications'
	import NotificationItem from './NotificationItem.vue'

	// Store
	const notificationStore = useNotificationStore()

	// Local state
	const activeTab = ref('all')
	const loading = ref(false)

	// Computed properties
	const unreadCount = computed(() => notificationStore.unreadCount)
	const totalCount = computed(() => notificationStore.notifications.length)

	const filteredNotifications = computed(() => {
		let notifications = notificationStore.recentNotifications

		switch (activeTab.value) {
			case 'unread':
				notifications = notifications.filter(n => !n.read)
				break
			case 'alerts':
				notifications = notifications.filter(n =>
					n.type === 'error' || n.type === 'warning'
				)
				break
			case 'system':
				notifications = notifications.filter(n =>
					n.title.toLowerCase().includes('system') ||
					n.title.toLowerCase().includes('device') ||
					n.title.toLowerCase().includes('connection')
				)
				break
			default:
				// 'all' - no filtering
				break
		}

		return notifications
	})

	const emptyStateIcon = computed(() => {
		switch (activeTab.value) {
			case 'unread': return 'mdi-check-all'
			case 'alerts': return 'mdi-shield-check'
			case 'system': return 'mdi-server-network'
			default: return 'mdi-bell-off'
		}
	})

	const emptyStateTitle = computed(() => {
		switch (activeTab.value) {
			case 'unread': return 'All caught up!'
			case 'alerts': return 'No alerts'
			case 'system': return 'No system notifications'
			default: return 'No notifications'
		}
	})

	const emptyStateMessage = computed(() => {
		switch (activeTab.value) {
			case 'unread': return 'You have no unread notifications.'
			case 'alerts': return 'No alert notifications at this time.'
			case 'system': return 'No system notifications to display.'
			default: return 'You have no notifications at this time.'
		}
	})

	// Methods
	const markAllAsRead = () => {
		notificationStore.markAllAsRead()
	}

	const clearAll = () => {
		notificationStore.clearAll()
	}

	const closePanel = () => {
		notificationStore.closePanel()
	}

	const markAsRead = (id: string) => {
		notificationStore.markAsRead(id)
	}

	const removeNotification = (id: string) => {
		notificationStore.removeNotification(id)
	}

	const handleNotificationClick = (notification: any) => {
		// Mark as read when clicked
		if (!notification.read) {
			markAsRead(notification.id)
		}

		// Handle navigation or other click actions
		console.log('Notification clicked:', notification)
	}

	const handleNotificationAction = (notification: any) => {
		if (notification.action) {
			notification.action.handler()
			markAsRead(notification.id)
		}
	}

	const refreshNotifications = async () => {
		loading.value = true

		try {
			// Simulate refresh - in real app, this might refresh from server
			await new Promise(resolve => setTimeout(resolve, 1000))

			notificationStore.showInfo(
				'Notifications Refreshed',
				'All notifications have been refreshed successfully.'
			)
		} catch (error) {
			notificationStore.showError(
				'Refresh Failed',
				'Failed to refresh notifications. Please try again.'
			)
		} finally {
			loading.value = false
		}
	}
</script>

<style scoped>
	.notification-panel {
		display: flex;
		flex-direction: column;
		background: rgb(var(--v-theme-surface));
	}

	.panel-header {
		background: rgba(var(--v-theme-surface-variant), 0.3);
		backdrop-filter: blur(8px);
	}

	.border-b {
		border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.border-t {
		border-top: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.filter-tabs {
		border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.notifications-list {
		position: relative;
		overflow: hidden;
	}

	.empty-state {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 100%;
	}

	.panel-footer {
		background: rgba(var(--v-theme-surface-variant), 0.3);
	}

	/* Scrollbar styling */
	.notifications-list :deep(.v-virtual-scroll__container) {
		scrollbar-width: thin;
		scrollbar-color: rgba(var(--v-theme-on-surface), 0.2) transparent;
	}

	.notifications-list :deep(.v-virtual-scroll__container)::-webkit-scrollbar {
		width: 6px;
	}

	.notifications-list :deep(.v-virtual-scroll__container)::-webkit-scrollbar-track {
		background: transparent;
	}

	.notifications-list :deep(.v-virtual-scroll__container)::-webkit-scrollbar-thumb {
		background-color: rgba(var(--v-theme-on-surface), 0.2);
		border-radius: 3px;
	}

	.notifications-list :deep(.v-virtual-scroll__container)::-webkit-scrollbar-thumb:hover {
		background-color: rgba(var(--v-theme-on-surface), 0.3);
	}

	/* Dark theme adjustments */
	.v-theme--dark .panel-header,
	.v-theme--dark .panel-footer {
		background: rgba(var(--v-theme-surface-bright), 0.05);
	}

	/* Animation for tab transitions */
	.filter-tabs :deep(.v-tab) {
		transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}

	.filter-tabs :deep(.v-tab--selected) {
		background: rgba(var(--v-theme-primary), 0.1);
	}
</style>
