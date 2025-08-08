import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface DashboardWidget {
  id: string
  type: 'chart' | 'gauge' | 'metric' | 'map' | 'table' | 'custom'
  title: string
  size: 'small' | 'medium' | 'large' | 'xl'
  position: { x: number; y: number; w: number; h: number }
  config: Record<string, any>
  visible: boolean
  refreshInterval?: number
}

export interface DashboardLayout {
  id: string
  name: string
  description: string
  widgets: DashboardWidget[]
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface DashboardFilter {
  timeRange: '15m' | '1h' | '6h' | '24h' | '7d' | '30d'
  devices: string[]
  metrics: string[]
  severity: string[]
}

export interface DashboardTheme {
  id: string
  name: string
  colors: {
    primary: string
    secondary: string
    accent: string
    success: string
    warning: string
    error: string
    info: string
  }
  darkMode: boolean
}

export const useDashboardStore = defineStore('dashboard', () => {
  // State
  const currentLayout = ref<DashboardLayout | null>(null)
  const layouts = ref<DashboardLayout[]>([])
  const filters = ref<DashboardFilter>({
    timeRange: '1h',
    devices: [],
    metrics: ['pm25', 'aqi', 'temperature'],
    severity: ['critical', 'warning', 'error']
  })
  const editMode = ref(false)
  const selectedWidget = ref<string | null>(null)
  const customThemes = ref<DashboardTheme[]>([])
  const widgetData = ref<Map<string, any>>(new Map())
  const refreshTimers = ref<Map<string, NodeJS.Timeout>>(new Map())

  // Computed
  const visibleWidgets = computed(() => {
    return currentLayout.value?.widgets.filter(w => w.visible) || []
  })

  const hasCustomizations = computed(() => {
    return layouts.value.length > 1 || customThemes.value.length > 0
  })

  const widgetsByType = computed(() => {
    const widgets = visibleWidgets.value
    return {
      charts: widgets.filter(w => w.type === 'chart'),
      gauges: widgets.filter(w => w.type === 'gauge'),
      metrics: widgets.filter(w => w.type === 'metric'),
      maps: widgets.filter(w => w.type === 'map'),
      tables: widgets.filter(w => w.type === 'table'),
      custom: widgets.filter(w => w.type === 'custom')
    }
  })

  // Actions
  function createWidget(type: DashboardWidget['type'], config: Record<string, any> = {}): DashboardWidget {
    const id = `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const defaultPositions = {
      small: { w: 2, h: 2 },
      medium: { w: 4, h: 3 },
      large: { w: 6, h: 4 },
      xl: { w: 8, h: 5 }
    }

    return {
      id,
      type,
      title: config.title || `${type.charAt(0).toUpperCase() + type.slice(1)} Widget`,
      size: config.size || 'medium',
      position: { 
        x: 0, 
        y: 0, 
        ...defaultPositions[config.size || 'medium']
      },
      config: {
        refreshInterval: 5000,
        ...config
      },
      visible: true
    }
  }

  function addWidget(widget: DashboardWidget) {
    if (!currentLayout.value) return

    // Find available position
    const position = findAvailablePosition(widget.position.w, widget.position.h)
    widget.position = { ...widget.position, ...position }

    currentLayout.value.widgets.push(widget)
    saveCurrentLayout()
    setupWidgetRefresh(widget)
  }

  function removeWidget(widgetId: string) {
    if (!currentLayout.value) return

    const index = currentLayout.value.widgets.findIndex(w => w.id === widgetId)
    if (index !== -1) {
      currentLayout.value.widgets.splice(index, 1)
      saveCurrentLayout()
      clearWidgetRefresh(widgetId)
      widgetData.value.delete(widgetId)
    }
  }

  function updateWidget(widgetId: string, updates: Partial<DashboardWidget>) {
    if (!currentLayout.value) return

    const widget = currentLayout.value.widgets.find(w => w.id === widgetId)
    if (widget) {
      Object.assign(widget, updates)
      saveCurrentLayout()
      
      if (updates.config?.refreshInterval) {
        setupWidgetRefresh(widget)
      }
    }
  }

  function duplicateWidget(widgetId: string) {
    if (!currentLayout.value) return

    const originalWidget = currentLayout.value.widgets.find(w => w.id === widgetId)
    if (originalWidget) {
      const duplicatedWidget = {
        ...originalWidget,
        id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: `${originalWidget.title} (Copy)`,
        position: { 
          ...originalWidget.position, 
          x: originalWidget.position.x + originalWidget.position.w,
          y: originalWidget.position.y
        }
      }
      addWidget(duplicatedWidget)
    }
  }

  function findAvailablePosition(width: number, height: number): { x: number; y: number } {
    if (!currentLayout.value) return { x: 0, y: 0 }

    const gridCols = 12
    const occupiedPositions = new Set<string>()

    // Mark occupied positions
    currentLayout.value.widgets.forEach(widget => {
      for (let x = widget.position.x; x < widget.position.x + widget.position.w; x++) {
        for (let y = widget.position.y; y < widget.position.y + widget.position.h; y++) {
          occupiedPositions.add(`${x},${y}`)
        }
      }
    })

    // Find first available position
    for (let y = 0; y < 100; y++) {
      for (let x = 0; x <= gridCols - width; x++) {
        let canPlace = true
        
        for (let wx = x; wx < x + width && canPlace; wx++) {
          for (let wy = y; wy < y + height && canPlace; wy++) {
            if (occupiedPositions.has(`${wx},${wy}`)) {
              canPlace = false
            }
          }
        }

        if (canPlace) {
          return { x, y }
        }
      }
    }

    return { x: 0, y: 0 }
  }

  function createLayout(name: string, description: string = ''): DashboardLayout {
    const id = `layout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    return {
      id,
      name,
      description,
      widgets: [],
      isDefault: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  }

  function saveLayout(layout: DashboardLayout) {
    const existingIndex = layouts.value.findIndex(l => l.id === layout.id)
    
    layout.updatedAt = new Date().toISOString()
    
    if (existingIndex !== -1) {
      layouts.value[existingIndex] = layout
    } else {
      layouts.value.push(layout)
    }
    
    saveLayoutsToStorage()
  }

  function loadLayout(layoutId: string) {
    const layout = layouts.value.find(l => l.id === layoutId)
    if (layout) {
      currentLayout.value = { ...layout }
      setupAllWidgetRefreshes()
    }
  }

  function deleteLayout(layoutId: string) {
    const index = layouts.value.findIndex(l => l.id === layoutId)
    if (index !== -1 && !layouts.value[index].isDefault) {
      layouts.value.splice(index, 1)
      saveLayoutsToStorage()
      
      if (currentLayout.value?.id === layoutId) {
        const defaultLayout = layouts.value.find(l => l.isDefault)
        if (defaultLayout) {
          loadLayout(defaultLayout.id)
        }
      }
    }
  }

  function saveCurrentLayout() {
    if (currentLayout.value) {
      saveLayout(currentLayout.value)
    }
  }

  function toggleEditMode() {
    editMode.value = !editMode.value
    selectedWidget.value = null
  }

  function selectWidget(widgetId: string | null) {
    selectedWidget.value = widgetId
  }

  function updateFilters(newFilters: Partial<DashboardFilter>) {
    filters.value = { ...filters.value, ...newFilters }
    refreshAllWidgets()
  }

  function setupWidgetRefresh(widget: DashboardWidget) {
    clearWidgetRefresh(widget.id)
    
    if (widget.config.refreshInterval && widget.config.refreshInterval > 0) {
      const timer = setInterval(() => {
        refreshWidget(widget.id)
      }, widget.config.refreshInterval)
      
      refreshTimers.value.set(widget.id, timer)
    }
  }

  function clearWidgetRefresh(widgetId: string) {
    const timer = refreshTimers.value.get(widgetId)
    if (timer) {
      clearInterval(timer)
      refreshTimers.value.delete(widgetId)
    }
  }

  function setupAllWidgetRefreshes() {
    clearAllWidgetRefreshes()
    visibleWidgets.value.forEach(widget => {
      setupWidgetRefresh(widget)
    })
  }

  function clearAllWidgetRefreshes() {
    refreshTimers.value.forEach(timer => clearInterval(timer))
    refreshTimers.value.clear()
  }

  function refreshWidget(widgetId: string) {
    // This will be implemented to fetch specific widget data
    console.log(`Refreshing widget: ${widgetId}`)
  }

  function refreshAllWidgets() {
    visibleWidgets.value.forEach(widget => {
      refreshWidget(widget.id)
    })
  }

  function exportLayout(layoutId: string) {
    const layout = layouts.value.find(l => l.id === layoutId)
    if (layout) {
      const exportData = {
        layout,
        exportedAt: new Date().toISOString(),
        version: '1.0'
      }
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
        type: 'application/json' 
      })
      
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `dashboard_layout_${layout.name.replace(/\s+/g, '_')}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
  }

  function importLayout(file: File): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string)
          
          if (data.layout && data.version) {
            const importedLayout = {
              ...data.layout,
              id: `layout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              name: `${data.layout.name} (Imported)`,
              isDefault: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
            
            saveLayout(importedLayout)
            resolve(true)
          } else {
            reject(new Error('Invalid layout file format'))
          }
        } catch (error) {
          reject(new Error('Failed to parse layout file'))
        }
      }
      
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  }

  function saveLayoutsToStorage() {
    localStorage.setItem('iot_dashboard_layouts', JSON.stringify(layouts.value))
  }

  function loadLayoutsFromStorage() {
    const stored = localStorage.getItem('iot_dashboard_layouts')
    if (stored) {
      try {
        layouts.value = JSON.parse(stored)
      } catch (error) {
        console.error('Failed to load layouts from storage:', error)
        initializeDefaultLayout()
      }
    } else {
      initializeDefaultLayout()
    }
    
    // Load default layout
    const defaultLayout = layouts.value.find(l => l.isDefault)
    if (defaultLayout) {
      loadLayout(defaultLayout.id)
    }
  }

  function initializeDefaultLayout() {
    const defaultLayout: DashboardLayout = {
      id: 'default_layout',
      name: 'Default Dashboard',
      description: 'Default IoT dashboard layout with essential widgets',
      isDefault: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      widgets: [
        {
          id: 'aqi_gauge',
          type: 'gauge',
          title: 'Air Quality Index',
          size: 'medium',
          position: { x: 0, y: 0, w: 4, h: 3 },
          config: {
            metric: 'aqi',
            refreshInterval: 3000,
            thresholds: [
              { value: 50, color: 'success', label: 'Good' },
              { value: 100, color: 'warning', label: 'Moderate' },
              { value: 150, color: 'orange', label: 'Unhealthy for Sensitive' },
              { value: 200, color: 'error', label: 'Unhealthy' },
              { value: 300, color: 'purple', label: 'Very Unhealthy' }
            ]
          },
          visible: true
        },
        {
          id: 'environmental_metrics',
          type: 'metric',
          title: 'Environmental Metrics',
          size: 'medium',
          position: { x: 4, y: 0, w: 4, h: 3 },
          config: {
            metrics: ['temperature', 'humidity', 'pressure'],
            refreshInterval: 5000
          },
          visible: true
        },
        {
          id: 'health_score',
          type: 'metric',
          title: 'Health Impact Score',
          size: 'medium',
          position: { x: 8, y: 0, w: 4, h: 3 },
          config: {
            metric: 'healthScore',
            refreshInterval: 5000
          },
          visible: true
        },
        {
          id: 'realtime_chart',
          type: 'chart',
          title: 'Real-time Trends',
          size: 'large',
          position: { x: 0, y: 3, w: 8, h: 4 },
          config: {
            chartType: 'line',
            metrics: ['pm25', 'aqi', 'co2'],
            timeRange: '1h',
            refreshInterval: 3000
          },
          visible: true
        },
        {
          id: 'device_map',
          type: 'map',
          title: 'Device Locations',
          size: 'medium',
          position: { x: 8, y: 3, w: 4, h: 4 },
          config: {
            mapType: 'satellite',
            showHeatmap: true,
            refreshInterval: 10000
          },
          visible: true
        }
      ]
    }
    
    layouts.value = [defaultLayout]
    saveLayoutsToStorage()
  }

  function resetToDefaults() {
    clearAllWidgetRefreshes()
    layouts.value = []
    currentLayout.value = null
    widgetData.value.clear()
    initializeDefaultLayout()
  }

  // Initialize
  loadLayoutsFromStorage()

  return {
    // State
    currentLayout,
    layouts,
    filters,
    editMode,
    selectedWidget,
    customThemes,
    widgetData,

    // Computed
    visibleWidgets,
    hasCustomizations,
    widgetsByType,

    // Actions
    createWidget,
    addWidget,
    removeWidget,
    updateWidget,
    duplicateWidget,
    createLayout,
    saveLayout,
    loadLayout,
    deleteLayout,
    saveCurrentLayout,
    toggleEditMode,
    selectWidget,
    updateFilters,
    setupWidgetRefresh,
    clearWidgetRefresh,
    setupAllWidgetRefreshes,
    clearAllWidgetRefreshes,
    refreshWidget,
    refreshAllWidgets,
    exportLayout,
    importLayout,
    resetToDefaults
  }
})
