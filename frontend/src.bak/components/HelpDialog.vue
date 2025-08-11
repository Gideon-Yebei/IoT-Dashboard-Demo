<template>
	<v-dialog v-model="show" max-width="800" persistent>
		<v-card class="help-dialog">
			<v-card-title class="d-flex align-center pa-6 pb-4">
				<v-icon class="me-2" color="primary">mdi-help-circle</v-icon>
				<span class="text-h5 font-weight-bold">Help & Documentation</span>
				<v-spacer />
				<v-btn icon variant="text" @click="closeDialog">
					<v-icon>mdi-close</v-icon>
				</v-btn>
			</v-card-title>

			<v-card-text class="pa-0">
				<v-tabs v-model="activeTab" bg-color="transparent" color="primary">
					<v-tab value="getting-started">Getting Started</v-tab>
					<v-tab value="features">Features</v-tab>
					<v-tab value="troubleshooting">Troubleshooting</v-tab>
					<v-tab value="shortcuts">Shortcuts</v-tab>
				</v-tabs>

				<v-tabs-window v-model="activeTab" class="pa-6">
					<!-- Getting Started -->
					<v-tabs-window-item value="getting-started">
						<div class="help-content">
							<h3 class="text-h6 mb-4">Welcome to IoT Dashboard</h3>

							<v-expansion-panels variant="accordion">
								<v-expansion-panel title="Overview">
									<v-expansion-panel-text>
										<p>The IoT Dashboard provides real-time monitoring and management of your IoT devices. Key
											capabilities include:</p>
										<ul class="ml-4">
											<li>Real-time sensor data visualization</li>
											<li>Alert management and notifications</li>
											<li>Device status monitoring</li>
											<li>Historical data analysis</li>
											<li>Interactive maps and location tracking</li>
										</ul>
									</v-expansion-panel-text>
								</v-expansion-panel>

								<v-expansion-panel title="Navigation">
									<v-expansion-panel-text>
										<p>Use the sidebar navigation to access different sections:</p>
										<ul class="ml-4">
											<li><strong>Overview:</strong> Main dashboard with key metrics</li>
											<li><strong>Devices:</strong> Detailed device management</li>
											<li><strong>Analytics:</strong> Data analysis and trends</li>
											<li><strong>Alerts:</strong> Alert management and history</li>
											<li><strong>Maps:</strong> Geographic device visualization</li>
											<li><strong>Reports:</strong> Generate and export reports</li>
										</ul>
									</v-expansion-panel-text>
								</v-expansion-panel>

								<v-expansion-panel title="Real-time Data">
									<v-expansion-panel-text>
										<p>The dashboard receives real-time data from your IoT devices. You can:</p>
										<ul class="ml-4">
											<li>Pause/resume real-time updates using the control in the top bar</li>
											<li>View live charts and metrics</li>
											<li>Receive instant notifications for alerts</li>
											<li>Monitor connection status indicators</li>
										</ul>
									</v-expansion-panel-text>
								</v-expansion-panel>
							</v-expansion-panels>
						</div>
					</v-tabs-window-item>

					<!-- Features -->
					<v-tabs-window-item value="features">
						<div class="help-content">
							<h3 class="text-h6 mb-4">Key Features</h3>

							<v-row>
								<v-col cols="12" md="6">
									<v-card variant="outlined" class="mb-4">
										<v-card-title class="text-subtitle-1">
											<v-icon class="me-2" color="primary">mdi-chart-line</v-icon>
											Data Visualization
										</v-card-title>
										<v-card-text class="text-body-2">
											Interactive charts, real-time graphs, and customizable dashboards for comprehensive data analysis.
										</v-card-text>
									</v-card>
								</v-col>

								<v-col cols="12" md="6">
									<v-card variant="outlined" class="mb-4">
										<v-card-title class="text-subtitle-1">
											<v-icon class="me-2" color="success">mdi-alert</v-icon>
											Smart Alerts
										</v-card-title>
										<v-card-text class="text-body-2">
											Intelligent alerting system with customizable thresholds and automatic notifications.
										</v-card-text>
									</v-card>
								</v-col>

								<v-col cols="12" md="6">
									<v-card variant="outlined" class="mb-4">
										<v-card-title class="text-subtitle-1">
											<v-icon class="me-2" color="info">mdi-devices</v-icon>
											Device Management
										</v-card-title>
										<v-card-text class="text-body-2">
											Comprehensive device monitoring, status tracking, and remote management capabilities.
										</v-card-text>
									</v-card>
								</v-col>

								<v-col cols="12" md="6">
									<v-card variant="outlined" class="mb-4">
										<v-card-title class="text-subtitle-1">
											<v-icon class="me-2" color="warning">mdi-palette</v-icon>
											Customization
										</v-card-title>
										<v-card-text class="text-body-2">
											Multiple themes, customizable layouts, and personalized dashboard configurations.
										</v-card-text>
									</v-card>
								</v-col>
							</v-row>
						</div>
					</v-tabs-window-item>

					<!-- Troubleshooting -->
					<v-tabs-window-item value="troubleshooting">
						<div class="help-content">
							<h3 class="text-h6 mb-4">Troubleshooting</h3>

							<v-expansion-panels variant="accordion">
								<v-expansion-panel title="Connection Issues">
									<v-expansion-panel-text>
										<p><strong>Problem:</strong> Dashboard shows "Offline" or "Connecting" status.</p>
										<p><strong>Solutions:</strong></p>
										<ol class="ml-4">
											<li>Check your internet connection</li>
											<li>Verify the backend server is running (port 5000)</li>
											<li>Clear browser cache and refresh the page</li>
											<li>Check browser console for error messages</li>
										</ol>
									</v-expansion-panel-text>
								</v-expansion-panel>

								<v-expansion-panel title="No Data Displaying">
									<v-expansion-panel-text>
										<p><strong>Problem:</strong> Charts and metrics show no data.</p>
										<p><strong>Solutions:</strong></p>
										<ol class="ml-4">
											<li>Ensure devices are online and transmitting data</li>
											<li>Check the selected time range in filters</li>
											<li>Verify device permissions and configurations</li>
											<li>Try refreshing the dashboard data</li>
										</ol>
									</v-expansion-panel-text>
								</v-expansion-panel>

								<v-expansion-panel title="Performance Issues">
									<v-expansion-panel-text>
										<p><strong>Problem:</strong> Slow loading or laggy interface.</p>
										<p><strong>Solutions:</strong></p>
										<ol class="ml-4">
											<li>Close unnecessary browser tabs</li>
											<li>Disable browser extensions that might interfere</li>
											<li>Enable hardware acceleration in browser settings</li>
											<li>Contact support if issues persist</li>
										</ol>
									</v-expansion-panel-text>
								</v-expansion-panel>
							</v-expansion-panels>
						</div>
					</v-tabs-window-item>

					<!-- Shortcuts -->
					<v-tabs-window-item value="shortcuts">
						<div class="help-content">
							<h3 class="text-h6 mb-4">Keyboard Shortcuts</h3>

							<v-simple-table density="comfortable">
								<template #default>
									<thead>
										<tr>
											<th>Action</th>
											<th>Shortcut</th>
										</tr>
									</thead>
									<tbody>
										<tr>
											<td>Open Settings</td>
											<td><kbd>Ctrl</kbd> + <kbd>,</kbd></td>
										</tr>
										<tr>
											<td>Toggle Sidebar</td>
											<td><kbd>Ctrl</kbd> + <kbd>B</kbd></td>
										</tr>
										<tr>
											<td>Refresh Data</td>
											<td><kbd>F5</kbd> or <kbd>Ctrl</kbd> + <kbd>R</kbd></td>
										</tr>
										<tr>
											<td>Toggle Fullscreen</td>
											<td><kbd>F11</kbd></td>
										</tr>
										<tr>
											<td>Search</td>
											<td><kbd>Ctrl</kbd> + <kbd>K</kbd></td>
										</tr>
										<tr>
											<td>Open Help</td>
											<td><kbd>F1</kbd> or <kbd>?</kbd></td>
										</tr>
										<tr>
											<td>Toggle Theme</td>
											<td><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>T</kbd></td>
										</tr>
										<tr>
											<td>Export Data</td>
											<td><kbd>Ctrl</kbd> + <kbd>E</kbd></td>
										</tr>
									</tbody>
								</template>
							</v-simple-table>
						</div>
					</v-tabs-window-item>
				</v-tabs-window>
			</v-card-text>

			<v-card-actions class="pa-6 pt-0">
				<v-spacer />
				<v-btn variant="outlined" @click="openDocumentation">
					<v-icon start>mdi-book-open</v-icon>
					Full Documentation
				</v-btn>
				<v-btn variant="flat" color="primary" @click="closeDialog">
					Got it
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script lang="ts" setup>
	import { ref, watch } from 'vue'

	interface Props {
		modelValue?: boolean
	}

	const props = withDefaults(defineProps<Props>(), {
		modelValue: false
	})

	const emit = defineEmits<{
		'update:modelValue': [value: boolean]
		close: []
	}>()

	// Local state
	const show = ref(props.modelValue)
	const activeTab = ref('getting-started')

	// Watch for external changes
	watch(() => props.modelValue, (newValue) => {
		show.value = newValue
	})

	// Watch for internal changes
	watch(show, (newValue) => {
		emit('update:modelValue', newValue)
	})

	// Methods
	const closeDialog = () => {
		show.value = false
		emit('close')
	}

	const openDocumentation = () => {
		// Open external documentation link
		window.open('/api-docs', '_blank')
	}
