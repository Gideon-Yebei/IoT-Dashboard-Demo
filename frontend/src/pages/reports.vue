<template>
  <div class="reports-page">
    <!-- Page Header -->
    <div class="page-header mb-6">
      <div class="d-flex align-center justify-space-between">
        <div>
          <h1 class="text-h4 font-weight-bold mb-2">Reports & Documentation</h1>
          <p class="text-subtitle-1 text-medium-emphasis">
            Generate, schedule, and manage comprehensive IoT monitoring reports
          </p>
        </div>

        <div class="d-flex align-center ga-3">
          <v-btn
            prepend-icon="mdi-plus"
            color="primary"
            @click="showCreateDialog = true"
          >
            Create Report
          </v-btn>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <v-row class="mb-6">
      <v-col cols="12" sm="6" md="3">
        <v-card class="quick-action-card" color="primary" variant="tonal" @click="generateDailyReport">
          <v-card-text class="text-center pa-6">
            <v-icon icon="mdi-file-document" size="40" class="mb-3"></v-icon>
            <div class="text-h6 font-weight-bold mb-1">Daily Report</div>
            <div class="text-subtitle-2">Generate today's summary</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="quick-action-card" color="success" variant="tonal" @click="generateWeeklyReport">
          <v-card-text class="text-center pa-6">
            <v-icon icon="mdi-calendar-week" size="40" class="mb-3"></v-icon>
            <div class="text-h6 font-weight-bold mb-1">Weekly Report</div>
            <div class="text-subtitle-2">Generate weekly summary</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="quick-action-card" color="warning" variant="tonal" @click="generateCustomReport">
          <v-card-text class="text-center pa-6">
            <v-icon icon="mdi-cog" size="40" class="mb-3"></v-icon>
            <div class="text-h6 font-weight-bold mb-1">Custom Report</div>
            <div class="text-subtitle-2">Configure parameters</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="quick-action-card" color="info" variant="tonal" @click="scheduleReport">
          <v-card-text class="text-center pa-6">
            <v-icon icon="mdi-clock-outline" size="40" class="mb-3"></v-icon>
            <div class="text-h6 font-weight-bold mb-1">Schedule Report</div>
            <div class="text-subtitle-2">Automate generation</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Reports List and Filters -->
    <v-card class="mb-6" variant="outlined">
      <v-card-text>
        <v-row align="center">
          <v-col cols="12" md="4">
            <v-text-field
              v-model="searchQuery"
              label="Search reports..."
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              density="compact"
              clearable
              hide-details
            ></v-text-field>
          </v-col>

          <v-col cols="12" md="3">
            <v-select
              v-model="selectedType"
              :items="reportTypes"
              label="Report Type"
              variant="outlined"
              density="compact"
              clearable
              hide-details
            ></v-select>
          </v-col>

          <v-col cols="12" md="3">
            <v-select
              v-model="selectedStatus"
              :items="statusOptions"
              label="Status"
              variant="outlined"
              density="compact"
              clearable
              hide-details
            ></v-select>
          </v-col>

          <v-col cols="12" md="2">
            <v-btn
              prepend-icon="mdi-refresh"
              variant="outlined"
              block
              @click="loadReports"
              :loading="loading"
            >
              Refresh
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Reports Table -->
    <v-card variant="elevated" elevation="2">
      <v-card-title class="d-flex align-center justify-space-between">
        <span>Generated Reports</span>
        <v-chip color="primary" variant="tonal">
          {{ filteredReports.length }} reports
        </v-chip>
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="filteredReports"
        :loading="loading"
        item-value="id"
        class="elevation-0"
      >
        <template v-slot:item.type="{ item }">
          <v-chip :color="getTypeColor(item.type)" size="small" variant="tonal">
            {{ item.type }}
          </v-chip>
        </template>

        <template v-slot:item.status="{ item }">
          <v-chip :color="getStatusColor(item.status)" size="small">
            <v-icon :icon="getStatusIcon(item.status)" start size="16"></v-icon>
            {{ item.status }}
          </v-chip>
        </template>

        <template v-slot:item.createdAt="{ item }">
          {{ formatDateTime(item.createdAt) }}
        </template>

        <template v-slot:item.size="{ item }">
          {{ formatFileSize(item.size) }}
        </template>

        <template v-slot:item.actions="{ item }">
          <div class="d-flex ga-2">
            <v-btn
              icon="mdi-eye"
              size="small"
              variant="text"
              @click="previewReport(item)"
            >
              <v-icon icon="mdi-eye"></v-icon>
              <v-tooltip activator="parent">Preview</v-tooltip>
            </v-btn>

            <v-btn
              icon="mdi-download"
              size="small"
              variant="text"
              @click="downloadReport(item)"
            >
              <v-icon icon="mdi-download"></v-icon>
              <v-tooltip activator="parent">Download</v-tooltip>
            </v-btn>

            <v-btn
              icon="mdi-share"
              size="small"
              variant="text"
              @click="shareReport(item)"
            >
              <v-icon icon="mdi-share"></v-icon>
              <v-tooltip activator="parent">Share</v-tooltip>
            </v-btn>

            <v-btn
              icon="mdi-delete"
              size="small"
              variant="text"
              color="error"
              @click="deleteReport(item)"
            >
              <v-icon icon="mdi-delete"></v-icon>
              <v-tooltip activator="parent">Delete</v-tooltip>
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- Create Report Dialog -->
    <v-dialog v-model="showCreateDialog" max-width="600" persistent>
      <v-card>
        <v-card-title class="d-flex align-center justify-space-between">
          <span>Create New Report</span>
          <v-btn icon="mdi-close" variant="text" @click="showCreateDialog = false"></v-btn>
        </v-card-title>

        <v-divider></v-divider>

        <v-card-text class="pa-6">
          <v-form ref="createForm" v-model="formValid">
            <v-row>
              <v-col cols="12">
                <v-text-field
                  v-model="newReport.name"
                  label="Report Name"
                  variant="outlined"
                  :rules="[v => !!v || 'Name is required']"
                  required
                ></v-text-field>
              </v-col>

              <v-col cols="12" md="6">
                <v-select
                  v-model="newReport.type"
                  :items="reportTypes"
                  label="Report Type"
                  variant="outlined"
                  :rules="[v => !!v || 'Type is required']"
                  required
                ></v-select>
              </v-col>

              <v-col cols="12" md="6">
                <v-select
                  v-model="newReport.format"
                  :items="formatOptions"
                  label="Format"
                  variant="outlined"
                  :rules="[v => !!v || 'Format is required']"
                  required
                ></v-select>
              </v-col>

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="newReport.startDate"
                  label="Start Date"
                  type="date"
                  variant="outlined"
                  :rules="[v => !!v || 'Start date is required']"
                  required
                ></v-text-field>
              </v-col>

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="newReport.endDate"
                  label="End Date"
                  type="date"
                  variant="outlined"
                  :rules="[v => !!v || 'End date is required']"
                  required
                ></v-text-field>
              </v-col>

              <v-col cols="12">
                <v-select
                  v-model="newReport.devices"
                  :items="deviceOptions"
                  label="Devices to Include"
                  variant="outlined"
                  multiple
                  chips
                  closable-chips
                ></v-select>
              </v-col>

              <v-col cols="12">
                <v-select
                  v-model="newReport.metrics"
                  :items="metricsOptions"
                  label="Metrics to Include"
                  variant="outlined"
                  multiple
                  chips
                  closable-chips
                ></v-select>
              </v-col>

              <v-col cols="12">
                <v-textarea
                  v-model="newReport.description"
                  label="Description (Optional)"
                  variant="outlined"
                  rows="3"
                ></v-textarea>
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>

        <v-divider></v-divider>

        <v-card-actions class="pa-6">
          <v-spacer></v-spacer>
          <v-btn
            variant="text"
            @click="showCreateDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            :disabled="!formValid"
            :loading="creating"
            @click="createReport"
          >
            Create Report
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Preview Dialog -->
    <v-dialog v-model="showPreviewDialog" max-width="900">
      <v-card v-if="selectedReport">
        <v-card-title class="d-flex align-center justify-space-between">
          <span>{{ selectedReport.name }}</span>
          <v-btn icon="mdi-close" variant="text" @click="showPreviewDialog = false"></v-btn>
        </v-card-title>

        <v-divider></v-divider>

        <v-card-text class="pa-6">
          <div class="report-preview">
            <div class="text-h6 mb-4">Report Summary</div>
            <v-row>
              <v-col cols="12" md="6">
                <v-list density="compact">
                  <v-list-item>
                    <v-list-item-title>Type</v-list-item-title>
                    <v-list-item-subtitle>{{ selectedReport.type }}</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <v-list-item-title>Created</v-list-item-title>
                    <v-list-item-subtitle>{{ formatDateTime(selectedReport.createdAt) }}</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <v-list-item-title>Status</v-list-item-title>
                    <template v-slot:subtitle>
                      <v-chip :color="getStatusColor(selectedReport.status)" size="small">
                        {{ selectedReport.status }}
                      </v-chip>
                    </template>
                  </v-list-item>
                </v-list>
              </v-col>
              <v-col cols="12" md="6">
                <v-list density="compact">
                  <v-list-item>
                    <v-list-item-title>Size</v-list-item-title>
                    <v-list-item-subtitle>{{ formatFileSize(selectedReport.size) }}</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <v-list-item-title>Devices</v-list-item-title>
                    <v-list-item-subtitle>{{ selectedReport.devices.length }} devices</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item>
                    <v-list-item-title>Period</v-list-item-title>
                    <v-list-item-subtitle>{{ selectedReport.period }}</v-list-item-subtitle>
                  </v-list-item>
                </v-list>
              </v-col>
            </v-row>
          </div>
        </v-card-text>

        <v-divider></v-divider>

        <v-card-actions class="pa-6">
          <v-spacer></v-spacer>
          <v-btn
            variant="outlined"
            prepend-icon="mdi-download"
            @click="downloadReport(selectedReport)"
          >
            Download
          </v-btn>
          <v-btn
            color="primary"
            prepend-icon="mdi-share"
            @click="shareReport(selectedReport)"
          >
            Share
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { useAppStore } from '~/stores/app'
import { formatDateTime } from '~/utils'

