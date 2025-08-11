import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useNavigationStore = defineStore('navigation', () => {
  // State
  const drawer = ref(false)
  const currentPage = ref('/')
  const breadcrumbs = ref<Array<{title: string, to?: string, disabled?: boolean}>>([])

  // Actions
  const toggleDrawer = () => {
    drawer.value = !drawer.value
  }

  const setCurrentPage = (page: string) => {
    currentPage.value = page
  }

  const setBreadcrumbs = (crumbs: Array<{title: string, to?: string, disabled?: boolean}>) => {
    breadcrumbs.value = crumbs
  }

  return {
    // State
    drawer,
    currentPage,
    breadcrumbs,

    // Actions
    toggleDrawer,
    setCurrentPage,
    setBreadcrumbs
  }
})
