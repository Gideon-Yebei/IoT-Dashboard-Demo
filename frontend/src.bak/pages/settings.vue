<template>
	<div class="settings-page">
		<!-- Page Header -->
		<v-row class="align-center mb-6">
			<v-col>
				<h2 class="text-h4 font-weight-bold">Settings</h2>
				<p class="text-subtitle-1 text-medium-emphasis mt-1">
					Configure your dashboard preferences and system settings
				</p>
			</v-col>

			<v-col cols="auto">
				<div class="d-flex ga-2">
					<v-btn variant="outlined" @click="resetSettings" :loading="resetLoading">
						<v-icon start>mdi-restore</v-icon>
						Reset to Defaults
					</v-btn>

					<v-btn color="primary" @click="saveSettings" :loading="saveLoading">
						<v-icon start>mdi-content-save</v-icon>
						Save Changes
					</v-btn>
				</div>
			</v-col>
		</v-row>

		<!-- Settings Tabs -->
		<v-tabs v-model="activeTab" color="primary" class="mb-6">
			<v-tab value="general">
				<v-icon start>mdi-cog</v-icon>
				General
			</v-tab>

			<v-tab value="appearance">
				<v-icon start>mdi-palette</v-icon>
				Appearance
			</v-tab>

			<v-tab value="notifications">
				<v-icon start>mdi-bell</v-icon>
				Notifications
			</v-tab>

			<v-tab value="devices">
				<v-icon start>mdi-devices</v-icon>
				Devices
			</v-tab>

			<v-tab value="alerts">
				<v-icon start>mdi-alert</v-icon>
				Alerts
			</v-tab>

			<v-tab value="data">
				<v-icon start>mdi-database</v-icon>
				Data & Privacy
			</v-tab>
		</v-tabs>

		<v-window v-model="activeTab">
			<!-- General Settings -->
			<v-window-item value="general">
				<v-card>
					<v-card-title>General Settings</v-card-title>

					<v-card-text>
						<v-row>
							<v-col cols="12" md="6">
								<v-text-field v-model="settings.general.dashboardTitle" label="Dashboard Title" variant="outlined"
									hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<v-select v-model="settings.general.defaultPage" :items="pageOptions" label="Default Page"
									variant="outlined" hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<v-select v-model="settings.general.timeZone" :items="timeZoneOptions" label="Time Zone"
									variant="outlined" hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<v-select v-model="settings.general.language" :items="languageOptions" label="Language"
									variant="outlined" hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<v-select v-model="settings.general.dateFormat" :items="dateFormatOptions" label="Date Format"
									variant="outlined" hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<v-select v-model="settings.general.refreshInterval" :items="refreshIntervalOptions"
									label="Auto Refresh Interval" variant="outlined" hide-details />
							</v-col>
						</v-row>

						<v-divider class="my-6" />

						<h4 class="text-subtitle-1 mb-4">Dashboard Features</h4>

						<v-row>
							<v-col cols="12" md="6">
								<v-switch v-model="settings.general.enableAutoRefresh" label="Enable Auto Refresh" color="primary"
									hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<v-switch v-model="settings.general.enableSounds" label="Enable Alert Sounds" color="primary"
									hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<v-switch v-model="settings.general.enableAnimations" label="Enable Animations" color="primary"
									hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<v-switch v-model="settings.general.enableTooltips" label="Show Tooltips" color="primary"
									hide-details />
							</v-col>
						</v-row>
					</v-card-text>
				</v-card>
			</v-window-item>

			<!-- Appearance Settings -->
			<v-window-item value="appearance">
				<v-card>
					<v-card-title>Appearance Settings</v-card-title>

					<v-card-text>
						<v-row>
							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Theme</h4>

								<v-radio-group v-model="settings.appearance.theme" inline>
									<v-radio label="Light" value="light" color="primary" />
									<v-radio label="Dark" value="dark" color="primary" />
									<v-radio label="Auto" value="auto" color="primary" />
								</v-radio-group>

								<v-divider class="my-4" />

								<h4 class="text-subtitle-1 mb-4">Primary Color</h4>

								<div class="color-picker">
									<v-row>
										<v-col v-for="color in colorOptions" :key="color.value" cols="3" class="text-center">
											<v-btn :color="color.value" size="large" variant="elevated" class="color-option"
												:class="{ 'color-selected': settings.appearance.primaryColor === color.value }"
												@click="settings.appearance.primaryColor = color.value">
												<v-icon v-if="settings.appearance.primaryColor === color.value">
													mdi-check
												</v-icon>
											</v-btn>
											<div class="text-caption mt-1">{{ color.name }}</div>
										</v-col>
									</v-row>
								</div>
							</v-col>

							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Layout Options</h4>

								<v-switch v-model="settings.appearance.compactMode" label="Compact Mode" color="primary" hide-details
									class="mb-3" />

								<v-switch v-model="settings.appearance.showSidebar" label="Show Sidebar by Default" color="primary"
									hide-details class="mb-3" />

								<v-switch v-model="settings.appearance.enableGlassEffect" label="Glass Effect" color="primary"
									hide-details class="mb-3" />

								<v-switch v-model="settings.appearance.enableRoundedCorners" label="Rounded Corners" color="primary"
									hide-details class="mb-3" />

								<v-divider class="my-4" />

								<h4 class="text-subtitle-1 mb-4">Chart Settings</h4>

								<v-select v-model="settings.appearance.chartTheme" :items="chartThemeOptions" label="Chart Theme"
									variant="outlined" hide-details class="mb-3" />

								<v-switch v-model="settings.appearance.enableChartAnimations" label="Chart Animations" color="primary"
									hide-details />
							</v-col>
						</v-row>
					</v-card-text>
				</v-card>
			</v-window-item>

			<!-- Notification Settings -->
			<v-window-item value="notifications">
				<v-card>
					<v-card-title>Notification Settings</v-card-title>

					<v-card-text>
						<v-row>
							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Push Notifications</h4>

								<v-switch v-model="settings.notifications.enablePush" label="Enable Push Notifications" color="primary"
									hide-details class="mb-3" />

								<v-switch v-model="settings.notifications.enableDesktop" label="Desktop Notifications" color="primary"
									hide-details class="mb-3" />

								<v-switch v-model="settings.notifications.enableEmail" label="Email Notifications" color="primary"
									hide-details class="mb-3" />

								<v-divider class="my-4" />

								<h4 class="text-subtitle-1 mb-4">Sound Settings</h4>

								<v-switch v-model="settings.notifications.enableSounds" label="Notification Sounds" color="primary"
									hide-details class="mb-3" />

								<v-select v-model="settings.notifications.soundTheme" :items="soundThemeOptions" label="Sound Theme"
									variant="outlined" hide-details :disabled="!settings.notifications.enableSounds" />
							</v-col>

							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Alert Severity</h4>

								<div v-for="severity in severityOptions" :key="severity.value" class="severity-setting mb-4">
									<div class="d-flex align-center justify-space-between mb-2">
										<div class="d-flex align-center">
											<v-icon :color="severity.color" class="me-2">
												{{ severity.icon }}
											</v-icon>
											<span class="text-body-1 font-weight-bold">{{ severity.label }}</span>
										</div>

										<v-switch v-model="settings.notifications.severitySettings[severity.value].enabled" color="primary"
											density="compact" hide-details />
									</div>

									<v-row v-if="settings.notifications.severitySettings[severity.value].enabled">
										<v-col cols="6">
											<v-switch v-model="settings.notifications.severitySettings[severity.value].push" label="Push"
												color="primary" density="compact" hide-details />
										</v-col>

										<v-col cols="6">
											<v-switch v-model="settings.notifications.severitySettings[severity.value].email" label="Email"
												color="primary" density="compact" hide-details />
										</v-col>
									</v-row>
								</div>
							</v-col>
						</v-row>
					</v-card-text>
				</v-card>
			</v-window-item>

			<!-- Device Settings -->
			<v-window-item value="devices">
				<v-card>
					<v-card-title>Device Settings</v-card-title>

					<v-card-text>
						<v-row>
							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Data Collection</h4>

								<v-select v-model="settings.devices.dataInterval" :items="dataIntervalOptions"
									label="Data Collection Interval" variant="outlined" hide-details class="mb-3" />

								<v-select v-model="settings.devices.retentionPeriod" :items="retentionOptions"
									label="Data Retention Period" variant="outlined" hide-details class="mb-3" />

								<v-switch v-model="settings.devices.enableAutoDiscovery" label="Auto Device Discovery" color="primary"
									hide-details class="mb-3" />

								<v-switch v-model="settings.devices.enableHealthCheck" label="Automatic Health Checks" color="primary"
									hide-details />
							</v-col>

							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Connection Settings</h4>

								<v-text-field v-model="settings.devices.connectionTimeout" label="Connection Timeout (seconds)"
									type="number" variant="outlined" hide-details class="mb-3" />

								<v-text-field v-model="settings.devices.retryAttempts" label="Retry Attempts" type="number"
									variant="outlined" hide-details class="mb-3" />

								<v-switch v-model="settings.devices.enableFailover" label="Enable Failover" color="primary" hide-details
									class="mb-3" />

								<v-switch v-model="settings.devices.enableEncryption" label="Data Encryption" color="primary"
									hide-details />
							</v-col>
						</v-row>
					</v-card-text>
				</v-card>
			</v-window-item>

			<!-- Alert Settings -->
			<v-window-item value="alerts">
				<v-card>
					<v-card-title>Alert Settings</v-card-title>

					<v-card-text>
						<v-row>
							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Alert Rules</h4>

								<div v-for="rule in alertRules" :key="rule.id" class="alert-rule mb-4 pa-3"
									style="border: 1px solid rgba(var(--v-border-color), 0.12); border-radius: 8px;">
									<div class="d-flex align-center justify-space-between mb-2">
										<h5 class="text-subtitle-2">{{ rule.name }}</h5>

										<v-switch v-model="rule.enabled" color="primary" density="compact" hide-details />
									</div>

									<p class="text-body-2 text-medium-emphasis mb-2">{{ rule.description }}</p>

									<div class="d-flex align-center justify-space-between">
										<v-chip :color="getSeverityColor(rule.severity)" size="small" variant="elevated">
											{{ rule.severity.toUpperCase() }}
										</v-chip>

										<div class="d-flex ga-2">
											<v-btn variant="outlined" size="small" @click="editRule(rule)">
												Edit
											</v-btn>

											<v-btn variant="outlined" size="small" color="error" @click="deleteRule(rule.id)">
												Delete
											</v-btn>
										</div>
									</div>
								</div>

								<v-btn variant="outlined" color="primary" @click="createAlertRule">
									<v-icon start>mdi-plus</v-icon>
									Add New Rule
								</v-btn>
							</v-col>

							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Escalation Settings</h4>

								<v-text-field v-model="settings.alerts.escalationDelay" label="Escalation Delay (minutes)" type="number"
									variant="outlined" hide-details class="mb-3" />

								<v-text-field v-model="settings.alerts.maxEscalations" label="Maximum Escalations" type="number"
									variant="outlined" hide-details class="mb-3" />

								<v-switch v-model="settings.alerts.enableAutoAck" label="Auto-acknowledge Resolved Alerts"
									color="primary" hide-details class="mb-3" />

								<v-switch v-model="settings.alerts.enableSnooze" label="Allow Alert Snoozing" color="primary"
									hide-details class="mb-3" />

								<v-divider class="my-4" />

								<h4 class="text-subtitle-1 mb-4">Maintenance Mode</h4>

								<v-switch v-model="settings.alerts.maintenanceMode" label="Enable Maintenance Mode" color="warning"
									hide-details class="mb-3" />

								<v-text-field v-model="settings.alerts.maintenanceEnd" label="Maintenance End Time"
									type="datetime-local" variant="outlined" hide-details :disabled="!settings.alerts.maintenanceMode" />
							</v-col>
						</v-row>
					</v-card-text>
				</v-card>
			</v-window-item>

			<!-- Data & Privacy Settings -->
			<v-window-item value="data">
				<v-card>
					<v-card-title>Data & Privacy Settings</v-card-title>

					<v-card-text>
						<v-row>
							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Data Management</h4>

								<div class="data-stats mb-4">
									<div class="stat-item d-flex justify-space-between mb-2">
										<span>Total Storage Used:</span>
										<span class="font-weight-bold">2.4 GB</span>
									</div>

									<div class="stat-item d-flex justify-space-between mb-2">
										<span>Records Stored:</span>
										<span class="font-weight-bold">1,234,567</span>
									</div>

									<div class="stat-item d-flex justify-space-between mb-2">
										<span>Oldest Record:</span>
										<span class="font-weight-bold">30 days ago</span>
									</div>
								</div>

								<v-btn variant="outlined" color="warning" @click="exportData" :loading="exportLoading"
									class="mb-3 me-2">
									<v-icon start>mdi-export</v-icon>
									Export Data
								</v-btn>

								<v-btn variant="outlined" color="error" @click="purgeOldData" :loading="purgeLoading" class="mb-3">
									<v-icon start>mdi-delete-sweep</v-icon>
									Purge Old Data
								</v-btn>
							</v-col>

							<v-col cols="12" md="6">
								<h4 class="text-subtitle-1 mb-4">Privacy Settings</h4>

								<v-switch v-model="settings.privacy.enableAnalytics" label="Enable Usage Analytics" color="primary"
									hide-details class="mb-3" />

								<v-switch v-model="settings.privacy.shareErrorReports" label="Share Error Reports" color="primary"
									hide-details class="mb-3" />

								<v-switch v-model="settings.privacy.enableGeolocation" label="Enable Geolocation Services"
									color="primary" hide-details class="mb-3" />

								<v-switch v-model="settings.privacy.enableDataSync" label="Enable Cloud Data Sync" color="primary"
									hide-details class="mb-3" />

								<v-divider class="my-4" />

								<h4 class="text-subtitle-1 mb-4">Security</h4>

								<v-switch v-model="settings.privacy.requireAuth" label="Require Authentication" color="primary"
									hide-details class="mb-3" />

								<v-switch v-model="settings.privacy.enableTwoFactor" label="Two-Factor Authentication" color="primary"
									hide-details class="mb-3" />

								<v-select v-model="settings.privacy.sessionTimeout" :items="sessionTimeoutOptions"
									label="Session Timeout" variant="outlined" hide-details />
							</v-col>
						</v-row>
					</v-card-text>
				</v-card>
			</v-window-item>
		</v-window>
	</div>
