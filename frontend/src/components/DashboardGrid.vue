<template>
  <div class="dashboard-grid" :class="{ 'edit-mode': editMode, 'show-grid': showGrid }">
    <!-- Grid Background -->
    <div v-if="showGrid && editMode" class="grid-background" />
    
    <!-- Widgets -->
    <TransitionGroup name="widget" tag="div" class="widgets-container">
      <DashboardWidget
        v-for="widget in visibleWidgets"
        :key="widget.id"
        :widget="widget"
        :data="getWidgetData(widget.id)"
        :loading="getWidgetLoading(widget.id)"
        :error="getWidgetError(widget.id)"
        :edit-mode="editMode"
        :is-selected="selectedWidget === widget.id"
        :last-updated="getWidgetLastUpdated(widget.id)"
        :style="getWidgetStyle(widget)"
        @configure="configureWidget(widget.id)"
        @duplicate="duplicateWidget(widget.id)"
        @remove="removeWidget(widget.id)"
        @refresh="refreshWidget(widget.id)"
        @retry="refreshWidget(widget.id)"
        @move="moveWidget(widget.id, $event)"
        @resize="resizeWidget(widget.id, $event)"
        @select="selectWidget(widget.id)"
      >
        <template #default="{ data, config }">
          <component 
            :is="getWidgetComponent(widget.type)" 
            :data="data"
            :config="config"
            :widget="widget"
          />
        </template>
      </DashboardWidget>
    </TransitionGroup>

    <!-- Add Widget Overlay (Edit Mode) -->
    <div v-if="editMode && visibleWidgets.length === 0" class="empty-grid-overlay">
      <div class="empty-grid-content">
        <v-icon icon="mdi-view-dashboard-outline" size="64" color="primary" class="mb-4" />
        <h3 class="text-h6 mb-2">Start Building Your Dashboard</h3>
        <p class="text-body-2 text-medium-emphasis mb-4">
          Add widgets to create your custom IoT monitoring dashboard
        </p>
        <v-btn 
          color="primary" 
          variant="elevated" 
          prepend-icon="mdi-plus"
          @click="$emit('add-widget')"
        >
          Add Your First Widget
        </v-btn>
      </div>
    </div>

    <!-- Grid Drop Zones (Edit Mode) -->
    <div v-if="editMode && showDropZones" class="drop-zones">
      <div
        v-for="zone in dropZones"
        :key="`zone-${zone.x}-${zone.y}`"
        class="drop-zone"
        :class="{ 'active': zone.active }"
        :style="getDropZoneStyle(zone)"
        @drop="handleDrop(zone, $event)"
        @dragover.prevent
        @dragenter="zone.active = true"
        @dragleave="zone.active = false"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useDashboardStore, type DashboardWidget } from '~/stores/dashboard'
import DashboardWidget from './DashboardWidget.vue'

// Widget Components (dynamically imported)
import ChartWidget from './widgets/ChartWidget.vue'
import GaugeWidget from './widgets/GaugeWidget.vue'
import MetricWidget from './widgets/MetricWidget.vue'
import MapWidget from './widgets/MapWidget.vue'
import TableWidget from './widgets/TableWidget.vue'
import CustomWidget from './widgets/CustomWidget.vue'

interface Props {
  editMode?: boolean
  showGrid?: boolean
  gridSize?: number
  columns?: number
  rowHeight?: number
  margin?: number
}

interface Emits {
  (e: 'add-widget'): void
  (e: 'configure-widget', widgetId: string): void
  (e: 'widget-moved', widgetId: string, position: { x: number; y: number }): void
  (e: 'widget-resized', widgetId: string, size: { w: number; h: number }): void
}

const props = withDefaults(defineProps<Props>(), {
  editMode: false,
  showGrid: false,
  gridSize: 24,
  columns: 12,
  rowHeight: 100,
  margin: 16
})

const emit = defineEmits<Emits>()

const dashboardStore = useDashboardStore()

// Component mapping
const widgetComponents = {
  chart: ChartWidget,
  gauge: GaugeWidget,
  metric: MetricWidget,
  map: MapWidget,
  table: TableWidget,
  custom: CustomWidget
}

// State
const selectedWidget = ref<string | null>(null)
const widgetData = ref(new Map())
const widgetLoading = ref(new Map())
const widgetErrors = ref(new Map())
const widgetLastUpdated = ref(new Map())
const showDropZones = ref(false)
const dropZones = ref<Array<{ x: number; y: number; w: number; h: number; active: boolean }>>([])

// Computed
const visibleWidgets = computed(() => {
  return dashboardStore.visibleWidgets
})

const gridStyle = computed(() => {
  return {
    '--grid-size': `${props.gridSize}px`,
    '--columns': props.columns,
    '--row-height': `${props.rowHeight}px`,
    '--margin': `${props.margin}px`
  }
})

// Methods
function getWidgetComponent(type: string) {
  return widgetComponents[type as keyof typeof widgetComponents] || CustomWidget
}

