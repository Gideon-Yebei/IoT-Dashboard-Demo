<template>
  <div class="enhanced-alerts-page">
    <!-- Enhanced Page Header -->
    <div class="page-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2 text-gradient">Alert Management</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Monitor and manage system alerts • {{ appStore.activeAlerts.length }} active alerts
          </p>
        </div>

        <div class="d-flex align-center ga-3">
          <!-- Alert Status Indicator -->
          <v-card class="px-4 py-2" variant="tonal" :color="alertStatusColor">
            <div class="d-flex align-center">
              <v-avatar size="8" :color="alertStatusColor" class="me-2">
                <div class="pulse-dot" v-if="hasActiveAlerts"></div>
              </v-avatar>
              <span class="text-body-2 font-weight-medium">
                {{ alertStatusText }}
              </span>
            </div>
          </v-card>

          <!-- Quick Actions -->
          <v-menu>
            <template v-slot:activator="{ props }">
              <v-btn v-bind="props" icon="mdi-dots-vertical" variant="text" />
            </template>
            <v-list>
              <v-list-item @click="acknowledgeAll" prepend-icon="mdi-check-all" :disabled="!hasActiveAlerts">
                <v-list-item-title>Acknowledge All</v-list-item-title>
              </v-list-item>
              <v-list-item @click="exportAlerts" prepend-icon="mdi-download">
                <v-list-item-title>Export Alerts</v-list-item-title>
              </v-list-item>
              <v-list-item @click="createCustomAlert" prepend-icon="mdi-plus">
                <v-list-item-title>Create Custom Alert</v-list-item-title>
              </v-list-item>
            </v-list>
          </v-menu>
        </div>
      </div>
    </div>

    <!-- Alert Summary Dashboard -->
    <v-row class="mb-6">
      <v-col cols="12" md="3" sm="6">
        <v-card class="summary-card" color="error" variant="tonal">
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold text-error">
                  {{ criticalAlerts.length }}
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  Critical Alerts
                </div>
                <div class="text-caption text-medium-emphasis mt-1">
                  Require immediate attention
                </div>
              </div>
              <div class="summary-icon">
                <v-icon icon="mdi-alert-circle" size="48" color="error" />
                <div class="pulse-ring error" v-if="criticalAlerts.length > 0"></div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="summary-card" color="warning" variant="tonal">
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold text-warning">
                  {{ warningAlerts.length }}
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  Warning Alerts
                </div>
                <div class="text-caption text-medium-emphasis mt-1">
                  Need monitoring
                </div>
              </div>
              <div class="summary-icon">
                <v-icon icon="mdi-alert" size="48" color="warning" />
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="summary-card" color="info" variant="tonal">
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold text-info">
                  {{ acknowledgedAlerts.length }}
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  Acknowledged
                </div>
                <div class="text-caption text-medium-emphasis mt-1">
                  Being addressed
                </div>
              </div>
              <div class="summary-icon">
                <v-icon icon="mdi-check-circle" size="48" color="info" />
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="summary-card" color="success" variant="tonal">
          <v-card-text class="pa-6">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-h3 font-weight-bold text-success">
                  {{ resolvedToday.length }}
                </div>
                <div class="text-subtitle-1 font-weight-medium">
                  Resolved Today
                </div>
                <div class="text-caption text-medium-emphasis mt-1">
                  Successfully handled
                </div>
              </div>
              <div class="summary-icon">
                <v-icon icon="mdi-check-all" size="48" color="success" />
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Enhanced Filters and Controls -->
    <v-card class="mb-6 filter-card" variant="outlined">
      <v-card-text>
        <v-row align="center">
          <v-col cols="12" md="3">
            <v-text-field
              v-model="searchQuery"
              density="compact"
              hide-details
              placeholder="Search alerts..."
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-select
              v-model="selectedSeverity"
              density="compact"
              hide-details
              :items="severityOptions"
              label="Severity"
              multiple
              chips
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-select
              v-model="selectedStatus"
              density="compact"
              hide-details
              :items="statusOptions"
              label="Status"
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-select
              v-model="selectedDevice"
              density="compact"
              hide-details
              :items="deviceOptions"
              label="Device"
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-select
              v-model="selectedTimeFilter"
              density="compact"
              hide-details
              :items="timeFilterOptions"
              label="Time Range"
              variant="outlined"
              clearable
            />
          </v-col>

          <v-col cols="12" md="1">
            <div class="d-flex align-center ga-1">
              <v-btn
                icon="mdi-filter-off"
                variant="outlined"
                density="compact"
                @click="clearAllFilters"
                :disabled="!hasActiveFilters"
              />
              <v-btn
                icon="mdi-refresh"
                variant="outlined"
                density="compact"
                :loading="loading"
                @click="refreshAlerts"
              />
            </div>
          </v-col>
        </v-row>

        <!-- Advanced Filters Toggle -->
        <v-expand-transition>
          <div v-if="showAdvancedFilters" class="mt-4">
            <v-divider class="mb-4" />
            <v-row>
              <v-col cols="12" md="4">
                <v-select
                  v-model="selectedMetric"
                  density="compact"
                  hide-details
                  :items="metricOptions"
                  label="Metric Type"
                  variant="outlined"
                  clearable
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-range-slider
                  v-model="valueRange"
                  density="compact"
                  hide-details
                  label="Value Range"
                  :min="0"
                  :max="1000"
                  step="10"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-select
                  v-model="sortBy"
                  density="compact"
                  hide-details
                  :items="sortOptions"
                  label="Sort By"
                  variant="outlined"
                />
              </v-col>
            </v-row>
          </div>
        </v-expand-transition>

        <v-row class="mt-2">
          <v-col>
            <v-btn
              variant="text"
              size="small"
              @click="showAdvancedFilters = !showAdvancedFilters"
            >
              {{ showAdvancedFilters ? 'Hide' : 'Show' }} Advanced Filters
              <v-icon :icon="showAdvancedFilters ? 'mdi-chevron-up' : 'mdi-chevron-down'" end />
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Alert Timeline View -->
    <v-card class="mb-6 timeline-card" variant="elevated">
      <v-card-title class="d-flex align-center justify-space-between">
        <span>Alert Timeline</span>
        <v-btn-toggle v-model="timelineView" mandatory variant="outlined" density="compact">
          <v-btn value="hourly" size="small">Hourly</v-btn>
          <v-btn value="daily" size="small">Daily</v-btn>
          <v-btn value="weekly" size="small">Weekly</v-btn>
        </v-btn-toggle>
      </v-card-title>
      <v-card-text>
        <div class="timeline-chart" style="height: 200px;">
          <!-- Timeline visualization would go here -->
          <div class="d-flex align-center justify-center h-100 text-medium-emphasis">
            <v-icon icon="mdi-chart-timeline" size="64" class="me-4" />
            <div>
              <div class="text-h6">Alert Timeline</div>
              <div class="text-body-2">Visual representation of alert patterns over time</div>
            </div>
          </div>
        </div>
      </v-card-text>
    </v-card>

    <!-- Enhanced Alerts List -->
    <v-card class="alerts-list-card" variant="elevated">
      <v-card-title class="d-flex align-center justify-space-between">
        <span>Alerts ({{ filteredAlerts.length }})</span>

        <div class="d-flex align-center ga-2">
          <!-- Bulk Actions -->
          <v-menu v-if="selectedAlerts.length > 0">
            <template v-slot:activator="{ props }">
              <v-btn v-bind="props" color="primary" variant="outlined">
                Bulk Actions ({{ selectedAlerts.length }})
                <v-icon icon="mdi-chevron-down" end />
              </v-btn>
            </template>
            <v-list>
              <v-list-item @click="bulkAcknowledge" :disabled="!canBulkAcknowledge">
                <v-list-item-title>Acknowledge Selected</v-list-item-title>
              </v-list-item>
              <v-list-item @click="bulkMute">
                <v-list-item-title>Mute Selected</v-list-item-title>
              </v-list-item>
              <v-list-item @click="bulkExport">
                <v-list-item-title>Export Selected</v-list-item-title>
              </v-list-item>
            </v-list>
          </v-menu>

          <!-- Select All Toggle -->
          <v-btn
            icon="mdi-select-all"
            variant="outlined"
            density="compact"
            @click="toggleSelectAll"
            :color="selectedAlerts.length > 0 ? 'primary' : 'default'"
          />

          <!-- View Options -->
          <v-btn-toggle v-model="alertViewMode" mandatory variant="outlined" density="compact">
            <v-btn value="list" icon="mdi-view-list" />
            <v-btn value="cards" icon="mdi-view-grid" />
          </v-btn-toggle>
        </div>
      </v-card-title>

      <v-card-text class="pa-0">
        <!-- List View -->
        <template v-if="alertViewMode === 'list'">
          <v-list v-if="filteredAlerts.length > 0" class="alert-list">
            <v-list-item
              v-for="alert in paginatedAlerts"
              :key="alert.id"
              class="alert-list-item"
              :class="{
                'alert-critical': alert.severity === 'critical',
                'alert-warning': alert.severity === 'warning',
                'alert-acknowledged': alert.status === 'acknowledged'
              }"
            >
              <template #prepend>
                <v-checkbox
                  v-model="selectedAlerts"
                  :value="alert.id"
                  density="compact"
                  hide-details
                  @click.stop
                />
              </template>

              <template #prepend>
                <v-avatar
                  size="40"
                  :color="getSeverityColor(alert.severity)"
                  variant="flat"
                  class="me-3"
                >
                  <v-icon :icon="getSeverityIcon(alert.severity)" color="white" />
                </v-avatar>
              </template>

              <div class="alert-content flex-grow-1">
                <div class="d-flex align-center justify-space-between mb-2">
                  <div class="alert-header">
                    <div class="alert-device text-h6 font-weight-bold">
                      {{ alert.deviceName }}
                    </div>
                    <div class="alert-timestamp text-caption text-medium-emphasis">
                      {{ formatDateTime(alert.timestamp) }}
                    </div>
                  </div>

                  <div class="alert-badges">
                    <v-chip
                      size="small"
                      :color="getSeverityColor(alert.severity)"
                      variant="flat"
                      class="me-2"
                    >
                      {{ alert.severity }}
                    </v-chip>
                    <v-chip
                      size="small"
                      :color="getStatusColor(alert.status)"
                      variant="outlined"
                    >
                      {{ alert.status }}
                    </v-chip>
                  </div>
                </div>

                <div class="alert-message text-body-2 mb-2">
                  {{ alert.message }}
                </div>

                <div class="alert-details d-flex align-center justify-space-between">
                  <div class="alert-metrics">
                    <v-chip size="x-small" variant="text" color="primary">
                      {{ alert.metric }}: {{ alert.value }}
                      <span class="text-medium-emphasis ml-1">(threshold: {{ alert.threshold }})</span>
                    </v-chip>
                  </div>

                  <div class="alert-actions">
                    <v-btn
                      v-if="alert.status === 'active'"
                      icon="mdi-check"
                      size="small"
                      variant="text"
                      color="success"
                      @click="acknowledgeAlert(alert.id)"
                    >
                      <v-icon icon="mdi-check" />
                      <v-tooltip activator="parent">Acknowledge</v-tooltip>
                    </v-btn>

                    <v-btn
                      icon="mdi-eye"
                      size="small"
                      variant="text"
                      @click="showAlertDetails(alert)"
                    >
                      <v-icon icon="mdi-eye" />
                      <v-tooltip activator="parent">View Details</v-tooltip>
                    </v-btn>

                    <v-btn
                      icon="mdi-bell-off"
                      size="small"
                      variant="text"
                      @click="muteAlert(alert.id)"
                    >
                      <v-icon icon="mdi-bell-off" />
                      <v-tooltip activator="parent">Mute</v-tooltip>
                    </v-btn>
                  </div>
                </div>
              </div>
            </v-list-item>
          </v-list>

          <div v-else class="empty-state pa-8 text-center">
            <v-icon icon="mdi-check-circle" color="success" size="64" class="mb-4" />
            <div class="text-h6 mb-2">No alerts found</div>
            <div class="text-body-2 text-medium-emphasis">
              {{ hasActiveFilters ? 'No alerts match your current filters' : 'All systems are running normally' }}
            </div>
            <v-btn
              v-if="hasActiveFilters"
              color="primary"
              variant="outlined"
              class="mt-4"
              @click="clearAllFilters"
            >
              Clear Filters
            </v-btn>
          </div>
        </template>

        <!-- Card View -->
        <template v-if="alertViewMode === 'cards'">
          <div class="alert-cards pa-4">
            <v-row>
              <v-col
                v-for="alert in paginatedAlerts"
                :key="alert.id"
                cols="12"
                md="6"
                lg="4"
              >
                <v-card
                  class="alert-card"
                  :class="{
                    'alert-critical': alert.severity === 'critical',
                    'alert-warning': alert.severity === 'warning'
                  }"
                  variant="outlined"
                >
                  <v-card-text class="pa-4">
                    <div class="d-flex align-center justify-space-between mb-3">
                      <v-checkbox
                        v-model="selectedAlerts"
                        :value="alert.id"
                        density="compact"
                        hide-details
                      />
                      <v-chip
                        size="small"
                        :color="getSeverityColor(alert.severity)"
                        variant="flat"
                      >
                        {{ alert.severity }}
                      </v-chip>
                    </div>

                    <div class="alert-device text-h6 font-weight-bold mb-2">
                      {{ alert.deviceName }}
                    </div>

                    <div class="alert-message text-body-2 mb-3">
                      {{ alert.message }}
                    </div>

                    <div class="alert-metrics mb-3">
                      <v-chip size="small" variant="text" color="primary">
                        {{ alert.metric }}: {{ alert.value }}
                      </v-chip>
                    </div>

                    <div class="alert-timestamp text-caption text-medium-emphasis mb-3">
                      {{ getRelativeTime(alert.timestamp) }}
                    </div>

                    <div class="alert-actions d-flex justify-end ga-1">
                      <v-btn
                        v-if="alert.status === 'active'"
                        icon="mdi-check"
                        size="small"
                        variant="outlined"
                        color="success"
                        @click="acknowledgeAlert(alert.id)"
                      />
                      <v-btn
                        icon="mdi-eye"
                        size="small"
                        variant="outlined"
                        @click="showAlertDetails(alert)"
                      />
                      <v-btn
                        icon="mdi-bell-off"
                        size="small"
                        variant="outlined"
                        @click="muteAlert(alert.id)"
                      />
                    </div>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>
          </div>
        </template>

        <!-- Pagination -->
        <v-divider v-if="filteredAlerts.length > 0" />
        <div v-if="filteredAlerts.length > 0" class="pa-4">
          <v-pagination
            v-model="currentPage"
            :length="totalPages"
            :total-visible="7"
            class="justify-center"
          />
        </div>
      </v-card-text>
    </v-card>

    <!-- Alert Details Dialog -->
    <v-dialog v-model="detailsDialog" max-width="700px" scrollable>
      <v-card v-if="selectedAlert">
        <v-card-title class="d-flex align-center">
          <v-avatar
            size="48"
            :color="getSeverityColor(selectedAlert.severity)"
            variant="flat"
            class="me-3"
          >
            <v-icon :icon="getSeverityIcon(selectedAlert.severity)" color="white" />
          </v-avatar>
          <div>
            <div class="text-h6">{{ selectedAlert.deviceName }}</div>
            <div class="text-caption text-medium-emphasis">Alert ID: {{ selectedAlert.id }}</div>
          </div>
          <v-spacer />
          <v-btn icon="mdi-close" variant="text" @click="detailsDialog = false" />
        </v-card-title>

        <v-card-text>
          <v-row>
            <v-col cols="12">
              <h4 class="text-h6 mb-3">Alert Information</h4>
              <v-list>
                <v-list-item>
                  <v-list-item-title>Severity</v-list-item-title>
                  <template #append>
                    <v-chip :color="getSeverityColor(selectedAlert.severity)" size="small">
                      {{ selectedAlert.severity }}
                    </v-chip>
                  </template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Status</v-list-item-title>
                  <template #append>
                    <v-chip :color="getStatusColor(selectedAlert.status)" size="small" variant="outlined">
                      {{ selectedAlert.status }}
                    </v-chip>
                  </template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Message</v-list-item-title>
                  <template #append>{{ selectedAlert.message }}</template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Metric</v-list-item-title>
                  <template #append>{{ selectedAlert.metric }}</template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Value</v-list-item-title>
                  <template #append>{{ selectedAlert.value }}</template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Threshold</v-list-item-title>
                  <template #append>{{ selectedAlert.threshold }}</template>
                </v-list-item>
                <v-list-item>
                  <v-list-item-title>Timestamp</v-list-item-title>
                  <template #append>{{ formatDateTime(selectedAlert.timestamp) }}</template>
                </v-list-item>
              </v-list>
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions>
          <v-btn
            v-if="selectedAlert.status === 'active'"
            color="success"
            prepend-icon="mdi-check"
            @click="acknowledgeAlert(selectedAlert.id)"
          >
            Acknowledge
          </v-btn>
          <v-btn
            color="warning"
            prepend-icon="mdi-bell-off"
            @click="muteAlert(selectedAlert.id)"
          >
            Mute
          </v-btn>
          <v-spacer />
          <v-btn variant="text" @click="detailsDialog = false">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { useAppStore } from '~/stores/app'
