import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

// Export interface for type safety
export interface ReportData {
  name: string
  period?: string
  startDate?: string
  endDate?: string
  devices?: string[]
  includeAlerts?: boolean
  includeCharts?: boolean
  type?: string
  metrics?: string[]
}

export class EnhancedPDFGenerator {
  private static instance: EnhancedPDFGenerator
  private mockData: any

  static getInstance (): EnhancedPDFGenerator {
    if (!EnhancedPDFGenerator.instance) {
      EnhancedPDFGenerator.instance = new EnhancedPDFGenerator()
    }
    return EnhancedPDFGenerator.instance
  }

  constructor () {
    // Initialize mock data for cases where app store is not available
    this.mockData = {
      devices: [
        {
          id: 'AIR_001',
          name: 'Downtown Sensor',
          location: { name: 'Downtown District', coordinates: { lat: 40.7128, lng: -74.006 } },
          status: 'online',
          batteryLevel: 85,
          lastSeen: new Date().toISOString(),
          type: 'air_quality',
        },
        {
          id: 'AIR_002',
          name: 'Industrial Area Sensor',
          location: { name: 'Industrial Zone', coordinates: { lat: 40.758, lng: -73.9855 } },
          status: 'online',
          batteryLevel: 72,
          lastSeen: new Date().toISOString(),
          type: 'air_quality',
        },
      ],
      alerts: [
        {
          id: '1',
          title: 'High PM2.5 Detected',
          severity: 'high',
          status: 'active',
          timestamp: new Date().toISOString(),
          deviceId: 'AIR_001',
        },
      ],
      sensorData: new Map([
        ['AIR_001', {
          measurements: {
            aqi: 78,
            pm25: 25.5,
            pm10: 45.2,
            co2: 420,
            temperature: 22.5,
            humidity: 65,
          },
        }],
        ['AIR_002', {
          measurements: {
            aqi: 92,
            pm25: 32.1,
            pm10: 58.7,
            co2: 450,
            temperature: 24.1,
            humidity: 58,
          },
        }],
      ]),
    }
  }

  private getAppData () {
    // Try to get data from app store, fallback to mock data
    try {
      const { useAppStore } = require('~/stores/app')
      const appStore = useAppStore()
      return {
        devices: appStore.devices || this.mockData.devices,
        alerts: appStore.alerts || this.mockData.alerts,
        sensorData: appStore.sensorData || this.mockData.sensorData,
      }
    } catch (error) {
      console.warn('Using mock data for PDF generation:', error)
      return this.mockData
    }
  }

  async generateReportPDF (reportData: ReportData): Promise<Blob> {
    try {
      // Create PDF document with proper settings
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      })

      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 20
      const contentWidth = pageWidth - (margin * 2)

      let currentY = margin

      // Add header
      currentY = this.addHeader(pdf, margin, currentY, contentWidth, reportData)

      // Add executive summary
      currentY = this.addExecutiveSummary(pdf, margin, currentY, contentWidth, reportData)

      // Check if we need a new page
      if (currentY > pageHeight - 60) {
        pdf.addPage()
        currentY = margin
      }

      // Add device status section
      currentY = this.addDeviceStatus(pdf, margin, currentY, contentWidth, reportData, pageHeight)

      // Add metrics section
      currentY = this.addMetricsSection(pdf, margin, currentY, contentWidth, reportData, pageHeight)

      // Add alerts section if applicable
      if (reportData.includeAlerts) {
        currentY = this.addAlertsSection(pdf, margin, currentY, contentWidth, reportData, pageHeight)
      }

      // Add charts section if applicable
      if (reportData.includeCharts) {
        currentY = this.addChartsSection(pdf, margin, currentY, contentWidth, reportData, pageHeight)
      }

      // Add footer
      this.addFooter(pdf, margin, pageHeight, contentWidth)