function getWidgetStyle(widget: DashboardWidget) {
  const { x, y, w, h } = widget.position
  
  return {
    gridColumn: `${x + 1} / span ${w}`,
    gridRow: `${y + 1} / span ${h}`,
    '--widget-x': x,
    '--widget-y': y,
    '--widget-w': w,
    '--widget-h': h
  }
}

function getDropZoneStyle(zone: any) {
  return {
    gridColumn: `${zone.x + 1} / span ${zone.w}`,
    gridRow: `${zone.y + 1} / span ${zone.h}`
  }
}

function getWidgetData(widgetId: string) {
  return widgetData.value.get(widgetId)
}

function getWidgetLoading(widgetId: string): boolean {
  return widgetLoading.value.get(widgetId) || false
}

function getWidgetError(widgetId: string): string | null {
  return widgetErrors.value.get(widgetId) || null
}

function getWidgetLastUpdated(widgetId: string): Date | null {
  return widgetLastUpdated.value.get(widgetId) || null
}

function selectWidget(widgetId: string) {
  selectedWidget.value = selectedWidget.value === widgetId ? null : widgetId
  dashboardStore.selectWidget(selectedWidget.value)
}

function configureWidget(widgetId: string) {
  emit('configure-widget', widgetId)
}

function duplicateWidget(widgetId: string) {
  dashboardStore.duplicateWidget(widgetId)
}

function removeWidget(widgetId: string) {
  dashboardStore.removeWidget(widgetId)
  if (selectedWidget.value === widgetId) {
    selectedWidget.value = null
    dashboardStore.selectWidget(null)
  }
}

function moveWidget(widgetId: string, position: { x: number; y: number }) {
  const widget = visibleWidgets.value.find(w => w.id === widgetId)
  if (widget) {
    // Check for collisions and adjust position if needed
    const adjustedPosition = findValidPosition(position, widget.position.w, widget.position.h, widgetId)
    
    dashboardStore.updateWidget(widgetId, {
      position: { ...widget.position, ...adjustedPosition }
    })
    
    emit('widget-moved', widgetId, adjustedPosition)
  }
}

function resizeWidget(widgetId: string, size: { w: number; h: number }) {
  const widget = visibleWidgets.value.find(w => w.id === widgetId)
  if (widget) {
    // Ensure minimum size constraints
    const minSize = getMinimumSize(widget.type)
    const adjustedSize = {
      w: Math.max(size.w, minSize.w),
      h: Math.max(size.h, minSize.h)
    }
    
    dashboardStore.updateWidget(widgetId, {
      position: { ...widget.position, ...adjustedSize }
    })
    
    emit('widget-resized', widgetId, adjustedSize)
  }
}

function getMinimumSize(widgetType: string): { w: number; h: number } {
  const minimumSizes = {
    gauge: { w: 2, h: 2 },
    metric: { w: 2, h: 1 },
    chart: { w: 3, h: 2 },
    map: { w: 3, h: 3 },
    table: { w: 4, h: 3 },
    custom: { w: 2, h: 2 }
  }
  
  return minimumSizes[widgetType as keyof typeof minimumSizes] || { w: 2, h: 2 }
}

function findValidPosition(
  desiredPosition: { x: number; y: number },
  width: number,
  height: number,
  excludeWidgetId?: string
): { x: number; y: number } {
  const { x, y } = desiredPosition
  
  // Ensure position is within grid bounds
  const maxX = Math.max(0, props.columns - width)
  const adjustedX = Math.max(0, Math.min(x, maxX))
  const adjustedY = Math.max(0, y)
  
  // Check for collisions with other widgets
  const occupiedPositions = new Set<string>()
  
  visibleWidgets.value.forEach(widget => {
    if (widget.id === excludeWidgetId) return
    
    for (let wx = widget.position.x; wx < widget.position.x + widget.position.w; wx++) {
      for (let wy = widget.position.y; wy < widget.position.y + widget.position.h; wy++) {
        occupiedPositions.add(`${wx},${wy}`)
      }
    }
  })
  
  // Find first available position starting from desired position
  for (let testY = adjustedY; testY < adjustedY + 10; testY++) {
    for (let testX = 0; testX <= maxX; testX++) {
      let canPlace = true
      
      for (let wx = testX; wx < testX + width && canPlace; wx++) {
        for (let wy = testY; wy < testY + height && canPlace; wy++) {
          if (occupiedPositions.has(`${wx},${wy}`)) {
            canPlace = false
          }
        }
      }
      
      if (canPlace) {
        return { x: testX, y: testY }
      }
    }
  }
  
  return { x: adjustedX, y: adjustedY }
}

async function refreshWidget(widgetId: string) {
  const widget = visibleWidgets.value.find(w => w.id === widgetId)
  if (!widget) return
  
  try {
    widgetLoading.value.set(widgetId, true)
    widgetErrors.value.set(widgetId, null)
    
    // Simulate data fetching (replace with actual API calls)
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Generate mock data based on widget type and config
    const mockData = generateMockData(widget)
    widgetData.value.set(widgetId, mockData)
    widgetLastUpdated.value.set(widgetId, new Date())
    
  } catch (error) {
    console.error(`Failed to refresh widget ${widgetId}:`, error)
    widgetErrors.value.set(widgetId, error instanceof Error ? error.message : 'Failed to load data')
  } finally {
    widgetLoading.value.set(widgetId, false)
  }
}