import type { Alert } from '~/stores/app'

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
const currentPage = ref(1)
const itemsPerPage = 25
const detailsDialog = ref(false)
const selectedAlert = ref<Alert | null>(null)
const alertViewMode = ref('list')
const timelineView = ref('daily')

// Options for filters
const severityOptions = [
  { title: 'Critical', value: 'critical' },
  { title: 'Warning', value: 'warning' },
  { title: 'Error', value: 'error' },
  { title: 'Info', value: 'info' }
]

const statusOptions = [
  { title: 'Active', value: 'active' },
  { title: 'Acknowledged', value: 'acknowledged' },
  { title: 'Resolved', value: 'resolved' }
]

const deviceOptions = computed(() => {
  return appStore.devices.map(device => ({
    title: device.name,
    value: device.id
  }))
})

const timeFilterOptions = [
  { title: 'Last hour', value: '1h' },
  { title: 'Last 6 hours', value: '6h' },
  { title: 'Last 24 hours', value: '24h' },
  { title: 'Last week', value: '7d' },
  { title: 'Last month', value: '30d' }
]

const metricOptions = [
  { title: 'PM2.5', value: 'pm25' },
  { title: 'PM10', value: 'pm10' },
  { title: 'CO2', value: 'co2' },
  { title: 'Temperature', value: 'temperature' },
  { title: 'Humidity', value: 'humidity' },
  { title: 'AQI', value: 'aqi' }
]