const appStore = useAppStore()

// Reactive data
const loading = ref(false)
const creating = ref(false)
const formValid = ref(false)
const searchQuery = ref('')
const selectedType = ref('')
const selectedStatus = ref('')
const showCreateDialog = ref(false)
const showPreviewDialog = ref(false)
const selectedReport = ref<any>(null)

// Form data
const newReport = ref({
  name: '',
  type: '',
  format: 'PDF',
  startDate: '',
  endDate: '',
  devices: [],
  metrics: [],
  description: ''
})

// Options
const reportTypes = [
  { title: 'Daily Summary', value: 'daily' },
  { title: 'Weekly Summary', value: 'weekly' },
  { title: 'Monthly Summary', value: 'monthly' },
  { title: 'Alert Summary', value: 'alerts' },
  { title: 'Device Performance', value: 'performance' },
  { title: 'Air Quality Analysis', value: 'air-quality' },
  { title: 'Custom Report', value: 'custom' }
]

const statusOptions = [
  { title: 'Generated', value: 'generated' },
  { title: 'Generating', value: 'generating' },
  { title: 'Failed', value: 'failed' },
  { title: 'Scheduled', value: 'scheduled' }
]

const formatOptions = [
  { title: 'PDF', value: 'pdf' },
  { title: 'Excel', value: 'xlsx' },
  { title: 'CSV', value: 'csv' },
  { title: 'JSON', value: 'json' }
]

