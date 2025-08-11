/**
 * main.ts
 *
 * Bootstraps Vuetify and other plugins then mounts the App`
 */

// Plugins
import { registerPlugins } from '@/plugins'

// Components
import App from './App.vue'

// Composables
import { createApp } from 'vue'

// Styles
import 'unfonts.css'

// Create app instance
const app = createApp(App)

// Register plugins (Vuetify, Router, etc.)
registerPlugins(app)

// Mount app
app.mount('#app')

// Initialize stores after app is mounted
app.config.globalProperties.$nextTick(() => {
	// Import stores after app is ready
	import('./stores/system').then(({ useSystemStore }) => {
		const systemStore = useSystemStore()
		systemStore.initializeConnection()
	})

	import('./stores/devices').then(({ useDeviceStore }) => {
		const deviceStore = useDeviceStore()
		deviceStore.fetchDevices()
	})

	import('./stores/theme').then(({ useThemeStore }) => {
		const themeStore = useThemeStore()
		themeStore.loadThemePreference()
	})
})