const sortOptions = [
  { title: 'Timestamp', value: 'timestamp' },
  { title: 'Severity', value: 'severity' },
  { title: 'Device', value: 'deviceName' },
  { title: 'Status', value: 'status' }
]

// Computed properties
const criticalAlerts = computed(() =>
  appStore.alerts.filter(alert => alert.severity === 'critical' && alert.status === 'active')
)

const warningAlerts = computed(() =>
  appStore.alerts.filter(alert => alert.severity === 'warning' && alert.status === 'active')
)

const acknowledgedAlerts = computed(() =>
  appStore.alerts.filter(alert => alert.status === 'acknowledged')
)

const resolvedToday = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return appStore.alerts.filter(alert =>
    alert.status === 'resolved' && new Date(alert.timestamp) >= today
  )
})

const hasActiveAlerts = computed(() =>
  appStore.alerts.some(alert => alert.status === 'active')
)

const alertStatusColor = computed(() =>
  hasActiveAlerts.value ? 'error' : 'success'
)

const alertStatusText = computed(() =>
  hasActiveAlerts.value ? `${appStore.activeAlerts.length} Active Alerts` : 'All Clear'
)

const hasActiveFilters = computed(() =>
  searchQuery.value ||
  selectedSeverity.value.length > 0 ||
  selectedStatus.value ||
  selectedDevice.value ||
  selectedTimeFilter.value ||
  selectedMetric.value ||
  valueRange.value[0] > 0 ||
  valueRange.value[1] < 1000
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
    const timeRangeMs = {
      '1h': 60 * 60 * 1000,
      '6h': 6 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000
    }[selectedTimeFilter.value] || 24 * 60 * 60 * 1000

    const cutoff = new Date(now.getTime() - timeRangeMs)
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
    let aVal, bVal

    switch (sortBy.value) {
      case 'timestamp':
        aVal = new Date(a.timestamp).getTime()
        bVal = new Date(b.timestamp).getTime()
        break
      case 'severity':
        const severityOrder = { critical: 4, error: 3, warning: 2, info: 1 }
        aVal = severityOrder[a.severity as keyof typeof severityOrder]
        bVal = severityOrder[b.severity as keyof typeof severityOrder]
        break
      case 'deviceName':
        aVal = a.deviceName.toLowerCase()
        bVal = b.deviceName.toLowerCase()
        break
      case 'status':
        aVal = a.status
        bVal = b.status
        break
      default:
        aVal = a.timestamp
        bVal = b.timestamp
    }

    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDesc.value ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal)
    }

    return sortDesc.value ? (bVal as number) - (aVal as number) : (aVal as number) - (bVal as number)
  })

  return alerts
})