</script>

<style scoped>
	.help-dialog {
		max-height: 90vh;
		overflow-y: auto;
	}

	.help-content {
		max-height: 500px;
		overflow-y: auto;
	}

	.help-content ul,
	.help-content ol {
		margin: 8px 0;
		padding-left: 16px;
	}

	.help-content li {
		margin: 4px 0;
		line-height: 1.5;
	}

	kbd {
		background-color: rgba(var(--v-theme-surface-variant), 0.8);
		border: 1px solid rgba(var(--v-border-color), 0.3);
		border-radius: 4px;
		padding: 2px 6px;
		font-family: monospace;
		font-size: 0.875em;
		font-weight: 600;
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
	}

	.v-simple-table {
		border: 1px solid rgba(var(--v-border-color), 0.12);
		border-radius: 8px;
		overflow: hidden;
	}

	.v-simple-table th {
		background: rgba(var(--v-theme-surface-variant), 0.5);
		font-weight: 600;
	}

	.v-simple-table td,
	.v-simple-table th {
		padding: 12px 16px !important;
		border-bottom: 1px solid rgba(var(--v-border-color), 0.08);
	}

	.v-simple-table tr:last-child td {
		border-bottom: none;
	}

	.v-simple-table tr:hover {
		background: rgba(var(--v-theme-surface-variant), 0.3);
	}

	/* Dark theme adjustments */
	.v-theme--dark kbd {
		background-color: rgba(var(--v-theme-surface-bright), 0.2);
		border-color: rgba(var(--v-border-color), 0.4);
	}

	/* Scrollbar styling */
	.help-content::-webkit-scrollbar {
		width: 6px;
	}

	.help-content::-webkit-scrollbar-track {
		background: transparent;
	}

	.help-content::-webkit-scrollbar-thumb {
		background-color: rgba(var(--v-theme-on-surface), 0.2);
		border-radius: 3px;
	}

	.help-content::-webkit-scrollbar-thumb:hover {
		background-color: rgba(var(--v-theme-on-surface), 0.3);
	}
</style>
