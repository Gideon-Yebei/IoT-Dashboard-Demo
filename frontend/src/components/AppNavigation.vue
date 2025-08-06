<template>
  <v-navigation-drawer
    v-model="appStore.sidebarOpen"
    :width="280"
    class="app-navigation"
    color="surface"
    permanent
  >
    <!-- Header -->
    <div class="navigation-header pa-4">
      <div class="d-flex align-center">
        <v-avatar size="40" class="me-3">
          <v-img src="/nodewave.svg" alt="NodeWave"></v-img>
        </v-avatar>
        <div>
          <div class="text-h6 font-weight-bold">NodeWave</div>
          <div class="text-caption text-medium-emphasis">IoT Dashboard</div>
        </div>
      </div>
    </div>

    <v-divider></v-divider>

    <!-- Connection Status -->
    <div class="pa-4">
      <v-card
        :color="appStore.connected ? 'success' : 'error'"
        variant="tonal"
        class="pa-3"
      >
        <div class="d-flex align-center">
          <v-icon
            :icon="appStore.connected ? 'mdi-wifi' : 'mdi-wifi-off'"
            class="me-2"
          ></v-icon>
          <div>
            <div class="text-subtitle-2 font-weight-bold">
              {{ appStore.connected ? 'Connected' : 'Disconnected' }}
            </div>
            <div class="text-caption">
              {{ appStore.connected ? 'Real-time data active' : 'Check connection' }}
            </div>
          </div>
        </div>
      </v-card>
    </div>

    <!-- Quick Stats -->
    <div class="pa-4">
      <div class="text-subtitle-2 font-weight-bold mb-3">Quick Overview</div>
      <v-row dense>
        <v-col cols="6">
          <v-card variant="tonal" color="info" class="pa-2 text-center">
            <div class="text-h6 font-weight-bold">{{ appStore.onlineDevices.length }}</div>
            <div class="text-caption">Online</div>
          </v-card>
        </v-col>
        <v-col cols="6">
          <v-card variant="tonal" color="warning" class="pa-2 text-center">
            <div class="text-h6 font-weight-bold">{{ appStore.activeAlerts.length }}</div>
            <div class="text-caption">Alerts</div>
          </v-card>
        </v-col>
      </v-row>
    </div>

    <!-- Device Selection -->
    <div class="pa-4">
      <div class="text-subtitle-2 font-weight-bold mb-3">Devices</div>
      <v-list density="compact" class="device-list">
        <v-list-item
          v-for="device in appStore.devices"
          :key="device.id"
          :active="appStore.selectedDevice === device.id"
          @click="appStore.selectDevice(device.id)"
          rounded="lg"
          class="mb-1"
        >
          <template v-slot:prepend>
            <v-avatar size="32" :color="device.status === 'online' ? 'success' : 'error'">
              <v-icon icon="mdi-antenna" size="16"></v-icon>
            </v-avatar>
          </template>

          <v-list-item-title class="text-subtitle-2">
            {{ device.name }}
          </v-list-item-title>

          <v-list-item-subtitle class="text-caption">
            {{ device.location.name }}
          </v-list-item-subtitle>

          <template v-slot:append>
            <div class="text-right">
              <div class="text-caption text-medium-emphasis">
                {{ device.batteryLevel }}%
              </div>
              <v-progress-linear
                :model-value="device.batteryLevel"
                height="4"
                :color="getBatteryColor(device.batteryLevel)"
                class="mt-1"
                rounded
              ></v-progress-linear>
            </div>
          </template>
        </v-list-item>
      </v-list>
    </div>

    <!-- Navigation Menu -->
    <div class="pa-4">
      <div class="text-subtitle-2 font-weight-bold mb-3">Dashboard</div>
      <v-list density="compact">
        <v-list-item
          v-for="item in navigationItems"
          :key="item.title"
          :to="item.to"
          rounded="lg"
          class="mb-1"
        >
          <template v-slot:prepend>
            <v-icon :icon="item.icon"></v-icon>
          </template>
          <v-list-item-title>{{ item.title }}</v-list-item-title>
          <template v-slot:append v-if="item.badge">
            <v-chip
              :color="item.badgeColor"
              size="x-small"
              :text="item.badge"
            ></v-chip>
          </template>
        </v-list-item>
      </v-list>
    </div>

    <!-- Settings -->
    <template v-slot:append>
      <div class="pa-4">
        <v-divider class="mb-4"></v-divider>

        <!-- Theme Toggle -->
        <div class="d-flex align-center justify-space-between mb-3">
          <div class="d-flex align-center">
            <v-icon icon="mdi-theme-light-dark" class="me-2"></v-icon>
            <span class="text-subtitle-2">Dark Theme</span>
          </div>
          <v-switch
            v-model="appStore.darkTheme"
            density="compact"
            hide-details
            inset
          ></v-switch>
        </div>

        <!-- Auto Refresh -->
        <div class="d-flex align-center justify-space-between mb-3">
          <div class="d-flex align-center">
            <v-icon icon="mdi-refresh" class="me-2"></v-icon>
            <span class="text-subtitle-2">Auto Refresh</span>
          </div>
          <v-switch
            v-model="appStore.autoRefresh"
            density="compact"
            hide-details
            inset
          ></v-switch>
        </div>

        <!-- Settings Button -->
        <v-btn
          variant="outlined"
          block
          prepend-icon="mdi-cog"
          class="mt-2"
          @click="openSettings"
        >
          Settings
        </v-btn>
      </div>
    </template>
  </v-navigation-drawer>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useAppStore } from '~/stores/app'

const appStore = useAppStore()

const navigationItems = computed(() => [
  {
    title: 'Overview',
    icon: 'mdi-view-dashboard',
    to: '/',
  },
  {
    title: 'Analytics',
    icon: 'mdi-chart-line',
    to: '/analytics',
  },
  {
    title: 'Alerts',
    icon: 'mdi-alert',
    to: '/alerts',
    badge: appStore.activeAlerts.length > 0 ? appStore.activeAlerts.length.toString() : null,
    badgeColor: appStore.criticalAlerts.length > 0 ? 'error' : 'warning'
  },
  {
    title: 'Devices',
    icon: 'mdi-antenna',
    to: '/devices',
  },
  {
    title: 'Reports',
    icon: 'mdi-file-chart',
    to: '/reports',
  }
])

const getBatteryColor = (level: number) => {
  if (level > 60) return 'success'
  if (level > 30) return 'warning'
  return 'error'
}

const openSettings = () => {
  // Implement settings dialog
  console.log('Opening settings...')
}
</script>

<style scoped>
.navigation-header {
  background: rgba(var(--v-theme-primary), 0.1);
}

.device-list .v-list-item {
  border: 1px solid transparent;
  transition: all 0.2s ease;
}

.device-list .v-list-item:hover {
  border-color: rgba(var(--v-theme-primary), 0.3);
  background: rgba(var(--v-theme-primary), 0.05);
}

.device-list .v-list-item.v-list-item--active {
  background: rgba(var(--v-theme-primary), 0.1);
  border-color: rgba(var(--v-theme-primary), 0.5);
}
</style>