const totalPages = computed(() => Math.ceil(filteredAlerts.value.length / itemsPerPage))

const paginatedAlerts = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  const end = start + itemsPerPage
  return filteredAlerts.value.slice(start, end)
})

const canBulkAcknowledge = computed(() => {
  return selectedAlerts.value.some(alertId => {
    const alert = appStore.alerts.find(a => a.id === alertId)
    return alert && alert.status === 'active'
  })
})

// Methods
const refreshAlerts = async () => {
  loading.value = true
  try {
    console.log('Refreshing alerts...')
    // Refresh logic would go here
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
    await appStore.acknowledgeAlert(alert.id)
  }
}

const muteAlert = (alertId: string) => {
  console.log('Mute alert:', alertId)
  // Implement mute functionality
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
  console.log('Exporting alerts...', filteredAlerts.value)
  // Implement export functionality
}

const createCustomAlert = () => {
  console.log('Create custom alert')
  // Implement custom alert creation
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
      await appStore.acknowledgeAlert(alertId)
    }
  }
  selectedAlerts.value = []
}

const bulkMute = () => {
  console.log('Muting alerts:', selectedAlerts.value)
  selectedAlerts.value = []
}

const bulkExport = () => {
  console.log('Exporting selected alerts:', selectedAlerts.value)
  selectedAlerts.value = []
}

