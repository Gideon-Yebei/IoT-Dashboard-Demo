<template>
  <v-navigation-drawer
    v-model="appStore.sidebarOpen"
    :rail="rail && !mobile"
    :temporary="mobile"
    class="nav-drawer"
    :class="{ 'rail-mode': rail && !mobile }"
    width="280"
    rail-width="72"
  >
    <template #prepend>
      <div class="drawer-header d-flex align-center justify-space-between">
        <div class="d-flex align-center">
          <v-img
            src="/nodewave.svg"
            width="32"
            height="32"
            class="me-3"
            v-show="!rail || mobile"
          />
          <h3 v-show="!rail || mobile" class="text-h6 font-weight-bold">
            NodeWave
          </h3>
        </div>

        <v-btn
          v-if="!mobile"
          icon
          size="small"
          variant="text"
          class="rail-toggle-btn"
          @click="toggleRail"
        >
          <v-icon>{{ rail ? 'mdi-chevron-right' : 'mdi-chevron-left' }}</v-icon>
        </v-btn>
      </div>
    </template>

    <!-- Device Selection -->
    <div class="device-section pa-3" v-show="!rail || mobile">
      <div class="d-flex align-center justify-space-between mb-3">
        <h4 class="text-subtitle-1 font-weight-medium">
          Active Devices
        </h4>
        <v-chip
          size="small"
          color="primary"
          variant="outlined"
        >
          {{ appStore.devices.length }}
        </v-chip>
      </div>

      <v-list class="device-list bg-transparent" density="compact">
        <v-list-item
          v-for="device in appStore.devices"
          :key="device.id"
          class="device-item mb-2"
          :class="{ active: device.id === appStore.selectedDevice }"
          @click="selectDevice(device.id)"
        >
          <template #prepend>
            <v-icon
              :icon="device.type === 'sensor' ? 'mdi-thermometer' : 'mdi-router-wireless'"
              size="20"
              class="me-3"
            />
          </template>

          <v-list-item-title class="text-body-2 font-weight-medium">
            {{ device.name }}
          </v-list-item-title>

          <v-list-item-subtitle class="text-caption">
            {{ device.location }}
          </v-list-item-subtitle>

          <template #append>
            <div class="d-flex align-center">
              <!-- Battery Level -->
              <v-progress-circular
                v-if="device.batteryLevel !== undefined"
                :model-value="device.batteryLevel"
                size="20"
                width="2"
                :color="getBatteryColor(device.batteryLevel)"
                class="me-2"
              >
                <span class="text-caption">{{ device.batteryLevel }}</span>
              </v-progress-circular>

              <!-- Connection Status -->
              <div
                class="device-status"
                :class="{
                  online: device.status === 'online',
                  offline: device.status === 'offline'
                }"
              />
            </div>
          </template>
        </v-list-item>
      </v-list>
    </div>

    <!-- Quick Device Icons for Rail Mode -->
    <div v-if="rail && !mobile" class="rail-device-list pa-2">
      <v-tooltip
        v-for="device in appStore.devices.slice(0, 5)"
        :key="device.id"
        location="end"
      >
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            :icon="device.type === 'sensor' ? 'mdi-thermometer' : 'mdi-router-wireless'"
            size="small"
            variant="text"
            class="mb-2 rail-device-btn"
            :class="{ active: device.id === appStore.selectedDevice }"
            @click="selectDevice(device.id)"
          />
        </template>
        <span>{{ device.name }}</span>
      </v-tooltip>
    </div>

    <!-- Navigation Items -->
    <v-list class="flex-grow-1 bg-transparent" density="compact">
      <v-list-item
        v-for="item in navigationItems"
        :key="item.title"
        :to="item.to"
        class="nav-item mx-2 mb-1"
        rounded="lg"
      >
        <template #prepend>
          <v-icon :icon="item.icon" size="20" />
        </template>

        <v-list-item-title v-show="!rail || mobile" class="text-body-2 font-weight-medium">
          {{ item.title }}
        </v-list-item-title>

        <template #append v-if="item.badge && (!rail || mobile)">
          <v-badge
            :content="item.badge"
            :color="item.badgeColor || 'primary'"
            inline
          />
        </template>
      </v-list-item>
    </v-list>

    <template #append>
      <div class="settings-section pa-3">
        <!-- Full Settings -->
        <div v-if="!rail || mobile">
          <!-- Theme Toggle -->
          <div class="theme-switch-wrapper mb-3">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-body-2 font-weight-medium">Dark Mode</div>
                <div class="text-caption text-medium-emphasis">
                  Toggle theme preference
                </div>
              </div>
              <v-switch
                :model-value="appStore.darkTheme"
                @update:model-value="appStore.toggleTheme()"
                density="compact"
                hide-details
                inset
                color="primary"
              />
            </div>
          </div>

          <!-- Auto Refresh Toggle -->
          <div class="theme-switch-wrapper mb-3">
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-body-2 font-weight-medium">Auto Refresh</div>
                <div class="text-caption text-medium-emphasis">
                  Automatically update data
                </div>
              </div>
              <v-switch
                v-model="appStore.autoRefresh"
                density="compact"
                hide-details
                inset
                color="primary"
              />
            </div>
          </div>

          <!-- Settings Button -->
          <v-btn
            block
            class="settings-btn mt-2"
            prepend-icon="mdi-cog"
            variant="outlined"
            @click="openSettings"
          >
            Settings
          </v-btn>
        </div>

        <!-- Rail Settings -->
        <div v-else class="rail-settings-buttons pa-2">
          <v-tooltip location="end">
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                icon="mdi-theme-light-dark"
                size="small"
                variant="text"
                @click="appStore.toggleTheme()"
                class="mb-2"
              />
            </template>
            <span>Toggle Theme</span>
          </v-tooltip>

          <v-tooltip location="end">
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                icon="mdi-cog"
                size="small"
                variant="text"
                @click="openSettings"
              />
            </template>
            <span>Settings</span>
          </v-tooltip>
        </div>
      </div>
    </template>
  </v-navigation-drawer>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue'
  import { useDisplay } from 'vuetify'
  import { useAppStore } from '@/stores/app'

  const appStore = useAppStore()
  const { mobile } = useDisplay()
  const rail = ref(false)

  const toggleRail = () => {
    rail.value = !rail.value
  }

  const selectDevice = (deviceId: string) => {
    appStore.selectDevice(deviceId)
    if (mobile.value) {
      appStore.sidebarOpen = false
    }
  }

  const openSettings = () => {
    // Add settings logic here
    console.log('Opening settings...')
  }

  const getBatteryColor = (level: number) => {
    if (level > 60) return 'success'
    if (level > 30) return 'warning'
    return 'error'
  }

  const navigationItems = computed(() => [
    { title: 'Dashboard', icon: 'mdi-view-dashboard', to: '/' },
    { title: 'Devices', icon: 'mdi-devices', to: '/devices' },
    { title: 'Analytics', icon: 'mdi-chart-line', to: '/analytics' },
    { title: 'Alerts', icon: 'mdi-alert', to: '/alerts',
      badge: appStore.activeAlerts.length > 0 ? appStore.activeAlerts.length.toString() : null,
      badgeColor: appStore.criticalAlerts.length > 0 ? 'error' : 'warning' },
    { title: 'Reports', icon: 'mdi-file-document', to: '/reports' },
    { title: 'Map', icon: 'mdi-map', to: '/map' },
    { title: 'Settings', icon: 'mdi-cog', to: '/settings' }
  ])
