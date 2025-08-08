<template>
  <div class="alerts-page">
    <!-- Page Header -->
    <div class="page-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2">Alert Management</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Monitor and manage system alerts across all devices
          </p>
        </div>

        <div class="d-flex align-center ga-3">
          <v-chip :color="appStore.activeAlerts.length > 0 ? 'error' : 'success'" size="large" variant="tonal">
            <v-icon :icon="appStore.activeAlerts.length > 0 ? 'mdi-alert' : 'mdi-check-circle'" start />
            {{ appStore.activeAlerts.length }} Active Alerts
          </v-chip>

          <v-btn :loading="loading" prepend-icon="mdi-refresh" variant="outlined" @click="refreshAlerts">
            Refresh
          </v-btn>
        </div>
      </div>
    </div>

    <!-- Alert Summary Cards -->
    <v-row class="mb-6">
      <v-col cols="12" md="3" sm="6">
        <v-card color="error" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-alert-circle" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ criticalAlerts.length }}
            </div>
            <div class="text-subtitle-1">Critical</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card color="warning" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-alert" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ warningAlerts.length }}
            </div>
            <div class="text-subtitle-1">Warning</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card color="info" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-information" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ infoAlerts.length }}
            </div>
            <div class="text-subtitle-1">Info</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card color="success" variant="tonal">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-check-circle" size="40" />
            <div class="text-h3 font-weight-bold mb-1">
              {{ acknowledgedAlerts.length }}
            </div>
            <div class="text-subtitle-1">Acknowledged</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Enhanced Filters and Controls -->
    <v-card class="mb-6" variant="outlined">
      <v-card-text>
        <!-- Search and Primary Filters -->
        <v-row align="center" class="mb-4">
          <v-col cols="12" md="4">
            <v-text-field v-model="searchQuery" clearable density="compact" hide-details label="Search alerts..."
              prepend-inner-icon="mdi-magnify" variant="outlined" />
          </v-col>

          <v-col cols="12" md="2">
            <v-select v-model="selectedSeverity" clearable density="compact" chips :items="severityOptions"
              label="Severity" hide-details multiple variant="outlined" />
          </v-col>

          <v-col cols="12" md="2">
            <v-select v-model="selectedStatus" clearable density="compact" hide-details :items="statusOptions"
              label="Status" variant="outlined" />
          </v-col>

          <v-col cols="12" md="2">
            <v-select v-model="selectedDevice" clearable density="compact" hide-details :items="deviceOptions"
              label="Device" variant="outlined" />
          </v-col>

          <v-col cols="12" md="2">
            <v-select v-model="selectedTimeFilter" clearable density="compact" hide-details :items="timeFilterOptions"
              label="Time Range" variant="outlined" />
          </v-col>
        </v-row>

        <!-- Advanced Filters Toggle -->
        <v-row>
          <v-col cols="12">
            <v-btn prepend-icon="mdi-filter-cog" size="small" variant="text"
              @click="showAdvancedFilters = !showAdvancedFilters">
              {{ showAdvancedFilters ? 'Hide' : 'Show' }} Advanced Filters
            </v-btn>
          </v-col>
        </v-row>

        <!-- Advanced Filters -->
        <v-expand-transition>
          <div v-show="showAdvancedFilters">
            <v-divider class="my-4" />
            <v-row align="center">
              <v-col cols="12" md="3">
                <v-select v-model="selectedMetric" clearable density="compact" hide-details :items="metricOptions"
                  label="Metric Type" variant="outlined" />
              </v-col>

              <v-col cols="12" md="3">
                <v-range-slider v-model="valueRange" hide-details label="Value Range" :max="1000" :min="0" :step="10"
                  thumb-label="always" />
              </v-col>

              <v-col cols="12" md="3">
                <v-select v-model="sortBy" density="compact" hide-details :items="sortOptions" label="Sort By"
                  variant="outlined" />
              </v-col>

              <v-col cols="12" md="3">
                <v-switch v-model="sortDesc" density="compact" hide-details inset label="Sort Descending" />
              </v-col>
            </v-row>
          </div>
        </v-expand-transition>

        <!-- Action Bar -->
        <v-row class="mt-4">
          <v-col cols="12">
            <div class="d-flex align-center justify-space-between">
              <div class="d-flex align-center ga-2">
                <v-btn prepend-icon="mdi-filter-off" size="small" variant="outlined" @click="clearAllFilters">
                  Clear Filters
                </v-btn>

                <v-btn prepend-icon="mdi-download" size="small" variant="outlined" @click="exportAlerts">
                  Export
                </v-btn>

                <v-btn :loading="loading" prepend-icon="mdi-refresh" size="small" variant="outlined"
                  @click="refreshAlerts">
                  Refresh
                </v-btn>
              </div>

              <div class="d-flex align-center ga-2">
                <v-checkbox v-model="selectAllVisible" density="compact" hide-details
                  :indeterminate="selectedAlerts.length > 0 && selectedAlerts.length < paginatedAlerts.length"
                  @click="toggleSelectAll">
                  <template #label>
                    <span class="text-caption">Select All</span>
                  </template>
                </v-checkbox>

                <v-btn v-if="hasActiveAlerts" color="success" prepend-icon="mdi-check-all" size="small" variant="tonal"
                  @click="acknowledgeAll">
                  Acknowledge All Active
                </v-btn>
              </div>
            </div>
          </v-col>
        </v-row>

        <!-- Bulk Actions Bar -->
        <v-expand-transition>
          <v-row v-show="selectedAlerts.length > 0" class="mt-4">
            <v-col cols="12">
              <v-alert class="d-flex align-center" type="info" variant="tonal">
                <div class="flex-grow-1">
                  <strong>{{ selectedAlerts.length }}</strong> alert(s) selected
                </div>
                <div class="d-flex ga-2">
                  <v-btn :disabled="!canBulkAcknowledge" size="small" variant="text" @click="bulkAcknowledge">
                    <v-icon icon="mdi-check" start />
                    Acknowledge
                  </v-btn>
                  <v-btn :disabled="!canBulkMute" size="small" variant="text" @click="bulkMute">
                    <v-icon icon="mdi-volume-off" start />
                    Mute
                  </v-btn>
                  <v-btn color="error" :disabled="!canBulkDelete" size="small" variant="text" @click="bulkDelete">
                    <v-icon icon="mdi-delete" start />
                    Delete
                  </v-btn>
                  <v-btn size="small" variant="text" @click="selectedAlerts = []">
                    <v-icon icon="mdi-close" start />
                    Clear Selection
                  </v-btn>
                </div>
              </v-alert>
            </v-col>
          </v-row>
        </v-expand-transition>
      </v-card-text>
    </v-card>

    <!-- Alerts List -->
    <v-card elevation="2" variant="elevated">
      <v-card-title class="d-flex align-center justify-space-between">
        <span>All Alerts</span>
        <v-chip v-if="filteredAlerts.length > 0" color="primary" size="small"
          :text="filteredAlerts.length.toString()" />
      </v-card-title>

      <v-card-text v-if="filteredAlerts.length === 0" class="text-center py-8">
        <v-icon class="mb-4" color="success" icon="mdi-check-circle" size="64" />
        <div class="text-h6 text-success">No alerts match your filters</div>
        <div class="text-subtitle-2 text-medium-emphasis">
          Try adjusting your filter criteria
        </div>
      </v-card-text>

      <v-list v-else density="comfortable">
        <v-list-item v-for="alert in paginatedAlerts" :key="alert.id" class="alert-list-item"
          :class="{ 'alert-critical': alert.severity === 'critical', 'alert-selected': selectedAlerts.includes(alert.id) }">

          <template #prepend>
            <v-checkbox v-model="selectedAlerts" class="me-2" density="compact" hide-details :value="alert.id" />

            <v-avatar class="me-3" :color="getSeverityColor(alert.severity)" size="40">
              <v-icon :icon="getSeverityIcon(alert.severity)" size="20" />
            </v-avatar>
          </template>

          <div class="flex-grow-1" style="cursor: pointer;" @click="showAlertDetails(alert)">
            <div class="d-flex align-center justify-space-between mb-2">
              <v-list-item-title class="text-h6 font-weight-medium">
                {{ alert.deviceName }}
              </v-list-item-title>

              <div class="d-flex align-center ga-2">
                <v-chip :color="getSeverityColor(alert.severity)" size="small" :text="alert.severity.toUpperCase()" />

                <v-chip :color="getStatusColor(alert.status)" size="small" :text="alert.status.toUpperCase()"
                  variant="outlined" />

                <v-chip v-if="alert.muted" color="orange" size="small" variant="outlined">
                  <v-icon icon="mdi-volume-off" size="small" start />
                  MUTED
                </v-chip>
              </div>
            </div>

            <v-list-item-subtitle class="text-subtitle-1 mb-2">
              {{ alert.message }}
            </v-list-item-subtitle>

            <div class="d-flex align-center justify-space-between">
              <div class="text-caption text-medium-emphasis">
                <v-icon class="me-1" icon="mdi-clock" size="14" />
                {{ formatDateTime(alert.timestamp) }}
                <span class="ms-2">({{ getRelativeTime(alert.timestamp) }})</span>
              </div>

              <div class="d-flex align-center ga-2">
                <div class="text-caption text-medium-emphasis">
                  {{ alert.metric }}:
                  <span
                    :class="{ 'text-error': alert.value > alert.threshold, 'text-success': alert.value <= alert.threshold }">
                    {{ alert.value }}
                  </span>
                  (threshold: {{ alert.threshold }})
                </div>
              </div>
            </div>
          </div>

          <template #append>
            <div class="d-flex align-center ga-1" @click.stop>
              <v-btn v-if="alert.status === 'active'" color="success" icon="mdi-check" size="small" variant="tonal"
                @click="acknowledgeAlert(alert.id)">
                <v-icon icon="mdi-check" />
                <v-tooltip activator="parent">Acknowledge Alert</v-tooltip>
              </v-btn>

              <v-btn v-if="!alert.muted" color="orange" icon="mdi-volume-off" size="small" variant="tonal"
                @click="muteAlert(alert.id)">
                <v-icon icon="mdi-volume-off" />
                <v-tooltip activator="parent">Mute Alert</v-tooltip>
              </v-btn>

              <v-btn v-else color="primary" icon="mdi-volume-high" size="small" variant="tonal"
                @click="unmuteAlert(alert.id)">
                <v-icon icon="mdi-volume-high" />
                <v-tooltip activator="parent">Unmute Alert</v-tooltip>
              </v-btn>

              <v-btn icon="mdi-information" size="small" variant="text" @click="showAlertDetails(alert)">
                <v-icon icon="mdi-information" />
                <v-tooltip activator="parent">View Details</v-tooltip>
              </v-btn>

              <v-menu>
                <template #activator="{ props }">
                  <v-btn icon="mdi-dots-vertical" size="small" variant="text" v-bind="props" />
                </template>
                <v-list density="compact">
                  <v-list-item @click="duplicateAlert(alert)">
                    <template #prepend>
                      <v-icon icon="mdi-content-copy" />
                    </template>
                    <v-list-item-title>Duplicate</v-list-item-title>
                  </v-list-item>
                  <v-list-item @click="createRuleFromAlert(alert)">
                    <template #prepend>
                      <v-icon icon="mdi-plus-circle" />
                    </template>
                    <v-list-item-title>Create Rule</v-list-item-title>
                  </v-list-item>
                  <v-divider />
                  <v-list-item class="text-error" @click="deleteAlert(alert.id)">
                    <template #prepend>
                      <v-icon color="error" icon="mdi-delete" />
                    </template>
                    <v-list-item-title>Delete</v-list-item-title>
                  </v-list-item>
                </v-list>
              </v-menu>
            </div>
          </template>
        </v-list-item>
      </v-list>

      <!-- Pagination -->
      <v-card-actions v-if="filteredAlerts.length > itemsPerPage">
        <v-spacer />
        <v-pagination v-model="currentPage" :length="totalPages" :total-visible="7" />
        <v-spacer />
      </v-card-actions>
    </v-card>

    <!-- Alert Details Dialog -->
    <v-dialog v-model="detailsDialog" max-width="600px">
      <v-card v-if="selectedAlert">
        <v-card-title class="d-flex align-center">
          <v-icon class="me-2" :color="getSeverityColor(selectedAlert.severity)"
            :icon="getSeverityIcon(selectedAlert.severity)" />
          Alert Details
        </v-card-title>

        <v-card-text>
          <v-row dense>
            <v-col cols="12" sm="6">
              <div class="text-subtitle-2 text-medium-emphasis">Device</div>
              <div class="text-h6">{{ selectedAlert.deviceName }}</div>
            </v-col>

            <v-col cols="12" sm="6">
              <div class="text-subtitle-2 text-medium-emphasis">Severity</div>
              <v-chip :color="getSeverityColor(selectedAlert.severity)" size="small"
                :text="selectedAlert.severity.toUpperCase()" />
            </v-col>

            <v-col cols="12">
              <div class="text-subtitle-2 text-medium-emphasis">Message</div>
              <div class="text-body-1">{{ selectedAlert.message }}</div>
            </v-col>

            <v-col cols="12" sm="6">
              <div class="text-subtitle-2 text-medium-emphasis">Metric</div>
              <div class="text-body-1">{{ selectedAlert.metric }}</div>
            </v-col>

            <v-col cols="12" sm="6">
              <div class="text-subtitle-2 text-medium-emphasis">Value / Threshold</div>
              <div class="text-body-1">{{ selectedAlert.value }} / {{ selectedAlert.threshold }}</div>
            </v-col>

            <v-col cols="12" sm="6">
              <div class="text-subtitle-2 text-medium-emphasis">Triggered</div>
              <div class="text-body-1">{{ formatDateTime(selectedAlert.timestamp) }}</div>
            </v-col>

            <v-col cols="12" sm="6">
              <div class="text-subtitle-2 text-medium-emphasis">Status</div>
              <v-chip :color="getStatusColor(selectedAlert.status)" size="small"
                :text="selectedAlert.status.toUpperCase()" variant="outlined" />
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn text="Close" @click="detailsDialog = false" />
          <v-btn v-if="selectedAlert.status === 'active'" color="success" text="Acknowledge"
            @click="acknowledgeAlert(selectedAlert.id); detailsDialog = false" />
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
  import type { Alert } from '@/stores/app'
  import { computed, onMounted, ref } from 'vue'
  import { useAppStore } from '@/stores/app'
  import {
    formatDateTime,
    getRelativeTime,
    getSeverityColor,
    getSeverityIcon,
  } from '@/utils'

  const appStore = useAppStore()

  // Reactive data
  const loading = ref(false)
  const searchQuery = ref('')
  const selectedSeverity = ref<string[]>([])
  const selectedStatus = ref<string>('')
  const selectedDevice = ref<string>('')
  const selectedTimeFilter = ref<string>('')
  const selectedMetric = ref<string>('')
  const valueRange = ref([0, 1000])
  const sortBy = ref('timestamp')
  const sortDesc = ref(true)
  const showAdvancedFilters = ref(false)
  const selectedAlerts = ref<string[]>([])
  const selectAllVisible = ref(false)
  const currentPage = ref(1)
  const itemsPerPage = 10
  const detailsDialog = ref(false)
  const selectedAlert = ref<Alert | null>(null)

  // Options for filters
  const severityOptions = [
    { title: 'Critical', value: 'critical' },
    { title: 'Warning', value: 'warning' },
    { title: 'Error', value: 'error' },
    { title: 'Info', value: 'info' },
  ]

  const statusOptions = [
    { title: 'Active', value: 'active' },
    { title: 'Acknowledged', value: 'acknowledged' },
    { title: 'Resolved', value: 'resolved' },
  ]

  const deviceOptions = computed(() => {
    return appStore.devices.map(device => ({
      title: device.name,
      value: device.id,
    }))
  })

  const timeFilterOptions = [
    { title: 'Last hour', value: '1h' },
    { title: 'Last 6 hours', value: '6h' },
    { title: 'Last 24 hours', value: '24h' },
    { title: 'Last week', value: '7d' },
  ]

  const metricOptions = [
    { title: 'PM2.5', value: 'pm25' },
    { title: 'PM10', value: 'pm10' },
    { title: 'CO2', value: 'co2' },
    { title: 'Temperature', value: 'temperature' },
    { title: 'Humidity', value: 'humidity' },
    { title: 'AQI', value: 'aqi' },
  ]

  const sortOptions = [
    { title: 'Timestamp', value: 'timestamp' },
    { title: 'Severity', value: 'severity' },
    { title: 'Device', value: 'deviceName' },
    { title: 'Status', value: 'status' },
  ]

  // Computed properties
  const criticalAlerts = computed(() =>
    appStore.alerts.filter(alert => alert.severity === 'critical' && alert.status === 'active'),
  )

  const warningAlerts = computed(() =>
    appStore.alerts.filter(alert => alert.severity === 'warning' && alert.status === 'active'),
  )

  const infoAlerts = computed(() =>
    appStore.alerts.filter(alert => alert.severity === 'info' && alert.status === 'active'),
  )

  const acknowledgedAlerts = computed(() =>
    appStore.alerts.filter(alert => alert.status === 'acknowledged'),
  )

  const hasActiveAlerts = computed(() =>
    appStore.alerts.some(alert => alert.status === 'active'),
  )

  const filteredAlerts = computed(() => {
    let alerts = [...appStore.alerts]

    // Filter by search query
    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      alerts = alerts.filter(alert =>
        alert.deviceName.toLowerCase().includes(query) ||
        alert.message.toLowerCase().includes(query) ||
        alert.metric.toLowerCase().includes(query)
      )
    }

    // Filter by severity
    if (selectedSeverity.value.length > 0) {
      alerts = alerts.filter(alert => selectedSeverity.value.includes(alert.severity))
    }

    // Filter by status
    if (selectedStatus.value) {
      alerts = alerts.filter(alert => alert.status === selectedStatus.value)
    }

    // Filter by device
    if (selectedDevice.value) {
      alerts = alerts.filter(alert => alert.deviceId === selectedDevice.value)
    }

    // Filter by time range
    if (selectedTimeFilter.value) {
      const now = new Date()
      let cutoff = new Date()

      switch (selectedTimeFilter.value) {
        case '1h':
          cutoff.setHours(now.getHours() - 1)
          break
        case '6h':
          cutoff.setHours(now.getHours() - 6)
          break
        case '24h':
          cutoff.setDate(now.getDate() - 1)
          break
        case '7d':
          cutoff.setDate(now.getDate() - 7)
          break
      }

      alerts = alerts.filter(alert => new Date(alert.timestamp) >= cutoff)
    }

    // Filter by metric
    if (selectedMetric.value) {
      alerts = alerts.filter(alert => alert.metric === selectedMetric.value)
    }

    // Filter by value range
    if (valueRange.value[0] > 0 || valueRange.value[1] < 1000) {
      alerts = alerts.filter(alert =>
        alert.value >= valueRange.value[0] && alert.value <= valueRange.value[1]
      )
    }

    // Sort alerts
    alerts.sort((a, b) => {
      let aVal: any, bVal: any

      switch (sortBy.value) {
        case 'timestamp':
          aVal = new Date(a.timestamp).getTime()
          bVal = new Date(b.timestamp).getTime()
          break
        case 'severity':
          const severityOrder = { critical: 4, error: 3, warning: 2, info: 1 }
          aVal = severityOrder[a.severity as keyof typeof severityOrder] || 0
          bVal = severityOrder[b.severity as keyof typeof severityOrder] || 0
          break
        case 'deviceName':
          aVal = a.deviceName
          bVal = b.deviceName
          break
        case 'status':
          aVal = a.status
          bVal = b.status
          break
        default:
          aVal = new Date(a.timestamp).getTime()
          bVal = new Date(b.timestamp).getTime()
      }

      if (sortDesc.value) {
        return bVal > aVal ? 1 : bVal < aVal ? -1 : 0
      } else {
        return aVal > bVal ? 1 : aVal < bVal ? -1 : 0
      }
    })

    return alerts
  })

  const totalPages = computed(() => Math.ceil(filteredAlerts.value.length / itemsPerPage))

  const paginatedAlerts = computed(() => {
    const start = (currentPage.value - 1) * itemsPerPage
    const end = start + itemsPerPage
    return filteredAlerts.value.slice(start, end)
  })

  // Computed properties for bulk actions
  const canBulkAcknowledge = computed(() => {
    return selectedAlerts.value.some(alertId => {
      const alert = appStore.alerts.find(a => a.id === alertId)
      return alert && alert.status === 'active'
    })
  })

  const canBulkMute = computed(() => {
    return selectedAlerts.value.length > 0
  })

  const canBulkDelete = computed(() => {
    return selectedAlerts.value.length > 0
  })

  // Methods
  const refreshAlerts = async () => {
    loading.value = true
    try {
      console.log('Refreshing alerts...')
      await appStore.loadInitialData()
      console.log('Alerts loaded:', appStore.alerts.length)
    } finally {
      loading.value = false
    }
  }

  const acknowledgeAlert = async (alertId: string) => {
    await appStore.acknowledgeAlert(alertId)
  }

  const acknowledgeAll = async () => {
    const activeAlerts = appStore.alerts.filter(alert => alert.status === 'active')
    for (const alert of activeAlerts) {
      await acknowledgeAlert(alert.id)
    }
  }

  const showAlertDetails = (alert: Alert) => {
    selectedAlert.value = alert
    detailsDialog.value = true
  }

  const clearAllFilters = () => {
    searchQuery.value = ''
    selectedSeverity.value = []
    selectedStatus.value = ''
    selectedDevice.value = ''
    selectedTimeFilter.value = ''
    selectedMetric.value = ''
    valueRange.value = [0, 1000]
    sortBy.value = 'timestamp'
    sortDesc.value = true
  }

  const exportAlerts = () => {
    // Export functionality (you can implement CSV/JSON export here)
    console.log('Exporting alerts...', filteredAlerts.value)
  }

  const toggleSelectAll = () => {
    if (selectedAlerts.value.length === paginatedAlerts.value.length) {
      selectedAlerts.value = []
    } else {
      selectedAlerts.value = paginatedAlerts.value.map(alert => alert.id)
    }
  }

  const bulkAcknowledge = async () => {
    for (const alertId of selectedAlerts.value) {
      const alert = appStore.alerts.find(a => a.id === alertId)
      if (alert && alert.status === 'active') {
        await acknowledgeAlert(alertId)
      }
    }
    selectedAlerts.value = []
  }

  const bulkMute = () => {
    // Implement bulk mute functionality
    console.log('Muting alerts:', selectedAlerts.value)
    selectedAlerts.value = []
  }

  const bulkDelete = () => {
    // Implement bulk delete functionality
    console.log('Deleting alerts:', selectedAlerts.value)
    selectedAlerts.value = []
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'error'
      case 'acknowledged': return 'warning'
      case 'resolved': return 'success'
      default: return 'grey'
    }
  }

  // Debug: Log alerts on mount
  onMounted(async () => {
    console.log('Alerts page mounted. Current alerts:', appStore.alerts.length)
    console.log('Alerts:', appStore.alerts)

    // If no alerts, try to refresh
    if (appStore.alerts.length === 0) {
      console.log('No alerts found, refreshing...')
      await refreshAlerts()
    }
  })
</script>

<style scoped>
  .alerts-page {
    padding: 24px;
    max-width: 1600px;
    margin: 0 auto;
  }

  .page-header {
    background: linear-gradient(135deg, rgba(var(--v-theme-primary), 0.1) 0%, rgba(var(--v-theme-secondary), 0.05) 100%);
    border-radius: 16px;
    padding: 24px;
    backdrop-filter: blur(10px);
  }

  .alert-list-item {
    border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
    transition: all 0.2s ease;
    padding: 16px;
  }

  .alert-list-item:hover {
    background: rgba(var(--v-theme-surface), 0.5);
  }

  .alert-list-item:last-child {
    border-bottom: none;
  }

  .alert-critical {
    border-left: 4px solid rgb(var(--v-theme-error));
    background: rgba(var(--v-theme-error), 0.05);
  }

  :deep(.v-card) {
    backdrop-filter: blur(10px);
    border: 1px solid rgba(var(--v-border-color), 0.1);
  }
</style>