const deviceOptions = computed(() =>
  appStore.devices.map(device => ({
    title: device.name,
    value: device.id
  }))
)

const metricsOptions = [
  { title: 'Air Quality Index (AQI)', value: 'aqi' },
  { title: 'PM2.5', value: 'pm25' },
  { title: 'PM10', value: 'pm10' },
  { title: 'CO2', value: 'co2' },
  { title: 'Temperature', value: 'temperature' },
  { title: 'Humidity', value: 'humidity' },
  { title: 'Pressure', value: 'pressure' }
]

// Sample reports data
const reports = ref([
  {
    id: '1',
    name: 'Daily Air Quality Summary - Dec 23',
    type: 'daily',
    status: 'generated',
    createdAt: new Date().toISOString(),
    size: 2048000,
    period: 'Dec 23, 2024',
    devices: ['AIR_001', 'AIR_002'],
    format: 'PDF'
  },
  {
    id: '2',
    name: 'Weekly Performance Report',
    type: 'weekly',
    status: 'generating',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    size: 5120000,
    period: 'Dec 16-23, 2024',
    devices: ['AIR_001', 'AIR_002', 'AIR_003'],
    format: 'Excel'
  },
  {
    id: '3',
    name: 'Alert Analysis Report',
    type: 'alerts',
    status: 'generated',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    size: 1024000,
    period: 'Dec 1-23, 2024',
    devices: ['AIR_001', 'AIR_002', 'AIR_003', 'AIR_004'],
    format: 'PDF'
  },
  {
    id: '4',
    name: 'Device Performance Analysis',
    type: 'performance',
    status: 'failed',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    size: 0,
    period: 'Dec 20-23, 2024',
    devices: ['AIR_004'],
    format: 'CSV'
  }
])

// Table headers
const headers = [
  { title: 'Report Name', key: 'name', sortable: true },
  { title: 'Type', key: 'type', sortable: true },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Created', key: 'createdAt', sortable: true },
  { title: 'Size', key: 'size', sortable: true },
  { title: 'Actions', key: 'actions', sortable: false, width: 200 }
]

