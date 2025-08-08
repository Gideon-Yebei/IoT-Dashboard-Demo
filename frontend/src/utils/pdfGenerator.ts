import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { useAppStore } from '@/stores/app'

export interface ReportData {
  name: string
  period?: string
  startDate?: string
  endDate?: string
  devices?: string[]
  includeAlerts?: boolean
  includeCharts?: boolean
  type?: string
}

export class PDFGenerator {
  private static instance: PDFGenerator

  static getInstance (): PDFGenerator {
    if (!PDFGenerator.instance) {
      PDFGenerator.instance = new PDFGenerator()
    }
    return PDFGenerator.instance
  }

  async generateReportPDF (reportData: ReportData): Promise<Blob> {
    try {
      // Create PDF document
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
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
      if (currentY > pageHeight - 40) {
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

      // Add footer
      this.addFooter(pdf, margin, pageHeight, contentWidth)

      // Convert to blob
      const pdfBlob = pdf.output('blob')
      return pdfBlob
    } catch (error) {
      console.error('PDF generation error:', error)
      throw new Error(`Failed to generate PDF: ${error.message}`)
    }
  }

  private addHeader (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData): number {
    try {
      // Main title
      pdf.setFontSize(24)
      pdf.setTextColor(25, 118, 210) // Primary blue
      pdf.text('IoT Air Quality Report', x, y)

      // Subtitle
      pdf.setFontSize(16)
      pdf.setTextColor(102, 102, 102)
      pdf.text(reportData.name || 'Generated Report', x, y + 12)

      // Report period
      pdf.setFontSize(12)
      pdf.setTextColor(51, 51, 51)
      const period = reportData.period || `${reportData.startDate || 'N/A'} - ${reportData.endDate || 'N/A'}`
      pdf.text(`Report Period: ${period}`, x, y + 24)

      // Generated timestamp
      pdf.text(`Generated: ${new Date().toLocaleString()}`, x, y + 32)

      // Add separator line
      pdf.setDrawColor(224, 224, 224)
      pdf.setLineWidth(0.5)
      pdf.line(x, y + 40, x + width, y + 40)

      return y + 50
    } catch (error) {
      console.error('Error adding header:', error)
      return y + 50
    }
  }

  private addExecutiveSummary (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData): number {
    try {
      const appStore = useAppStore()

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Executive Summary', x, y)

      pdf.setFontSize(12)
      pdf.setTextColor(102, 102, 102)

      // Summary metrics
      const totalDevices = appStore.devices?.length || 0
      const onlineDevices = appStore.devices?.filter(d => d.status === 'online').length || 0
      const avgAQI = this.calculateAverageAQI()
      const activeAlerts = appStore.alerts?.filter(a => a.status === 'active').length || 0

      const summaryText = [
        `• Total Devices: ${totalDevices}`,
        `• Online Devices: ${onlineDevices}`,
        `• Average AQI: ${avgAQI}`,
        `• Active Alerts: ${activeAlerts}`,
        `• Report Generated: ${new Date().toLocaleDateString()}`,
      ]

      let currentYPos = y + 12
      for (const text of summaryText) {
        pdf.text(text, x, currentYPos)
        currentYPos += 8
      }

      return currentYPos + 10
    } catch (error) {
      console.error('Error adding executive summary:', error)
      return y + 60
    }
  }

  private addDeviceStatus (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData, pageHeight: number): number {
    try {
      const appStore = useAppStore()

      // Check if we need a new page
      if (y > pageHeight - 100) {
        pdf.addPage()
        y = 20
      }

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Device Status Overview', x, y)

      pdf.setFontSize(10)
      pdf.setTextColor(102, 102, 102)

      let currentY = y + 15

      // Table headers
      const headers = ['Device Name', 'Location', 'Status', 'Battery', 'Last Seen']
      const colWidths = [40, 50, 25, 25, 30]
      let currentX = x

      for (const [index, header] of headers.entries()) {
        pdf.text(header, currentX, currentY)
        currentX += colWidths[index]
      }

      currentY += 8
      pdf.setDrawColor(200, 200, 200)
      pdf.line(x, currentY - 2, x + width, currentY - 2)

      // Device data
      const devices = appStore.devices || []
      for (const [index, device] of devices.slice(0, 15).entries()) {
        if (currentY > pageHeight - 30) {
          pdf.addPage()
          currentY = 20
        }

        currentX = x
        const deviceData = [
          device.name || 'Unknown',
          device.location?.name || 'Unknown',
          device.status || 'Unknown',
          `${device.batteryLevel || 0}%`,
          new Date(device.lastSeen || Date.now()).toLocaleDateString(),
        ]

        for (const [dataIndex, data] of deviceData.entries()) {
          pdf.text(data, currentX, currentY)
          currentX += colWidths[dataIndex]
        }

        currentY += 8
      }

      return currentY + 10
    } catch (error) {
      console.error('Error adding device status:', error)
      return y + 80
    }
  }

  private addMetricsSection (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData, pageHeight: number): number {
    try {
      const appStore = useAppStore()

      // Check if we need a new page
      if (y > pageHeight - 80) {
        pdf.addPage()
        y = 20
      }

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Environmental Metrics', x, y)

      const averageMetrics = this.calculateAverageMetrics()

      pdf.setFontSize(12)
      pdf.setTextColor(102, 102, 102)

      let currentY = y + 15

      const metricsText = [
        `• Average PM2.5: ${averageMetrics.pm25} μg/m³`,
        `• Average PM10: ${averageMetrics.pm10} μg/m³`,
        `• Average CO₂: ${averageMetrics.co2} ppm`,
        `• Average Temperature: ${averageMetrics.temperature}°C`,
        `• Average Humidity: ${averageMetrics.humidity}%`,
        `• Average AQI: ${averageMetrics.aqi}`,
      ]

      for (const text of metricsText) {
        pdf.text(text, x, currentY)
        currentY += 10
      }

      return currentY + 10
    } catch (error) {
      console.error('Error adding metrics section:', error)
      return y + 80
    }
  }

  private addAlertsSection (pdf: jsPDF, x: number, y: number, width: number, reportData: ReportData, pageHeight: number): number {
    try {
      const appStore = useAppStore()

      // Check if we need a new page
      if (y > pageHeight - 80) {
        pdf.addPage()
        y = 20
      }

      pdf.setFontSize(16)
      pdf.setTextColor(51, 51, 51)
      pdf.text('Recent Alerts', x, y)

      const alerts = appStore.alerts?.slice(0, 10) || []

      pdf.setFontSize(10)
      let currentY = y + 15

      if (alerts.length === 0) {
        pdf.setTextColor(102, 102, 102)
        pdf.text('No recent alerts found.', x, currentY)
        return currentY + 20
      }

      for (const alert of alerts) {
        if (currentY > pageHeight - 30) {
          pdf.addPage()
          currentY = 20
        }

        const [r, g, b] = this.getSeverityColor(alert.severity)
        pdf.setTextColor(r, g, b)
        pdf.text(`• ${alert.message}`, x, currentY)

        pdf.setTextColor(102, 102, 102)
        pdf.text(`  ${new Date(alert.timestamp).toLocaleString()}`, x + 5, currentY + 5)

        currentY += 15
      }

      return currentY + 10
    } catch (error) {
      console.error('Error adding alerts section:', error)
      return y + 60
    }
  }

  private addFooter (pdf: jsPDF, x: number, pageHeight: number, width: number) {
    try {
      pdf.setFontSize(8)
      pdf.setTextColor(150, 150, 150)

      const footerY = pageHeight - 15
      pdf.text('Generated by IoT Air Quality Monitoring System', x, footerY)
      pdf.text(`Page ${pdf.getCurrentPageInfo().pageNumber}`, x + width - 20, footerY)
    } catch (error) {
      console.error('Error adding footer:', error)
    }
  }

  private calculateAverageAQI (): string {
    try {
      const appStore = useAppStore()
      const sensorDataArray = Array.from(appStore.sensorData?.values() || [])

      if (sensorDataArray.length === 0) {
        return 'N/A'
      }

      const total = sensorDataArray.reduce((sum, data) => sum + (data.measurements?.aqi || 0), 0)
      return Math.round(total / sensorDataArray.length).toString()
    } catch (error) {
      console.error('Error calculating average AQI:', error)
      return 'N/A'
    }
  }

  private calculateAverageMetrics (): any {
    try {
      const appStore = useAppStore()
      const sensorDataArray = Array.from(appStore.sensorData?.values() || [])

      if (sensorDataArray.length === 0) {
        return {
          pm25: 'N/A',
          pm10: 'N/A',
          co2: 'N/A',
          temperature: 'N/A',
          humidity: 'N/A',
          aqi: 'N/A',
        }
      }

      const totals = sensorDataArray.reduce((acc, data) => {
        const measurements = data.measurements || {}
        return {
          pm25: acc.pm25 + (measurements.pm25 || 0),
          pm10: acc.pm10 + (measurements.pm10 || 0),
          co2: acc.co2 + (measurements.co2 || 0),
          temperature: acc.temperature + (measurements.temperature || 0),
          humidity: acc.humidity + (measurements.humidity || 0),
          aqi: acc.aqi + (measurements.aqi || 0),
        }
      }, { pm25: 0, pm10: 0, co2: 0, temperature: 0, humidity: 0, aqi: 0 })

      const count = sensorDataArray.length
      return {
        pm25: Math.round(totals.pm25 / count),
        pm10: Math.round(totals.pm10 / count),
        co2: Math.round(totals.co2 / count),
        temperature: Math.round(totals.temperature / count),
        humidity: Math.round(totals.humidity / count),
        aqi: Math.round(totals.aqi / count),
      }
    } catch (error) {
      console.error('Error calculating average metrics:', error)
      return {
        pm25: 'N/A',
        pm10: 'N/A',
        co2: 'N/A',
        temperature: 'N/A',
        humidity: 'N/A',
        aqi: 'N/A',
      }
    }
  }

  private getSeverityColor (severity: string): [number, number, number] {
    switch (severity) {
      case 'critical': { return [211, 47, 47]
      } // Red
      case 'warning': { return [245, 124, 0]
      } // Orange
      case 'error': { return [211, 47, 47]
      } // Red
      case 'info': { return [25, 118, 210]
      } // Blue
      default: { return [102, 102, 102]
      } // Gray
    }
  }
}

// Export function for easy use
export async function generateReportPDF (reportData: ReportData): Promise<Blob> {
  const generator = PDFGenerator.getInstance()
  return await generator.generateReportPDF(reportData)
}

// HTML to PDF conversion for complex layouts
export async function generateHTMLtoPDF (htmlContent: string, filename = 'report.pdf'): Promise<Blob> {
  try {
    // Create a temporary container
    const container = document.createElement('div')
    container.innerHTML = htmlContent
    container.style.width = '794px' // A4 width in pixels at 96 DPI
    container.style.padding = '40px'
    container.style.fontFamily = 'Arial, sans-serif'
    container.style.fontSize = '12px'
    container.style.lineHeight = '1.4'
    container.style.color = '#333'
    container.style.backgroundColor = '#fff'

    // Add to document temporarily
    container.style.position = 'absolute'
    container.style.top = '-9999px'
    container.style.left = '-9999px'
    document.body.append(container)

    // Convert to canvas
    const canvas = await html2canvas(container, {
      width: 794,
      height: 1123, // A4 height in pixels at 96 DPI
      scale: 2,
      useCORS: true,
      allowTaint: true,
    })

    // Remove temporary container
    container.remove()

    // Create PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    })

    const imgData = canvas.toDataURL('image/png')
    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = pdf.internal.pageSize.getHeight()

    let heightLeft = canvas.height
    let position = 0

    // Add pages as needed
    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight)
    heightLeft -= pdfHeight

    while (heightLeft >= 0) {
      position = heightLeft - canvas.height
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight)
      heightLeft -= pdfHeight
    }

    return pdf.output('blob')
  } catch (error) {
    console.error('HTML to PDF conversion error:', error)
    throw new Error(`Failed to convert HTML to PDF: ${error.message}`)
  }
}