function generateMockData(widget: DashboardWidget) {
  switch (widget.type) {
    case 'gauge':
      return {
        value: Math.random() * 100,
        max: 100,
        unit: widget.config.unit || '',
        status: 'normal'
      }
    
    case 'metric':
      return {
        value: Math.random() * 1000,
        change: (Math.random() - 0.5) * 20,
        trend: Math.random() > 0.5 ? 'up' : 'down'
      }
    
    case 'chart':
      const points = []
      for (let i = 0; i < 24; i++) {
        points.push({
          x: new Date(Date.now() - (24 - i) * 60 * 60 * 1000),
          y: Math.random() * 100
        })
      }
      return { points }
    
    default:
      return {}
  }
}

function generateDropZones() {
  if (!props.editMode) return
  
  const zones = []
  const maxRows = Math.max(10, Math.max(...visibleWidgets.value.map(w => w.position.y + w.position.h)) + 2)
  
  for (let y = 0; y < maxRows; y++) {
    for (let x = 0; x < props.columns; x++) {
      // Check if this position is occupied
      const isOccupied = visibleWidgets.value.some(widget => {
        return (
          x >= widget.position.x &&
          x < widget.position.x + widget.position.w &&
          y >= widget.position.y &&
          y < widget.position.y + widget.position.h
        )
      })
      
      if (!isOccupied) {
        zones.push({ x, y, w: 1, h: 1, active: false })
      }
    }
  }
  
  dropZones.value = zones
}

function handleDrop(zone: any, event: DragEvent) {
  zone.active = false
  // Handle widget drop logic here
  console.log('Widget dropped at:', zone)
}

// Lifecycle
onMounted(() => {
  // Initialize widget data
  visibleWidgets.value.forEach(widget => {
    refreshWidget(widget.id)
  })
  
  generateDropZones()
})

onUnmounted(() => {
  // Cleanup
})

// Watch for layout changes
dashboardStore.$subscribe((mutation, state) => {
  if (mutation.events?.some((e: any) => e.key === 'visibleWidgets')) {
    generateDropZones()
  }
})
</script>

<style scoped>
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(var(--columns), 1fr);
  grid-auto-rows: minmax(var(--row-height), auto);
  gap: var(--margin);
  padding: var(--margin);
  min-height: 100%;
  position: relative;
  transition: all 0.3s ease;
}

.dashboard-grid.show-grid {
  background-image: 
    linear-gradient(to right, rgba(var(--v-border-color), 0.1) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(var(--v-border-color), 0.1) 1px, transparent 1px);
  background-size: calc(100% / var(--columns)) var(--row-height);
}

.grid-background {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.3;
  background-image: 
    linear-gradient(to right, rgba(var(--v-theme-primary), 0.1) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(var(--v-theme-primary), 0.1) 1px, transparent 1px);
  background-size: calc(100% / var(--columns)) var(--row-height);
  transition: opacity 0.3s ease;
}

.dashboard-grid.edit-mode .grid-background {
  opacity: 0.5;
}

.widgets-container {
  display: contents;
}

.empty-grid-overlay {
  grid-column: 1 / -1;
  grid-row: 1 / span 4;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(var(--v-theme-surface), 0.8);
  backdrop-filter: blur(10px);
  border: 2px dashed rgba(var(--v-theme-primary), 0.3);
  border-radius: 24px;
  margin: 24px;
}

.empty-grid-content {
  text-align: center;
  padding: 48px 24px;
}

.drop-zones {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(var(--columns), 1fr);
  grid-auto-rows: minmax(var(--row-height), auto);
  gap: var(--margin);
  padding: var(--margin);
  pointer-events: none;
}

.drop-zone {
  pointer-events: all;
  border: 2px dashed transparent;
  border-radius: 8px;
  transition: all 0.2s ease;
  background: rgba(var(--v-theme-primary), 0.05);
  opacity: 0;
}

.drop-zone.active {
  opacity: 1;
  border-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.1);
  transform: scale(1.02);
}

/* Widget transition animations */
.widget-move,
.widget-enter-active,
.widget-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.widget-enter-from {
  opacity: 0;
  transform: scale(0.8) translateY(20px);
}

.widget-leave-to {
  opacity: 0;
  transform: scale(0.8) translateY(-20px);
}

.widget-leave-active {
  position: absolute;
}

/* Responsive adjustments */
@media (max-width: 1200px) {
  .dashboard-grid {
    grid-template-columns: repeat(8, 1fr);
  }
}

@media (max-width: 768px) {
  .dashboard-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    padding: 12px;
  }
}

@media (max-width: 480px) {
  .dashboard-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
    padding: 8px;
  }
}
</style>
