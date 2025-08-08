<template>
  <div class="dashboard-widget" :class="{ 'edit-mode': editMode, 'selected': isSelected }" ref="widgetRef">
    <!-- Widget Header -->
    <div class="widget-header" @mousedown="handleDragStart" v-if="!hideHeader">
      <div class="widget-title-section">
        <v-icon v-if="widget.config.icon" :icon="widget.config.icon" size="16" class="me-2" />
        <span class="widget-title">{{ widget.title }}</span>
        <v-chip 
          v-if="lastUpdated" 
          size="x-small" 
          color="success" 
          variant="outlined"
          class="ms-2"
        >
          {{ formatLastUpdate(lastUpdated) }}
        </v-chip>
      </div>

      <div class="widget-actions" v-if="editMode">
        <v-menu location="bottom">
          <template #activator="{ props }">
            <v-btn 
              v-bind="props" 
              icon="mdi-dots-vertical" 
              size="x-small" 
              variant="text"
              @click.stop
            />
          </template>
          <v-list density="compact">
            <v-list-item @click="$emit('configure')" prepend-icon="mdi-cog">
              <v-list-item-title>Configure</v-list-item-title>
            </v-list-item>
            <v-list-item @click="$emit('duplicate')" prepend-icon="mdi-content-duplicate">
              <v-list-item-title>Duplicate</v-list-item-title>
            </v-list-item>
            <v-list-item @click="$emit('refresh')" prepend-icon="mdi-refresh">
              <v-list-item-title>Refresh</v-list-item-title>
            </v-list-item>
            <v-divider />
            <v-list-item @click="$emit('remove')" prepend-icon="mdi-delete" class="text-error">
              <v-list-item-title>Remove</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-menu>
      </div>
    </div>

    <!-- Widget Content -->
    <div class="widget-content" :class="{ 'no-header': hideHeader }">
      <!-- Loading State -->
      <div v-if="loading" class="widget-loading">
        <v-progress-circular indeterminate color="primary" size="32" />
        <div class="text-caption mt-2">Loading...</div>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="widget-error">
        <v-icon icon="mdi-alert-circle" color="error" size="32" />
        <div class="text-caption mt-2 text-error">{{ error }}</div>
        <v-btn size="small" variant="outlined" @click="$emit('retry')" class="mt-2">
          Retry
        </v-btn>
      </div>

      <!-- Widget Content -->
      <div v-else class="widget-body">
        <slot :data="data" :config="widget.config" />
      </div>
    </div>

    <!-- Resize Handles (Edit Mode) -->
    <div v-if="editMode" class="resize-handles">
      <div class="resize-handle resize-se" @mousedown="handleResizeStart('se')" />
      <div class="resize-handle resize-s" @mousedown="handleResizeStart('s')" />
      <div class="resize-handle resize-e" @mousedown="handleResizeStart('e')" />
    </div>

    <!-- Selection Indicator -->
    <div v-if="isSelected && editMode" class="selection-indicator">
      <div class="selection-border" />
      <div class="selection-corner selection-corner-tl" />
      <div class="selection-corner selection-corner-tr" />
      <div class="selection-corner selection-corner-bl" />
      <div class="selection-corner selection-corner-br" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import type { DashboardWidget } from '~/stores/dashboard'

interface Props {
  widget: DashboardWidget
  data?: any
  loading?: boolean
  error?: string | null
  editMode?: boolean
  isSelected?: boolean
  hideHeader?: boolean
  lastUpdated?: Date | null
}

interface Emits {
  (e: 'configure'): void
  (e: 'duplicate'): void
  (e: 'remove'): void
  (e: 'refresh'): void
  (e: 'retry'): void
  (e: 'move', position: { x: number; y: number }): void
  (e: 'resize', size: { w: number; h: number }): void
  (e: 'select'): void
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  error: null,
  editMode: false,
  isSelected: false,
  hideHeader: false,
  lastUpdated: null
})

const emit = defineEmits<Emits>()

const widgetRef = ref<HTMLElement>()
const isDragging = ref(false)
const isResizing = ref(false)
const resizeDirection = ref<string>('')
const dragStartPos = ref({ x: 0, y: 0 })
const initialPos = ref({ x: 0, y: 0 })
const initialSize = ref({ w: 0, h: 0 })

const formatLastUpdate = (date: Date): string => {
  const diff = Date.now() - date.getTime()
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)

  if (seconds < 60) return `${seconds}s ago`
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return date.toLocaleDateString()
}

const handleDragStart = (e: MouseEvent) => {
  if (!props.editMode) return
  
  e.preventDefault()
  isDragging.value = true
  dragStartPos.value = { x: e.clientX, y: e.clientY }
  initialPos.value = { x: props.widget.position.x, y: props.widget.position.y }
  
  emit('select')
  
  document.addEventListener('mousemove', handleDragMove)
  document.addEventListener('mouseup', handleDragEnd)
}

const handleDragMove = (e: MouseEvent) => {
  if (!isDragging.value) return
  
  const deltaX = e.clientX - dragStartPos.value.x
  const deltaY = e.clientY - dragStartPos.value.y
  
  const gridSize = 24 // Pixels per grid unit
  const newX = Math.max(0, initialPos.value.x + Math.round(deltaX / gridSize))
  const newY = Math.max(0, initialPos.value.y + Math.round(deltaY / gridSize))
  
  emit('move', { x: newX, y: newY })
}