</template>

<script lang="ts" setup>
	import { ref, reactive, onMounted } from 'vue'
	import { useThemeStore } from '@/stores/theme'

	// Stores
	const themeStore = useThemeStore()

	// Local state
	const activeTab = ref('general')
	const saveLoading = ref(false)
	const resetLoading = ref(false)
	const exportLoading = ref(false)
	const purgeLoading = ref(false)

	// Settings data
	const settings = reactive({
		general: {
			dashboardTitle: 'IoT Dashboard',
			defaultPage: 'dashboard',
			timeZone: 'UTC',
			language: 'en',
			dateFormat: 'MM/dd/yyyy',
			refreshInterval: 30,
			enableAutoRefresh: true,
			enableSounds: true,
			enableAnimations: true,
			enableTooltips: true
		},
		appearance: {
			theme: 'auto',
			primaryColor: 'blue',
			compactMode: false,
			showSidebar: true,
			enableGlassEffect: false,
			enableRoundedCorners: true,
			chartTheme: 'auto',
			enableChartAnimations: true
		},
		notifications: {
			enablePush: true,
			enableDesktop: true,
			enableEmail: false,
			enableSounds: true,
			soundTheme: 'default',
			severitySettings: {
				critical: { enabled: true, push: true, email: true },
				error: { enabled: true, push: true, email: true },
				warning: { enabled: true, push: true, email: false },
				info: { enabled: false, push: false, email: false }
			}
		},
		devices: {
			dataInterval: 60,
			retentionPeriod: 30,
			enableAutoDiscovery: true,
			enableHealthCheck: true,
			connectionTimeout: 30,
			retryAttempts: 3,
			enableFailover: true,
			enableEncryption: true
		},
		alerts: {
			escalationDelay: 15,
			maxEscalations: 3,
			enableAutoAck: true,
			enableSnooze: true,
			maintenanceMode: false,
			maintenanceEnd: ''
		},
		privacy: {
			enableAnalytics: true,
			shareErrorReports: true,
			enableGeolocation: true,
			enableDataSync: true,
			requireAuth: false,
			enableTwoFactor: false,
			sessionTimeout: 60
		}
	})

	// Options
	const pageOptions = [
		{ title: 'Dashboard', value: 'dashboard' },
		{ title: 'Devices', value: 'devices' },
		{ title: 'Analytics', value: 'analytics' },
		{ title: 'Maps', value: 'maps' }
	]

	const timeZoneOptions = [
		{ title: 'UTC', value: 'UTC' },
		{ title: 'Eastern Time', value: 'America/New_York' },
		{ title: 'Central Time', value: 'America/Chicago' },
		{ title: 'Mountain Time', value: 'America/Denver' },
		{ title: 'Pacific Time', value: 'America/Los_Angeles' }
	]

	const languageOptions = [
		{ title: 'English', value: 'en' },
		{ title: 'Spanish', value: 'es' },
		{ title: 'French', value: 'fr' },
		{ title: 'German', value: 'de' }
	]

	const dateFormatOptions = [
		{ title: 'MM/dd/yyyy', value: 'MM/dd/yyyy' },
		{ title: 'dd/MM/yyyy', value: 'dd/MM/yyyy' },
		{ title: 'yyyy-MM-dd', value: 'yyyy-MM-dd' }
	]

	const refreshIntervalOptions = [
		{ title: '10 seconds', value: 10 },
		{ title: '30 seconds', value: 30 },
		{ title: '1 minute', value: 60 },
		{ title: '5 minutes', value: 300 }
	]

	const colorOptions = [
		{ name: 'Blue', value: 'blue' },
		{ name: 'Purple', value: 'purple' },
		{ name: 'Green', value: 'green' },
		{ name: 'Orange', value: 'orange' },
		{ name: 'Red', value: 'red' },
		{ name: 'Teal', value: 'teal' },
		{ name: 'Pink', value: 'pink' },
		{ name: 'Indigo', value: 'indigo' }
	]

	const chartThemeOptions = [
		{ title: 'Auto', value: 'auto' },
		{ title: 'Light', value: 'light' },
		{ title: 'Dark', value: 'dark' }
	]

	const soundThemeOptions = [
		{ title: 'Default', value: 'default' },
		{ title: 'Minimal', value: 'minimal' },
		{ title: 'Classic', value: 'classic' }
	]

	const severityOptions = [
		{ label: 'Critical', value: 'critical', color: 'error', icon: 'mdi-alert-circle' },
		{ label: 'Error', value: 'error', color: 'error', icon: 'mdi-alert' },
		{ label: 'Warning', value: 'warning', color: 'warning', icon: 'mdi-alert-outline' },
		{ label: 'Info', value: 'info', color: 'info', icon: 'mdi-information' }
	]

	const dataIntervalOptions = [
		{ title: '30 seconds', value: 30 },
		{ title: '1 minute', value: 60 },
		{ title: '5 minutes', value: 300 },
		{ title: '15 minutes', value: 900 }
	]

	const retentionOptions = [
		{ title: '7 days', value: 7 },
		{ title: '30 days', value: 30 },
		{ title: '90 days', value: 90 },
		{ title: '1 year', value: 365 }
	]

	const sessionTimeoutOptions = [
		{ title: '30 minutes', value: 30 },
		{ title: '1 hour', value: 60 },
		{ title: '4 hours', value: 240 },
		{ title: 'Never', value: 0 }
	]

	const alertRules = ref([
		{
			id: '1',
			name: 'High Temperature Alert',
			description: 'Trigger when temperature exceeds 35°C',
			severity: 'warning',
			enabled: true
		},
		{
			id: '2',
			name: 'Critical Air Quality',
			description: 'Trigger when AQI exceeds 200',
			severity: 'critical',
			enabled: true
		},
		{
			id: '3',
			name: 'Device Offline',
			description: 'Trigger when device is offline for 10 minutes',
			severity: 'error',
			enabled: false
		}
	])

	// Methods
	const getSeverityColor = (severity: string) => {
		const colors = {
			critical: 'error',
			error: 'error',
			warning: 'warning',
			info: 'info'
		}
		return colors[severity as keyof typeof colors] || 'grey'
	}

	const saveSettings = async () => {
		saveLoading.value = true

		try {
			// Simulate save operation
			await new Promise(resolve => setTimeout(resolve, 1000))

			// Apply theme changes
			if (settings.appearance.theme !== 'auto') {
				themeStore.setTheme(settings.appearance.theme as 'light' | 'dark')
			}

			console.log('Settings saved successfully')
		} catch (error) {
			console.error('Failed to save settings:', error)
		} finally {
			saveLoading.value = false
		}
	}

	const resetSettings = async () => {
		resetLoading.value = true

		try {
			// Reset to default values
			await new Promise(resolve => setTimeout(resolve, 1000))

			// Reset settings object
			Object.assign(settings, {
				general: {
					dashboardTitle: 'IoT Dashboard',
					defaultPage: 'dashboard',
					timeZone: 'UTC',
					language: 'en',
					dateFormat: 'MM/dd/yyyy',
					refreshInterval: 30,
					enableAutoRefresh: true,
					enableSounds: true,
					enableAnimations: true,
					enableTooltips: true
				},
				// ... other default settings
			})

			console.log('Settings reset to defaults')
		} catch (error) {
			console.error('Failed to reset settings:', error)
		} finally {
			resetLoading.value = false
		}
	}

	const exportData = async () => {
		exportLoading.value = true

		try {
			// Simulate data export
			await new Promise(resolve => setTimeout(resolve, 2000))
			console.log('Data exported successfully')
		} catch (error) {
			console.error('Failed to export data:', error)
		} finally {
			exportLoading.value = false
		}
	}

	const purgeOldData = async () => {
		purgeLoading.value = true

		try {
			// Simulate data purge
			await new Promise(resolve => setTimeout(resolve, 1500))
			console.log('Old data purged successfully')
		} catch (error) {
			console.error('Failed to purge data:', error)
		} finally {
			purgeLoading.value = false
		}
	}

	const editRule = (rule: any) => {
		console.log('Edit rule:', rule)
	}

	const deleteRule = (ruleId: string) => {
		const index = alertRules.value.findIndex(r => r.id === ruleId)
		if (index > -1) {
			alertRules.value.splice(index, 1)
		}
	}

	const createAlertRule = () => {
		console.log('Create new alert rule')
	}

	// Lifecycle
	onMounted(() => {
		// Load settings from storage
		const savedSettings = localStorage.getItem('iot-dashboard-settings')
		if (savedSettings) {
			try {
				const parsed = JSON.parse(savedSettings)
				Object.assign(settings, parsed)
			} catch (error) {
				console.error('Failed to load saved settings:', error)
			}
		}
	})
</script>

<style scoped>
	.settings-page {
		padding: 24px;
	}

	.color-picker .color-option {
		width: 48px;
		height: 48px;
		border-radius: 50%;
		margin-bottom: 8px;
	}

	.color-selected {
		ring: 2px solid rgb(var(--v-theme-primary));
		ring-offset: 2px;
	}

	.severity-setting {
		padding: 12px;
		border: 1px solid rgba(var(--v-border-color), 0.12);
		border-radius: 8px;
		background: rgba(var(--v-theme-surface), 0.5);
	}

	.alert-rule {
		border: 1px solid rgba(var(--v-border-color), 0.12);
		background: rgba(var(--v-theme-surface), 0.5);
	}

	.data-stats {
		padding: 16px;
		background: rgba(var(--v-theme-surface), 0.5);
		border-radius: 8px;
		border: 1px solid rgba(var(--v-border-color), 0.12);
	}

	.stat-item {
		padding: 4px 0;
	}

	/* Responsive design */
	@media (max-width: 960px) {
		.settings-page {
			padding: 16px;
		}

		.color-picker .v-col {
			padding: 4px;
		}
	}
</style>
