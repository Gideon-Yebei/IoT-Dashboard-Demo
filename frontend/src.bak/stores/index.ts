// Utilities
import { createPinia } from 'pinia'

// Import all stores
export { useAppStore } from './app'
export { useNavigationStore } from './navigation'
export { useSystemStore } from './system'
export { useThemeStore } from './theme'
export { useDeviceStore } from './devices'
export { useAlertStore } from './alerts'
export { useNotificationStore } from './notifications'

// Create and export pinia instance
export const pinia = createPinia()

export default pinia