</script>

<style scoped>
.nav-drawer {
  background: rgba(255, 255, 255, 0.05) !important;
  backdrop-filter: blur(10px);
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  transition: width 0.3s ease-in-out;
}

.nav-drawer.rail-mode {
  border-radius: 0 24px 24px 0;
  background: rgba(255, 255, 255, 0.08);
}

.drawer-header {
  background: linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1));
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding: 16px;
}

.rail-toggle-btn {
  background: rgba(255, 255, 255, 0.1) !important;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  transition: all 0.3s ease;
}

.rail-toggle-btn:hover {
  background: rgba(255, 255, 255, 0.2) !important;
  transform: scale(1.05);
}

.device-section .v-list {
  background: transparent !important;
}

.device-item {
  margin: 4px 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
}

.device-item:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateX(4px);
}

.device-item.active {
  background: linear-gradient(135deg, rgba(156, 39, 176, 0.2), rgba(33, 150, 243, 0.2));
  border-color: rgba(156, 39, 176, 0.4);
}

.device-status {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-left: auto;
}

.device-status.online {
  background: #4caf50;
  box-shadow: 0 0 8px rgba(76, 175, 80, 0.5);
  animation: pulse 2s infinite;
}

.device-status.offline {
  background: #f44336;
}

.rail-device-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 16px;
  margin-bottom: 16px;
}

.rail-device-btn {
  background: rgba(255, 255, 255, 0.05) !important;
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
}

.rail-device-btn:hover {
  background: rgba(255, 255, 255, 0.15) !important;
  transform: scale(1.1);
}

.rail-device-btn.active {
  background: rgba(156, 39, 176, 0.2) !important;
  border-color: rgba(156, 39, 176, 0.4);
}

.nav-item {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateX(4px);
}

.nav-item.v-list-item--active {
  background: linear-gradient(135deg, rgba(156, 39, 176, 0.2), rgba(33, 150, 243, 0.2));
  border-color: rgba(156, 39, 176, 0.4);
}

.settings-section {
  background: rgba(255, 255, 255, 0.05);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px 16px 0 0;
}

.theme-switch-wrapper {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.settings-btn {
  background: rgba(255, 255, 255, 0.05) !important;
  border: 1px solid rgba(255, 255, 255, 0.2) !important;
  border-radius: 12px;
  transition: all 0.3s ease;
}

.settings-btn:hover {
  background: rgba(255, 255, 255, 0.1) !important;
  transform: translateY(-2px);
}

.rail-settings-buttons {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.rail-settings-buttons .v-btn {
  background: rgba(255, 255, 255, 0.05) !important;
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
}

.rail-settings-buttons .v-btn:hover {
  background: rgba(255, 255, 255, 0.15) !important;
  transform: scale(1.1);
}

@keyframes pulse {
  0% {
    box-shadow: 0 0 8px rgba(76, 175, 80, 0.5);
  }
  50% {
    box-shadow: 0 0 16px rgba(76, 175, 80, 0.8);
  }
  100% {
    box-shadow: 0 0 8px rgba(76, 175, 80, 0.5);
  }
}

/* Mobile optimizations */
@media (max-width: 960px) {
  .nav-drawer {
    background: rgba(18, 18, 18, 0.95) !important;
  }

  .device-item {
    margin: 4px 12px;
  }
}
</style>