const getSeverityColor = (severity: string) => {
  const colors = {
    critical: 'error',
    warning: 'warning',
    error: 'error',
    info: 'info'
  }
  return colors[severity as keyof typeof colors] || 'grey'
}

const getSeverityIcon = (severity: string) => {
  const icons = {
    critical: 'mdi-alert-circle',
    warning: 'mdi-alert',
    error: 'mdi-close-circle',
    info: 'mdi-information'
  }
  return icons[severity as keyof typeof icons] || 'mdi-alert'
}

const getStatusColor = (status: string) => {
  const colors = {
    active: 'error',
    acknowledged: 'warning',
    resolved: 'success'
  }
  return colors[status as keyof typeof colors] || 'grey'
}

const formatDateTime = (timestamp: string) => {
  return new Date(timestamp).toLocaleString()
}

const getRelativeTime = (timestamp: string) => {
  const now = new Date()
  const time = new Date(timestamp)
  const diffMs = now.getTime() - time.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  return `${Math.floor(diffHours / 24)}d ago`
}

onMounted(() => {
  refreshAlerts()
})
</script>

<style scoped>
.enhanced-alerts-page {
  padding: var(--grid-spacing);
  max-width: 1600px;
  margin: 0 auto;
}

.page-header {
  background: var(--gradient-primary);
  border-radius: var(--border-radius-xxl);
  padding: 32px;
  border: 1px solid rgba(var(--v-border-color), 0.2);
  box-shadow: var(--shadow-lg);
}

