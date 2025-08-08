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
          <v-btn color="primary" prepend-icon="mdi-plus" @click="showCreateDialog = true">
            Create Report
          </v-btn>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <v-row class="mb-6">
      <v-col cols="12" md="3" sm="6">
        <v-card class="quick-action-card" color="primary" variant="tonal" @click="generateDailyReport">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-file-document" size="40" />
            <div class="text-h6 font-weight-bold mb-1">Daily Report</div>
            <div class="text-subtitle-2">Generate today's summary</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="quick-action-card" color="success" variant="tonal" @click="generateWeeklyReport">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-calendar-week" size="40" />
            <div class="text-h6 font-weight-bold mb-1">Weekly Report</div>
            <div class="text-subtitle-2">Generate weekly summary</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="quick-action-card" color="warning" variant="tonal" @click="generateCustomReport">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-cog" size="40" />
            <div class="text-h6 font-weight-bold mb-1">Custom Report</div>
            <div class="text-subtitle-2">Configure parameters</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3" sm="6">
        <v-card class="quick-action-card" color="info" variant="tonal" @click="scheduleReport">
          <v-card-text class="text-center pa-6">
            <v-icon class="mb-3" icon="mdi-clock-outline" size="40" />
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
              clearable
              density="compact"
              hide-details
              label="Search reports..."
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-select
              v-model="selectedType"
              clearable
              density="compact"
              hide-details
              :items="reportTypes"
              label="Report Type"
              variant="outlined"
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-select
              v-model="selectedStatus"
              clearable
              density="compact"
              hide-details
              :items="statusOptions"
              label="Status"
              variant="outlined"
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-btn
              block
              :loading="loading"
              prepend-icon="mdi-refresh"
              variant="outlined"
              @click="loadReports"
            >
              Refresh
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Reports Table -->
    <v-card elevation="2" variant="elevated">
      <v-card-title class="d-flex align-center justify-space-between">
        <span>Generated Reports</span>
        <v-chip color="primary" variant="tonal">
          {{ filteredReports.length }} reports
        </v-chip>
      </v-card-title>

      <v-data-table
        class="elevation-0"
        :headers="headers"
        item-value="id"
        :items="filteredReports"
        :loading="loading"
      >
        <template #item.type="{ item }">
          <v-chip :color="getTypeColor(item.type)" size="small" variant="tonal">
            {{ item.type }}
          </v-chip>
        </template>

        <template #item.status="{ item }">
          <v-chip :color="getStatusColor(item.status)" size="small">
            <v-icon :icon="getStatusIcon(item.status)" size="16" start />
            {{ item.status }}
          </v-chip>
        </template>

        <template #item.createdAt="{ item }">
          {{ formatDateTime(item.createdAt) }}
        </template>

        <template #item.size="{ item }">
          {{ formatFileSize(item.size) }}
        </template>

        <template #item.actions="{ item }">
          <div class="d-flex ga-2">
            <v-btn icon="mdi-eye" size="small" variant="text" @click="previewReport(item)">
              <v-icon icon="mdi-eye" />
              <v-tooltip activator="parent">Preview</v-tooltip>
            </v-btn>

            <v-btn icon="mdi-download" size="small" variant="text" @click="downloadReport(item)">
              <v-icon icon="mdi-download" />
              <v-tooltip activator="parent">Download</v-tooltip>
            </v-btn>

            <v-btn icon="mdi-share" size="small" variant="text" @click="shareReport(item)">
              <v-icon icon="mdi-share" />
              <v-tooltip activator="parent">Share</v-tooltip>
            </v-btn>

            <v-btn
              color="error"
              icon="mdi-delete"
              size="small"
              variant="text"
              @click="deleteReport(item)"
            >
              <v-icon icon="mdi-delete" />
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
          <v-btn icon="mdi-close" variant="text" @click="showCreateDialog = false" />
        </v-card-title>

        <v-divider />

        <v-card-text class="pa-6">
          <v-form ref="createForm" v-model="formValid">
            <v-row>
              <v-col cols="12">
                <v-text-field
                  v-model="newReport.name"
                  label="Report Name"
                  required
                  :rules="[v => !!v || 'Name is required']"
                  variant="outlined"
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-select
                  v-model="newReport.type"
                  :items="reportTypes"
                  label="Report Type"
                  required
                  :rules="[v => !!v || 'Type is required']"
                  variant="outlined"
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-select
                  v-model="newReport.format"
                  :items="formatOptions"
                  label="Format"
                  required
                  :rules="[v => !!v || 'Format is required']"
                  variant="outlined"
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="newReport.startDate"
                  label="Start Date"
                  required
                  :rules="[v => !!v || 'Start date is required']"
                  type="date"
                  variant="outlined"
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="newReport.endDate"
                  label="End Date"
                  required
                  :rules="[v => !!v || 'End date is required']"
                  type="date"
                  variant="outlined"
                />
              </v-col>

              <v-col cols="12">
                <v-select
                  v-model="newReport.devices"
                  chips
                  closable-chips
                  :items="deviceOptions"
                  label="Devices to Include"
                  multiple
                  variant="outlined"
                />
              </v-col>

              <v-col cols="12">
                <v-select
                  v-model="newReport.metrics"
                  chips
                  closable-chips
                  :items="metricsOptions"
                  label="Metrics to Include"
                  multiple
                  variant="outlined"
                />
              </v-col>

              <v-col cols="12">
                <v-textarea
                  v-model="newReport.description"
                  label="Description (Optional)"
                  rows="3"
                  variant="outlined"
                />
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>

        <v-divider />

        <v-card-actions class="pa-6">
          <v-spacer />
          <v-btn variant="text" @click="showCreateDialog = false">
            Cancel
          </v-btn>
          <v-btn color="primary" :disabled="!formValid" :loading="creating" @click="createReport">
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
          <v-btn icon="mdi-close" variant="text" @click="showPreviewDialog = false" />
        </v-card-title>

        <v-divider />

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
                    <template #subtitle>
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

        <v-divider />

        <v-card-actions class="pa-6">
          <v-spacer />
          <v-btn prepend-icon="mdi-download" variant="outlined" @click="downloadReport(selectedReport)">
            Download
          </v-btn>
          <v-btn color="primary" prepend-icon="mdi-share" @click="shareReport(selectedReport)">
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
  import { generateEnhancedReportPDF } from '~/utils/enhancedPdfGenerator'
  import { generateReportPDF } from '~/utils/pdfGenerator'

  // Types
  interface Device {
    id: string
    name: string
    status: 'online' | 'offline'
    batteryLevel: number
    location: {
      name: string
      coordinates: { lat: number, lng: number }
    }
    lastSeen: string
  }

  interface Report {
    id: string
    name: string
    type: string
    status: 'generated' | 'generating' | 'failed' | 'scheduled'
    createdAt: string
    size: number
    period: string
    devices: string[]
    format: string
    startDate?: string
    endDate?: string
    description?: string
  }

  interface NewReport {
    name: string
    type: string
    format: string
    startDate: string
    endDate: string
    devices: string[]
    metrics: string[]
    description: string
  }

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
  const selectedReport = ref<Report | null>(null)

  // Form data
  const newReport = ref<NewReport>({
    name: '',
    type: '',
    format: 'PDF',
    startDate: '',
    endDate: '',
    devices: [],
    metrics: [],
    description: '',
  })

  // Options
  const reportTypes = [
    { title: 'Daily Summary', value: 'daily' },
    { title: 'Weekly Summary', value: 'weekly' },
    { title: 'Monthly Summary', value: 'monthly' },
    { title: 'Alert Summary', value: 'alerts' },
    { title: 'Device Performance', value: 'performance' },
    { title: 'Air Quality Analysis', value: 'air-quality' },
    { title: 'Custom Report', value: 'custom' },
  ]

  const statusOptions = [
    { title: 'Generated', value: 'generated' },
    { title: 'Generating', value: 'generating' },
    { title: 'Failed', value: 'failed' },
    { title: 'Scheduled', value: 'scheduled' },
  ]

  const formatOptions = [
    { title: 'PDF', value: 'pdf' },
    { title: 'Excel', value: 'xlsx' },
    { title: 'CSV', value: 'csv' },
    { title: 'JSON', value: 'json' },
  ]

  const deviceOptions = computed(() =>
    appStore.devices.map((device: Device) => ({
      title: device.name,
      value: device.id,
    })),
  )

  const metricsOptions = [
    { title: 'Air Quality Index (AQI)', value: 'aqi' },
    { title: 'PM2.5', value: 'pm25' },
    { title: 'PM10', value: 'pm10' },
    { title: 'CO2', value: 'co2' },
    { title: 'Temperature', value: 'temperature' },
    { title: 'Humidity', value: 'humidity' },
    { title: 'Pressure', value: 'pressure' },
  ]

  // Sample reports data
  const reports = ref<Report[]>([
    {
      id: '1',
      name: 'Daily Air Quality Summary - Dec 23',
      type: 'daily',
      status: 'generated',
      createdAt: new Date().toISOString(),
      size: 2_048_000,
      period: 'Dec 23, 2024',
      devices: ['AIR_001', 'AIR_002'],
      format: 'PDF',
    },
    {
      id: '2',
      name: 'Weekly Performance Report',
      type: 'weekly',
      status: 'generating',
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      size: 5_120_000,
      period: 'Dec 16-23, 2024',
      devices: ['AIR_001', 'AIR_002', 'AIR_003'],
      format: 'Excel',
    },
    {
      id: '3',
      name: 'Alert Analysis Report',
      type: 'alerts',
      status: 'generated',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      size: 1_024_000,
      period: 'Dec 1-23, 2024',
      devices: ['AIR_001', 'AIR_002', 'AIR_003', 'AIR_004'],
      format: 'PDF',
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
      format: 'CSV',
    },
  ])

  // Table headers
  const headers = [
    { title: 'Report Name', key: 'name', sortable: true },
    { title: 'Type', key: 'type', sortable: true },
    { title: 'Status', key: 'status', sortable: true },
    { title: 'Created', key: 'createdAt', sortable: true },
    { title: 'Size', key: 'size', sortable: true },
    { title: 'Actions', key: 'actions', sortable: false, width: 200 },
  ]

  // Computed
  const filteredReports = computed(() => {
    let filtered = [...reports.value]

    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      filtered = filtered.filter(report =>
        report.name.toLowerCase().includes(query)
        || report.type.toLowerCase().includes(query),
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
      'daily': 'primary',
      'weekly': 'success',
      'monthly': 'warning',
      'alerts': 'error',
      'performance': 'info',
      'air-quality': 'purple',
      'custom': 'grey',
    }
    return colors[type] || 'grey'
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      generated: 'success',
      generating: 'warning',
      failed: 'error',
      scheduled: 'info',
    }
    return colors[status] || 'grey'
  }

  const getStatusIcon = (status: string) => {
    const icons: Record<string, string> = {
      generated: 'mdi-check',
      generating: 'mdi-loading',
      failed: 'mdi-alert',
      scheduled: 'mdi-clock',
    }
    return icons[status] || 'mdi-help'
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const generateDailyReport = () => {
    newReport.value = {
      name: `Daily Report - ${new Date().toLocaleDateString()}`,
      type: 'daily',
      format: 'PDF',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      devices: appStore.devices.map((d: Device) => d.id),
      metrics: ['aqi', 'pm25', 'temperature'],
      description: 'Automated daily air quality summary',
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
      devices: appStore.devices.map((d: Device) => d.id),
      metrics: ['aqi', 'pm25', 'pm10', 'co2', 'temperature'],
      description: 'Weekly air quality trends and analysis',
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
      description: '',
    }
    showCreateDialog.value = true
  }

  const scheduleReport = () => {
    console.log('Opening schedule dialog...')
  }

  const createReport = () => {
    creating.value = true

    setTimeout(() => {
      const report: Report = {
        id: (reports.value.length + 1).toString(),
        name: newReport.value.name,
        type: newReport.value.type,
        status: 'generating' as const,
        createdAt: new Date().toISOString(),
        size: 0,
        period: `${newReport.value.startDate} - ${newReport.value.endDate}`,
        devices: newReport.value.devices,
        format: newReport.value.format,
      }

      reports.value.unshift(report)

      // Simulate report generation
      setTimeout(() => {
        report.status = 'generated'
        report.size = Math.floor(Math.random() * 5_000_000) + 1_000_000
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
        description: '',
      }
    }, 1000)
  }

  const previewReport = (report: Report) => {
    selectedReport.value = report
    showPreviewDialog.value = true
  }

  const downloadReport = async (report: Report) => {
    try {
      console.log('Generating enhanced report:', report.name)

      // Show loading indicator
      loading.value = true

      // Prepare report data
      const reportData = {
        ...report,
        devices: report.devices || appStore.devices.map((d: Device) => d.id),
        metrics: ['aqi', 'pm25', 'temperature', 'humidity', 'co2'],
        includeAlerts: report.type === 'alerts' || report.type === 'daily',
        period: report.period || `${report.startDate} - ${report.endDate}`,
        startDate: report.startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: report.endDate || new Date().toISOString().split('T')[0],
      }

      // Generate PDF using enhanced generator
      const pdfBlob = await generateEnhancedReportPDF(reportData)

      // Create download link
      const url = URL.createObjectURL(pdfBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${report.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`
      document.body.append(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)

      // Update report status
      report.status = 'generated'
      report.size = pdfBlob.size

      console.log('Enhanced PDF report generated successfully')
    } catch (error) {
      console.error('Enhanced PDF generation failed:', error)

      // Fallback to basic generation
      try {
        console.log('Falling back to basic PDF generation...')
        const { generateReportPDF } = await import('~/utils/pdfGenerator')

        const reportData = {
          ...report,
          devices: report.devices || appStore.devices.map((d: Device) => d.id),
          metrics: ['aqi', 'pm25', 'temperature', 'humidity', 'co2'],
          includeAlerts: report.type === 'alerts' || report.type === 'daily',
          period: report.period || `${report.startDate} - ${report.endDate}`,
        }

        const pdfBlob = await generateReportPDF(reportData)

        const url = URL.createObjectURL(pdfBlob)
        const link = document.createElement('a')
        link.href = url
        link.download = `${report.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`
        document.body.append(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(url)

        console.log('Basic PDF report generated successfully')
      } catch (fallbackError) {
        console.error('Both PDF generation methods failed:', fallbackError)
        alert('Failed to generate PDF report. Please try again.')
      }
    } finally {
      loading.value = false
    }
  }

  const generateJSONReport = async (reportData: any) => {
    const devices = appStore.devices.filter((d: Device) =>
      !reportData.devices || reportData.devices.includes(d.id),
    )

    const report = {
      metadata: {
        name: reportData.name,
        type: reportData.type,
        generatedAt: new Date().toISOString(),
        period: reportData.period,
        deviceCount: devices.length,
      },
      summary: {
        totalDevices: devices.length,
        onlineDevices: devices.filter((d: Device) => d.status === 'online').length,
        offlineDevices: devices.filter((d: Device) => d.status === 'offline').length,
        activeAlerts: appStore.alerts.length,
      },
      devices: devices.map((device: Device) => {
        const sensorData = appStore.sensorData.get(device.id)
        return {
          id: device.id,
          name: device.name,
          location: device.location,
          status: device.status,
          batteryLevel: device.batteryLevel,
          currentReadings: sensorData ? sensorData.measurements : null,
          lastSeen: device.lastSeen,
        }
      }),
      alerts: appStore.alerts.slice(0, 20), // Include last 20 alerts
      averageMetrics: calculateAverageMetrics(devices),
    }

    return report
  }

  const generateCSVReport = async (reportData: any) => {
    const devices = appStore.devices.filter((d: Device) =>
      !reportData.devices || reportData.devices.includes(d.id),
    )

    const headers = [
      'Device ID',
      'Device Name',
      'Location',
      'Status',
      'Battery Level (%)',
      'AQI',
      'PM2.5 (μg/m³)',
      'PM10 (μg/m³)',
      'Temperature (°C)',
      'Humidity (%)',
      'CO2 (ppm)',
      'Last Seen',
    ]

    const rows = devices.map((device: Device) => {
      const sensorData = appStore.sensorData.get(device.id)
      return [
        device.id,
        device.name,
        device.location.name,
        device.status,
        device.batteryLevel,
        sensorData ? Math.round(sensorData.measurements.aqi) : 'N/A',
        sensorData ? Math.round(sensorData.measurements.pm25) : 'N/A',
        sensorData ? Math.round(sensorData.measurements.pm10) : 'N/A',
        sensorData ? Math.round(sensorData.measurements.temperature) : 'N/A',
        sensorData ? Math.round(sensorData.measurements.humidity) : 'N/A',
        sensorData ? Math.round(sensorData.measurements.co2) : 'N/A',
        device.lastSeen || 'N/A',
      ]
    })

    const csvContent = [headers, ...rows]
      .map((row: any[]) => row.map((field: any) => `"${field}"`).join(','))
      .join('\n')

    return csvContent
  }

  const calculateAverageMetrics = (devices: Device[]) => {
    const sensorDataArray = devices
      .map((device: Device) => appStore.sensorData.get(device.id))
      .filter(Boolean)

    if (sensorDataArray.length === 0) {
      return null
    }

    const totals = sensorDataArray.reduce((acc, data) => {
      acc.aqi += data.measurements.aqi
      acc.pm25 += data.measurements.pm25
      acc.pm10 += data.measurements.pm10
      acc.temperature += data.measurements.temperature
      acc.humidity += data.measurements.humidity
      acc.co2 += data.measurements.co2
      return acc
    }, { aqi: 0, pm25: 0, pm10: 0, temperature: 0, humidity: 0, co2: 0 })

    const count = sensorDataArray.length
    return {
      aqi: (totals.aqi / count).toFixed(1),
      pm25: (totals.pm25 / count).toFixed(1),
      pm10: (totals.pm10 / count).toFixed(1),
      temperature: (totals.temperature / count).toFixed(1),
      humidity: (totals.humidity / count).toFixed(1),
      co2: (totals.co2 / count).toFixed(0),
    }
  }

  const shareReport = (report: Report) => {
    console.log('Sharing report:', report.name)
    // Implement share functionality
  }

  const deleteReport = (report: Report) => {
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
