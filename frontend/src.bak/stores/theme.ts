import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useTheme } from 'vuetify'

interface ThemeConfig {
	primary: string
	secondary: string
	accent: string
	error: string
	warning: string
	info: string
	success: string
}

const lightTheme: ThemeConfig = {
	primary: '#1976D2',
	secondary: '#424242',
	accent: '#82B1FF',
	error: '#FF5252',
	warning: '#FFC107',
	info: '#2196F3',
	success: '#4CAF50'
}

const darkTheme: ThemeConfig = {
	primary: '#2196F3',
	secondary: '#616161',
	accent: '#FF4081',
	error: '#FF5252',
	warning: '#FF9800',
	info: '#00BCD4',
	success: '#4CAF50'
}

export const useThemeStore = defineStore('theme', () => {
	// Get Vuetify theme
	const theme = useTheme()

	// State
	const isDark = ref(false)
	const customThemes = ref<Record<string, ThemeConfig>>({
		light: lightTheme,
		dark: darkTheme,
		ocean: {
			primary: '#006064',
			secondary: '#00838F',
			accent: '#00ACC1',
			error: '#E91E63',
			warning: '#FF6F00',
			info: '#0277BD',
			success: '#00C853'
		},
		sunset: {
			primary: '#D84315',
			secondary: '#FF5722',
			accent: '#FF9800',
			error: '#F44336',
			warning: '#FF9800',
			info: '#03A9F4',
			success: '#8BC34A'
		},
		nature: {
			primary: '#2E7D32',
			secondary: '#388E3C',
			accent: '#4CAF50',
			error: '#D32F2F',
			warning: '#F57C00',
			info: '#1976D2',
			success: '#388E3C'
		}
	})

	const currentThemeName = ref<string>('light')
	const fontSize = ref<'small' | 'medium' | 'large'>('medium')
	const compactMode = ref(false)
	const animations = ref(true)

	// Computed
	const currentTheme = computed(() => customThemes.value[currentThemeName.value] || lightTheme)

	// Actions
	const toggleTheme = () => {
		isDark.value = !isDark.value
		currentThemeName.value = isDark.value ? 'dark' : 'light'
		applyTheme()
		saveThemePreference()
	}

	const setTheme = (themeName: string) => {
		if (customThemes.value[themeName]) {
			currentThemeName.value = themeName
			isDark.value = themeName === 'dark'
			applyTheme()
			saveThemePreference()
		}
	}

	const applyTheme = () => {
		theme.global.name.value = isDark.value ? 'dark' : 'light'

		// Apply custom colors
		const themeConfig = currentTheme.value
		Object.entries(themeConfig).forEach(([key, color]) => {
			document.documentElement.style.setProperty(`--v-theme-${key}`, color)
		})

		// Apply font size
		const fontSizes = {
			small: '14px',
			medium: '16px',
			large: '18px'
		}
		document.documentElement.style.setProperty('--app-font-size', fontSizes[fontSize.value])

		// Apply compact mode
		document.documentElement.classList.toggle('compact-mode', compactMode.value)

		// Apply animations preference
		document.documentElement.classList.toggle('reduced-motion', !animations.value)
	}

	const setFontSize = (size: 'small' | 'medium' | 'large') => {
		fontSize.value = size
		applyTheme()
		saveThemePreference()
	}

	const setCompactMode = (compact: boolean) => {
		compactMode.value = compact
		applyTheme()
		saveThemePreference()
	}

	const setAnimations = (enabled: boolean) => {
		animations.value = enabled
		applyTheme()
		saveThemePreference()
	}

	const addCustomTheme = (name: string, config: ThemeConfig) => {
		customThemes.value[name] = config
		saveThemePreference()
	}

	const removeCustomTheme = (name: string) => {
		if (name !== 'light' && name !== 'dark') {
			delete customThemes.value[name]
			if (currentThemeName.value === name) {
				setTheme('light')
			}
			saveThemePreference()
		}
	}

	const loadThemePreference = () => {
		try {
			const saved = localStorage.getItem('theme-preferences')
			if (saved) {
				const preferences = JSON.parse(saved)
				isDark.value = preferences.isDark || false
				currentThemeName.value = preferences.currentTheme || 'light'
				fontSize.value = preferences.fontSize || 'medium'
				compactMode.value = preferences.compactMode || false
				animations.value = preferences.animations !== false

				if (preferences.customThemes) {
					customThemes.value = { ...customThemes.value, ...preferences.customThemes }
				}

				applyTheme()
			}
		} catch (error) {
			console.error('Failed to load theme preferences:', error)
		}
	}

	const saveThemePreference = () => {
		try {
			const preferences = {
				isDark: isDark.value,
				currentTheme: currentThemeName.value,
				fontSize: fontSize.value,
				compactMode: compactMode.value,
				animations: animations.value,
				customThemes: Object.fromEntries(
					Object.entries(customThemes.value).filter(([key]) =>
						!['light', 'dark', 'ocean', 'sunset', 'nature'].includes(key)
					)
				)
			}
			localStorage.setItem('theme-preferences', JSON.stringify(preferences))
		} catch (error) {
			console.error('Failed to save theme preferences:', error)
		}
	}

	const resetToDefaults = () => {
		isDark.value = false
		currentThemeName.value = 'light'
		fontSize.value = 'medium'
		compactMode.value = false
		animations.value = true
		applyTheme()
		saveThemePreference()
	}

	return {
		// State
		isDark,
		customThemes,
		currentThemeName,
		fontSize,
		compactMode,
		animations,

		// Computed
		currentTheme,

		// Actions
		toggleTheme,
		setTheme,
		setFontSize,
		setCompactMode,
		setAnimations,
		addCustomTheme,
		removeCustomTheme,
		loadThemePreference,
		saveThemePreference,
		resetToDefaults
	}
})