// Computed
const filteredReports = computed(() => {
  let filtered = [...reports.value]

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(report =>
      report.name.toLowerCase().includes(query) ||
      report.type.toLowerCase().includes(query)
    )
  }

  if (selectedType.value) {
    filtered = filtered.filter(report => report.type === selectedType.value)
  }

  if (selectedStatus.value) {
    filtered = filtered.filter(report => report.status === selectedStatus.value)
  }

  return filtered
})

// Methods
const loadReports = () => {
  loading.value = true
  setTimeout(() => {
    loading.value = false
  }, 1000)
}

const getTypeColor = (type: string) => {
  const colors: Record<string, string> = {
    daily: 'primary',
    weekly: 'success',
    monthly: 'warning',
    alerts: 'error',
    performance: 'info',
    'air-quality': 'purple',
    custom: 'grey'
  }
  return colors[type] || 'grey'
}

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    generated: 'success',
    generating: 'warning',
    failed: 'error',
    scheduled: 'info'
  }
  return colors[status] || 'grey'
}

const getStatusIcon = (status: string) => {
  const icons: Record<string, string> = {
    generated: 'mdi-check',
    generating: 'mdi-loading',
    failed: 'mdi-alert',
    scheduled: 'mdi-clock'
  }
  return icons[status] || 'mdi-help'
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const generateDailyReport = () => {
  newReport.value = {
    name: `Daily Report - ${new Date().toLocaleDateString()}`,
    type: 'daily',
    format: 'PDF',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    devices: appStore.devices.map(d => d.id),
    metrics: ['aqi', 'pm25', 'temperature'],
    description: 'Automated daily air quality summary'
  }
  showCreateDialog.value = true
}

const generateWeeklyReport = () => {
  const endDate = new Date()
  const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000)

  newReport.value = {
    name: `Weekly Report - Week of ${startDate.toLocaleDateString()}`,
    type: 'weekly',
    format: 'PDF',
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
    devices: appStore.devices.map(d => d.id),
    metrics: ['aqi', 'pm25', 'pm10', 'co2', 'temperature'],
    description: 'Weekly air quality trends and analysis'
  }
  showCreateDialog.value = true
}

const generateCustomReport = () => {
  newReport.value = {
    name: '',
    type: 'custom',
    format: 'PDF',
    startDate: '',
    endDate: '',
    devices: [],
    metrics: [],
    description: ''
  }
  showCreateDialog.value = true
}

const scheduleReport = () => {
  console.log('Opening schedule dialog...')
}

const createReport = () => {
  creating.value = true

  setTimeout(() => {
    const report = {
      id: (reports.value.length + 1).toString(),
      name: newReport.value.name,
      type: newReport.value.type,
      status: 'generating',
      createdAt: new Date().toISOString(),
      size: 0,
      period: `${newReport.value.startDate} - ${newReport.value.endDate}`,
      devices: newReport.value.devices,
      format: newReport.value.format
    }

    reports.value.unshift(report)

    // Simulate report generation
    setTimeout(() => {
      report.status = 'generated'
      report.size = Math.floor(Math.random() * 5000000) + 1000000
    }, 3000)

    creating.value = false
    showCreateDialog.value = false

    // Reset form
    newReport.value = {
      name: '',
      type: '',
      format: 'PDF',
      startDate: '',
      endDate: '',
      devices: [],
      metrics: [],
      description: ''
    }
  }, 1000)
}

const previewReport = (report: any) => {
  selectedReport.value = report
  showPreviewDialog.value = true
}

const downloadReport = (report: any) => {
  console.log('Downloading report:', report.name)
  // Simulate download
  const link = document.createElement('a')
  link.href = '#'
  link.download = `${report.name}.${report.format.toLowerCase()}`
  link.click()
}

const shareReport = (report: any) => {
  console.log('Sharing report:', report.name)
  // Implement share functionality
}

const deleteReport = (report: any) => {
  if (confirm(`Are you sure you want to delete "${report.name}"?`)) {
    const index = reports.value.findIndex(r => r.id === report.id)
    if (index !== -1) {
      reports.value.splice(index, 1)
    }
  }
}

// Lifecycle
onMounted(() => {
  loadReports()
})
</script>

<style scoped>
.reports-page {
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

.quick-action-card {
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 16px;
}

.quick-action-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
}

.report-preview {
  min-height: 200px;
}

@media (max-width: 768px) {
  .reports-page {
    padding: 16px;
  }

  .page-header {
    padding: 16px;
  }
}
</style>