      // Convert to blob
      const pdfBlob = pdf.output('blob')
      return pdfBlob
    } catch (error) {
      console.error('Enhanced PDF generation error:', error)
      throw new Error(`Failed to generate enhanced PDF: ${error.message}`)
    }
  }

  private addHeader (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData): number {
    try {
      // Add logo/brand section
      pdf.setFillColor(25, 118, 210)
      pdf.rect(x, y - 5, width, 25, 'F')

      // Main title
      pdf.setFontSize(20)
      pdf.setTextColor(255, 255, 255)
      pdf.text('IoT Air Quality Monitoring Report', x + 5, y + 8)

      // Reset color
      pdf.setTextColor(0, 0, 0)

      // Subtitle
      pdf.setFontSize(14)
      pdf.setTextColor(102, 102, 102)
      pdf.text(reportData.name || 'Generated Report', x, y + 35)

      // Report period
      pdf.setFontSize(11)
      pdf.setTextColor(51, 51, 51)
      const period = reportData.period || `${reportData.startDate || 'N/A'} - ${reportData.endDate || 'N/A'}`
      pdf.text(`Report Period: ${period}`, x, y + 45)

      // Generated timestamp
      pdf.text(`Generated: ${new Date().toLocaleString()}`, x, y + 53)

      // Report type
      pdf.text(`Report Type: ${reportData.type || 'Custom'}`, x + 100, y + 53)

      // Add separator line
      pdf.setDrawColor(224, 224, 224)
      pdf.setLineWidth(0.5)
      pdf.line(x, y + 60, x + width, y + 60)

      return y + 70
    } catch (error) {
      console.error('Error adding header:', error)
      return y + 70
    }
  }

  private addExecutiveSummary (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData): number {
    try {
      const appData = this.getAppData()

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Executive Summary', x, y)

      pdf.setFontSize(11)
      pdf.setTextColor(102, 102, 102)

      // Summary metrics
      const totalDevices = appData.devices?.length || 0
      const onlineDevices = appData.devices?.filter(d => d.status === 'online').length || 0
      const avgAQI = this.calculateAverageAQI(appData)
      const activeAlerts = appData.alerts?.filter(a => a.status === 'active').length || 0

      // Create summary boxes
      const summaryItems = [
        { label: 'Total Devices', value: totalDevices.toString(), color: [25, 118, 210] },
        { label: 'Online Devices', value: onlineDevices.toString(), color: [76, 175, 80] },
        { label: 'Average AQI', value: avgAQI.toString(), color: this.getAQIColor(avgAQI) },
        { label: 'Active Alerts', value: activeAlerts.toString(), color: [244, 67, 54] },
      ]

      const startX = x
      const boxWidth = (width - 30) / 4
      const boxHeight = 25

      for (const [index, item] of summaryItems.entries()) {
        const boxX = startX + (index * (boxWidth + 10))

        // Box background
        pdf.setFillColor(item.color[0], item.color[1], item.color[2])
        pdf.setGlobalAlphaGraphicsState(0.1)
        pdf.rect(boxX, y + 12, boxWidth, boxHeight, 'F')
        pdf.setGlobalAlphaGraphicsState(1)

        // Box border
        pdf.setDrawColor(item.color[0], item.color[1], item.color[2])
        pdf.setLineWidth(0.5)
        pdf.rect(boxX, y + 12, boxWidth, boxHeight)

        // Value
        pdf.setFontSize(16)
        pdf.setTextColor(item.color[0], item.color[1], item.color[2])
        pdf.text(item.value, boxX + 5, y + 25)

        // Label
        pdf.setFontSize(9)
        pdf.setTextColor(102, 102, 102)
        pdf.text(item.label, boxX + 5, y + 32)
      }

      return y + 50
    } catch (error) {
      console.error('Error adding executive summary:', error)
      return y + 60
    }
  }

  private addDeviceStatus (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData, pageHeight: number): number {
    try {
      const appData = this.getAppData()

      // Check if we need a new page
      if (y > pageHeight - 100) {
        pdf.addPage()
        y = 20
      }

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Device Status Overview', x, y)

      // Filter devices if specified
      let devices = appData.devices || []
      if (reportData.devices && reportData.devices.length > 0) {
        devices = devices.filter(d => reportData.devices.includes(d.id))
      }

      pdf.setFontSize(10)
      pdf.setTextColor(102, 102, 102)

      let currentY = y + 15

      // Table headers
      const headers = ['Device Name', 'Location', 'Status', 'Battery', 'AQI', 'Last Seen']
      const colWidths = [35, 40, 20, 20, 20, 35]
      let currentX = x

      // Header background
      pdf.setFillColor(240, 240, 240)
      pdf.rect(x, currentY - 5, width, 10, 'F')

      pdf.setFontSize(9)
      pdf.setTextColor(51, 51, 51)
      for (const [index, header] of headers.entries()) {
        pdf.text(header, currentX + 2, currentY)
        currentX += colWidths[index]
      }

      currentY += 8

      // Device data
      for (const [index, device] of devices.slice(0, 15).entries()) {
        if (currentY > pageHeight - 30) {
          pdf.addPage()
          currentY = 20
        }

        currentX = x
        const sensorData = appData.sensorData?.get(device.id)
        const aqi = sensorData?.measurements?.aqi || 0

        const deviceData = [
          device.name || 'Unknown',
          device.location?.name || 'Unknown',
          device.status || 'Unknown',
          `${device.batteryLevel || 0}%`,
          aqi.toString(),
          new Date(device.lastSeen || Date.now()).toLocaleDateString(),
        ]

        // Alternate row colors
        if (index % 2 === 1) {
          pdf.setFillColor(250, 250, 250)
          pdf.rect(x, currentY - 3, width, 8, 'F')
        }

        pdf.setFontSize(8)
        pdf.setTextColor(51, 51, 51)

        for (const [dataIndex, data] of deviceData.entries()) {
          // Special coloring for status
          if (dataIndex === 2) { // Status column
            pdf.setTextColor(data === 'online' ? 76 : 244, data === 'online' ? 175 : 67, data === 'online' ? 80 : 54)
          } else {
            pdf.setTextColor(51, 51, 51)
          }

          pdf.text(data, currentX + 2, currentY)
          currentX += colWidths[dataIndex]
        }

        currentY += 8
      }

      return currentY + 15
    } catch (error) {
      console.error('Error adding device status:', error)
      return y + 80
    }
  }

  private addMetricsSection (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData, pageHeight: number): number {
    try {
      const appData = this.getAppData()

      // Check if we need a new page
      if (y > pageHeight - 80) {
        pdf.addPage()
        y = 20
      }

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Environmental Metrics', x, y)

      const averageMetrics = this.calculateAverageMetrics(appData)

      pdf.setFontSize(11)
      pdf.setTextColor(102, 102, 102)

      let currentY = y + 15

      // Create metrics table
      const metrics = [
        { label: 'Average PM2.5', value: `${averageMetrics.pm25} μg/m³`, status: this.getPM25Status(averageMetrics.pm25) },
        { label: 'Average PM10', value: `${averageMetrics.pm10} μg/m³`, status: this.getPM10Status(averageMetrics.pm10) },
        { label: 'Average CO₂', value: `${averageMetrics.co2} ppm`, status: this.getCO2Status(averageMetrics.co2) },
        { label: 'Average Temperature', value: `${averageMetrics.temperature}°C`, status: 'normal' },
        { label: 'Average Humidity', value: `${averageMetrics.humidity}%`, status: 'normal' },
        { label: 'Average AQI', value: averageMetrics.aqi.toString(), status: this.getAQIStatus(averageMetrics.aqi) },
      ]

      for (const [index, metric] of metrics.entries()) {
        // Status indicator
        const statusColor = this.getStatusColor(metric.status)
        pdf.setFillColor(statusColor[0], statusColor[1], statusColor[2])
        pdf.circle(x, currentY - 1, 2, 'F')

        pdf.setTextColor(51, 51, 51)
        pdf.text(`${metric.label}:`, x + 8, currentY)
        pdf.text(metric.value, x + 80, currentY)

        currentY += 8
      }

      return currentY + 15
    } catch (error) {
      console.error('Error adding metrics section:', error)
      return y + 80
    }
  }

  private addAlertsSection (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData, pageHeight: number): number {
    try {
      const appData = this.getAppData()

      // Check if we need a new page
      if (y > pageHeight - 60) {
        pdf.addPage()
        y = 20
      }

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Recent Alerts', x, y)

      const alerts = appData.alerts || []
      const recentAlerts = alerts.slice(0, 10)

      if (recentAlerts.length === 0) {
        pdf.setFontSize(11)
        pdf.setTextColor(102, 102, 102)
        pdf.text('No recent alerts to display.', x, y + 15)
        return y + 30
      }

      let currentY = y + 15

      for (const [index, alert] of recentAlerts.entries()) {
        if (currentY > pageHeight - 25) {
          pdf.addPage()
          currentY = 20
        }

        // Alert severity indicator
        const severityColor = this.getSeverityColor(alert.severity)
        pdf.setFillColor(severityColor[0], severityColor[1], severityColor[2])
        pdf.rect(x, currentY - 3, 3, 8, 'F')

        pdf.setFontSize(10)
        pdf.setTextColor(51, 51, 51)
        pdf.text(alert.title, x + 8, currentY)

        pdf.setFontSize(8)
        pdf.setTextColor(102, 102, 102)
        pdf.text(new Date(alert.timestamp).toLocaleString(), x + 8, currentY + 5)

        currentY += 12
      }

      return currentY + 10
    } catch (error) {
      console.error('Error adding alerts section:', error)
      return y + 50
    }
  }

  private addChartsSection (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData, pageHeight: number): number {
    try {
      // Check if we need a new page
      if (y > pageHeight - 60) {
        pdf.addPage()
        y = 20
      }

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Data Visualization', x, y)

      pdf.setFontSize(11)
      pdf.setTextColor(102, 102, 102)
      pdf.text('Charts and graphs would be rendered here in a full implementation.', x, y + 15)
      pdf.text('This would include trend lines, comparison charts, and statistical analysis.', x, y + 25)

      return y + 40
    } catch (error) {
      console.error('Error adding charts section:', error)
      return y + 40
    }
  }

  private addFooter (pdf: jsPDF, x: number, pageHeight: number, width: number): void {
    try {
      const footerY = pageHeight - 15

      pdf.setFontSize(8)
      pdf.setTextColor(102, 102, 102)
      pdf.text('Generated by IoT Air Quality Monitoring System', x, footerY)
      pdf.text(`Page ${pdf.internal.getCurrentPageInfo().pageNumber}`, x + width - 20, footerY)

      // Add line above footer
      pdf.setDrawColor(224, 224, 224)
      pdf.setLineWidth(0.5)
      pdf.line(x, footerY - 5, x + width, footerY - 5)
    } catch (error) {
      console.error('Error adding footer:', error)
    }
  }

  // Utility methods
  private calculateAverageAQI (appData: any): number {
    const devices = appData.devices || []
    if (devices.length === 0) {
      return 0
    }

    const total = devices.reduce((sum, device) => {
      const sensorData = appData.sensorData?.get(device.id)
      return sum + (sensorData?.measurements?.aqi || 0)
    }, 0)

    return Math.round(total / devices.length)
  }

  private calculateAverageMetrics (appData: any) {
    const devices = appData.devices || []
    if (devices.length === 0) {
      return { pm25: 0, pm10: 0, co2: 0, temperature: 0, humidity: 0, aqi: 0 }
    }

    const totals = devices.reduce((acc, device) => {
      const sensorData = appData.sensorData?.get(device.id)
      if (sensorData) {
        acc.pm25 += sensorData.measurements.pm25 || 0
        acc.pm10 += sensorData.measurements.pm10 || 0
        acc.co2 += sensorData.measurements.co2 || 0
        acc.temperature += sensorData.measurements.temperature || 0
        acc.humidity += sensorData.measurements.humidity || 0
        acc.aqi += sensorData.measurements.aqi || 0
      }
      return acc
    }, { pm25: 0, pm10: 0, co2: 0, temperature: 0, humidity: 0, aqi: 0 })

    return {
      pm25: Math.round(totals.pm25 / devices.length),
      pm10: Math.round(totals.pm10 / devices.length),
      co2: Math.round(totals.co2 / devices.length),
      temperature: Math.round(totals.temperature / devices.length),
      humidity: Math.round(totals.humidity / devices.length),
      aqi: Math.round(totals.aqi / devices.length),
    }
  }

  private getAQIColor (aqi: number): [number, number, number] {
    if (aqi <= 50) {
      return [76, 175, 80]
    } // Green
    if (aqi <= 100) {
      return [255, 193, 7]
    } // Yellow
    if (aqi <= 150) {
      return [255, 152, 0]
    } // Orange
    return [244, 67, 54] // Red
  }

  private getPM25Status (pm25: number): string {
    if (pm25 <= 12) {
      return 'good'
    }
    if (pm25 <= 35) {
      return 'moderate'
    }
    if (pm25 <= 55) {
      return 'unhealthy'
    }
    return 'hazardous'
  }

  private getPM10Status (pm10: number): string {
    if (pm10 <= 50) {
      return 'good'
    }
    if (pm10 <= 100) {
      return 'moderate'
    }
    return 'unhealthy'
  }

  private getCO2Status (co2: number): string {
    if (co2 <= 400) {
      return 'good'
    }
    if (co2 <= 600) {
      return 'moderate'
    }
    return 'high'
  }

  private getAQIStatus (aqi: number): string {
    if (aqi <= 50) {
      return 'good'
    }
    if (aqi <= 100) {
      return 'moderate'
    }
    if (aqi <= 150) {
      return 'unhealthy'
    }
    return 'hazardous'
  }

  private getStatusColor (status: string): [number, number, number] {
    switch (status) {
      case 'good': { return [76, 175, 80]
      } // Green
      case 'moderate': { return [255, 193, 7]
      } // Yellow
      case 'unhealthy': { return [255, 152, 0]
      } // Orange
      case 'hazardous': { return [244, 67, 54]
      } // Red
      case 'high': { return [244, 67, 54]
      } // Red
      default: { return [158, 158, 158]
      } // Gray
    }
  }

  private getSeverityColor (severity: string): [number, number, number] {
    switch (severity) {
      case 'low': { return [76, 175, 80]
      } // Green
      case 'medium': { return [255, 193, 7]
      } // Yellow
      case 'high': { return [255, 152, 0]
      } // Orange
      case 'critical': { return [244, 67, 54]
      } // Red
      default: { return [158, 158, 158]
      } // Gray
    }
  }
}

// Export function for easy use
export async function generateEnhancedReportPDF (reportData: ReportData): Promise<Blob> {
  const generator = EnhancedPDFGenerator.getInstance()
  return generator.generateReportPDF(reportData)
}