const handleDragEnd = () => {
  isDragging.value = false
  document.removeEventListener('mousemove', handleDragMove)
  document.removeEventListener('mouseup', handleDragEnd)
}

const handleResizeStart = (direction: string) => (e: MouseEvent) => {
  if (!props.editMode) return
  
  e.preventDefault()
  e.stopPropagation()
  
  isResizing.value = true
  resizeDirection.value = direction
  dragStartPos.value = { x: e.clientX, y: e.clientY }
  initialSize.value = { w: props.widget.position.w, h: props.widget.position.h }
  
  document.addEventListener('mousemove', handleResizeMove)
  document.addEventListener('mouseup', handleResizeEnd)
}

const handleResizeMove = (e: MouseEvent) => {
  if (!isResizing.value) return
  
  const deltaX = e.clientX - dragStartPos.value.x
  const deltaY = e.clientY - dragStartPos.value.y
  
  const gridSize = 24
  let newW = initialSize.value.w
  let newH = initialSize.value.h
  
  if (resizeDirection.value.includes('e')) {
    newW = Math.max(1, initialSize.value.w + Math.round(deltaX / gridSize))
  }
  if (resizeDirection.value.includes('s')) {
    newH = Math.max(1, initialSize.value.h + Math.round(deltaY / gridSize))
  }
  
  emit('resize', { w: newW, h: newH })
}

const handleResizeEnd = () => {
  isResizing.value = false
  resizeDirection.value = ''
  document.removeEventListener('mousemove', handleResizeMove)
  document.removeEventListener('mouseup', handleResizeEnd)
}

const handleWidgetClick = () => {
  if (props.editMode && !isDragging.value && !isResizing.value) {
    emit('select')
  }
}

onMounted(() => {
  if (widgetRef.value) {
    widgetRef.value.addEventListener('click', handleWidgetClick)
  }
})

onUnmounted(() => {
  if (widgetRef.value) {
    widgetRef.value.removeEventListener('click', handleWidgetClick)
  }
  document.removeEventListener('mousemove', handleDragMove)
  document.removeEventListener('mouseup', handleDragEnd)
  document.removeEventListener('mousemove', handleResizeMove)
  document.removeEventListener('mouseup', handleResizeEnd)
})
</script>

<style scoped>
.dashboard-widget {
  position: relative;
  background: rgba(var(--v-theme-surface), 0.9);
  border: 1px solid rgba(var(--v-border-color), 0.2);
  border-radius: 16px;
  backdrop-filter: blur(10px);
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  height: 100%;
  display: flex;
  flex-direction: column;
}

.dashboard-widget:hover {
  border-color: rgba(var(--v-theme-primary), 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.dashboard-widget.edit-mode {
  cursor: move;
}

.dashboard-widget.edit-mode:hover {
  border-color: rgba(var(--v-theme-primary), 0.5);
  box-shadow: 0 12px 40px rgba(var(--v-theme-primary), 0.2);
}

.dashboard-widget.selected {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: 0 0 0 2px rgba(var(--v-theme-primary), 0.3);
}

.widget-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.1);
  background: rgba(var(--v-theme-surface), 0.5);
  cursor: move;
  user-select: none;
}

.widget-title-section {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}

.widget-title {
  font-weight: 600;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), 0.87);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.widget-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.dashboard-widget:hover .widget-actions {
  opacity: 1;
}

.widget-content {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.widget-content.no-header {
  border-radius: 16px;
}

.widget-body {
  flex: 1;
  padding: 16px;
  overflow: auto;
}

.widget-loading,
.widget-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  color: rgba(var(--v-theme-on-surface), 0.6);
}

.resize-handles {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.resize-handle {
  position: absolute;
  pointer-events: all;
  background: rgb(var(--v-theme-primary));
  opacity: 0;
  transition: opacity 0.2s ease;
}

.dashboard-widget.edit-mode:hover .resize-handle {
  opacity: 0.7;
}

.resize-handle:hover {
  opacity: 1 !important;
}

.resize-se {
  bottom: 0;
  right: 0;
  width: 12px;
  height: 12px;
  cursor: se-resize;
}

.resize-s {
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 4px;
  cursor: s-resize;
}

.resize-e {
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 20px;
  cursor: e-resize;
}

.selection-indicator {
  position: absolute;
  inset: -2px;
  pointer-events: none;
}

.selection-border {
  position: absolute;
  inset: 0;
  border: 2px solid rgb(var(--v-theme-primary));
  border-radius: 18px;
  background: rgba(var(--v-theme-primary), 0.1);
}

.selection-corner {
  position: absolute;
  width: 8px;
  height: 8px;
  background: rgb(var(--v-theme-primary));
  border: 2px solid white;
  border-radius: 50%;
}

.selection-corner-tl {
  top: -4px;
  left: -4px;
}

.selection-corner-tr {
  top: -4px;
  right: -4px;
}

.selection-corner-bl {
  bottom: -4px;
  left: -4px;
}

.selection-corner-br {
  bottom: -4px;
  right: -4px;
}

/* Animation classes */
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

/* Responsive adjustments */
@media (max-width: 768px) {
  .widget-header {
    padding: 8px 12px;
  }
  
  .widget-body {
    padding: 12px;
  }
  
  .widget-title {
    font-size: 0.8rem;
  }
  
  .resize-handle {
    opacity: 0.8;
  }
}
</style>