.text-gradient {
  background: linear-gradient(135deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-secondary)));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.pulse-dot {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: currentColor;
  animation: pulse-glow 2s infinite;
}

.summary-card {
  transition: var(--transition-default);
  border-radius: var(--border-radius-lg);
  position: relative;
  overflow: hidden;
}

.summary-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}

.summary-icon {
  position: relative;
}

.pulse-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 60px;
  border-radius: 50%;
  animation: pulse-ring 2s infinite;
}

.pulse-ring.error {
  border: 2px solid rgb(var(--v-theme-error));
}

@keyframes pulse-ring {
  0% {
    transform: translate(-50%, -50%) scale(0.8);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.4);
    opacity: 0;
  }
}

@keyframes pulse-glow {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.2);
  }
}

.filter-card {
  border-radius: var(--border-radius-lg);
  backdrop-filter: var(--backdrop-blur);
}

.timeline-card {
  border-radius: var(--border-radius-lg);
}

.timeline-chart {
  background: rgba(var(--v-theme-surface), 0.3);
  border-radius: var(--border-radius-md);
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

.alerts-list-card {
  border-radius: var(--border-radius-lg);
}

.alert-list-item {
  border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
  transition: var(--transition-fast);
  padding: 16px;
  margin: 0 16px;
  border-radius: var(--border-radius-md);
}

.alert-list-item:hover {
  background: rgba(var(--v-theme-surface), 0.5);
  transform: translateX(4px);
}

.alert-list-item:last-child {
  border-bottom: none;
}

.alert-list-item.alert-critical {
  border-left: 4px solid rgb(var(--v-theme-error));
  background: rgba(var(--v-theme-error), 0.05);
}

.alert-list-item.alert-warning {
  border-left: 4px solid rgb(var(--v-theme-warning));
  background: rgba(var(--v-theme-warning), 0.05);
}

.alert-list-item.alert-acknowledged {
  opacity: 0.7;
}

.alert-content {
  min-width: 0;
}

.alert-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.alert-device {
  color: rgb(var(--v-theme-on-surface));
}

.alert-message {
  color: rgb(var(--v-theme-on-surface-variant));
  line-height: 1.4;
}

.alert-badges {
  display: flex;
  align-items: center;
  gap: 8px;
}

.alert-details {
  margin-top: 8px;
}

.alert-metrics {
  display: flex;
  align-items: center;
  gap: 8px;
}

.alert-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.alert-card {
  transition: var(--transition-default);
  border-radius: var(--border-radius-md);
}

.alert-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.alert-card.alert-critical {
  border-color: rgb(var(--v-theme-error));
  background: rgba(var(--v-theme-error), 0.05);
}

.alert-card.alert-warning {
  border-color: rgb(var(--v-theme-warning));
  background: rgba(var(--v-theme-warning), 0.05);
}

.empty-state {
  background: rgba(var(--v-theme-surface), 0.3);
  border-radius: var(--border-radius-md);
  border: 1px solid rgba(var(--v-border-color), 0.1);
}

/* Responsive design */
@media (max-width: 768px) {
  .enhanced-alerts-page {
    padding: 16px;
  }

  .page-header {
    padding: 24px;
  }

  .alert-list-item {
    margin: 0 8px;
    padding: 12px;
  }

  .alert-header {
    align-items: flex-start;
  }

  .alert-badges {
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
  }

  .alert-details {
    flex-direction: column;
    gap: 8px;
  }
}
</style>
