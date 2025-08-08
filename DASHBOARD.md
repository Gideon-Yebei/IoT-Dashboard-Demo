# IoT Air Quality Dashboard - Comprehensive Documentation

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Features](#features)
4. [Technology Stack](#technology-stack)
5. [Installation & Setup](#installation--setup)
6. [API Documentation](#api-documentation)
7. [Frontend Components](#frontend-components)
8. [Backend Services](#backend-services)
9. [Data Flow](#data-flow)
10. [Configuration](#configuration)
11. [Development Guide](#development-guide)
12. [Testing](#testing)
13. [Deployment](#deployment)
14. [Troubleshooting](#troubleshooting)
15. [Contributing](#contributing)

## 🌟 Project Overview

The IoT Air Quality Dashboard is a comprehensive real-time monitoring system designed to track and visualize air quality metrics from multiple IoT sensors. The system provides live data visualization, intelligent alerting, historical data analysis, and comprehensive reporting capabilities.

### Key Objectives
- **Real-time Monitoring**: Live tracking of air quality metrics from distributed IoT sensors
- **Data Visualization**: Interactive charts, maps, and dashboards for data analysis
- **Alert Management**: Intelligent alerting system with configurable thresholds
- **Historical Analysis**: Time-series data analysis with trend identification
- **Report Generation**: Automated PDF/CSV report generation
- **Device Management**: Comprehensive device monitoring and management

### Target Users
- Environmental monitoring specialists
- Facility managers
- Health and safety officers
- Data analysts
- IoT system administrators

## 🏗️ Architecture

The system follows a modern full-stack architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Vue 3 + Vuetify)              │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │  Dashboard  │  │   Devices   │  │  Analytics  │  │ Reports │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │    Maps     │  │   Alerts    │  │  Settings   │  │  Charts │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
├─────────────────────────────────────────────────────────────────┤
│                     WebSocket + REST API                       │
├─────────────────────────────────────────────────────────────────┤
│                    Backend (Node.js + Express)                 │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │  Sensor     │  │    Data     │  │    Alert    │  │   API   │ │
│  │ Simulator   │  │ Processor   │  │   System    │  │ Routes  │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
├─────────────────────────────────────────────────────────────────┤
│                    Data Layer (In-Memory)                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │ Device Data │  │ Historical  │  │   Alerts    │             │
│  │   Storage   │  │    Data     │  │   Storage   │             │
│  └─────────────┘  └─────────────┘  └─────────────┘             │
└─────────────────────────────────────────────────────────────────┘
```

### Communication Patterns
- **Real-time Updates**: WebSocket connections for live data streaming
- **API Calls**: RESTful endpoints for data retrieval and configuration
- **Event-driven**: Observer pattern for sensor data processing and alerting

## ✨ Features

### 🔴 Core Features

#### Real-time Dashboard
- **Live Data Visualization**: Real-time sensor readings with auto-refresh
- **Interactive Charts**: Time-series charts with zoom and filtering capabilities
- **Device Status Monitoring**: Online/offline status with battery levels
- **AQI Gauge**: Prominent air quality index display with color coding
- **Environmental Metrics**: Temperature, humidity, pressure monitoring

#### Device Management
- **Device Discovery**: Automatic detection and registration of IoT devices
- **Status Monitoring**: Real-time device health and connectivity status
- **Battery Monitoring**: Battery level tracking with low-battery alerts
- **Location Mapping**: Geographic visualization of device locations
- **Configuration Management**: Device settings and threshold configuration

#### Alert System
- **Intelligent Alerting**: Configurable thresholds for all metrics
- **Multi-level Severity**: Critical, warning, error, and info alerts
- **Alert Suppression**: Time-based suppression to prevent spam
- **Acknowledgment**: Manual alert acknowledgment with tracking
- **Notification System**: Desktop and email notifications

#### Analytics & Reporting
- **Historical Analysis**: Time-series data analysis with trend identification
- **Statistical Analysis**: Min, max, average, and percentile calculations
- **Report Generation**: Automated PDF and CSV report generation
- **Data Export**: Raw data export in multiple formats
- **Performance Metrics**: System performance and reliability tracking

### 🔵 Advanced Features

#### Maps & Visualization
- **Interactive Maps**: Real-time device location mapping with Leaflet
- **Heatmaps**: Air quality heatmap visualization
- **Marker Clustering**: Efficient display of multiple devices
- **Custom Markers**: Device-specific markers with status indicators

#### Data Processing
- **Real-time Processing**: Live data validation and processing
- **Moving Averages**: Smoothed data for trend analysis
- **Health Index Calculation**: Weighted health scoring system
- **Recommendation Engine**: Automated recommendations based on data

#### User Experience
- **Responsive Design**: Mobile-first responsive design
- **Dark/Light Themes**: Theme switching with system preference detection
- **PWA Support**: Progressive Web App capabilities
- **Accessibility**: WCAG 2.1 AA compliant interface

## 🛠️ Technology Stack

### Frontend
- **Framework**: Vue 3 with Composition API
- **UI Library**: Vuetify 3 (Material Design)
- **State Management**: Pinia
- **Build Tool**: Vite
- **Language**: TypeScript
- **Routing**: Vue Router with auto-generation
- **Charts**: D3.js for custom visualizations
- **Maps**: Leaflet for geographic visualization
- **HTTP Client**: Fetch API with WebSocket support

#### Frontend Dependencies
```json
{
  "vue": "^3.5.17",
  "vuetify": "^3.9.1",
  "pinia": "^3.0.3",
  "socket.io-client": "^4.8.1",
  "d3": "^7.9.0",
  "leaflet": "^1.9.4",
  "animejs": "^4.0.2",
  "gsap": "^3.13.0",
  "jspdf": "^3.0.1",
  "html2canvas": "^1.4.1"
}
```

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **WebSocket**: Socket.IO
- **Language**: JavaScript (ES6+ modules)
- **Security**: Helmet.js
- **CORS**: CORS middleware
- **Compression**: Gzip compression

#### Backend Dependencies
```json
{
  "express": "^4.19.2",
  "socket.io": "^4.7.5",
  "cors": "^2.8.5",
  "helmet": "^7.1.0",
  "compression": "^1.7.4",
  "uuid": "^11.1.0",
  "dotenv": "^16.4.5"
}
```

### Development Tools
- **Package Manager**: npm
- **Code Formatting**: Prettier (via Vuetify ESLint config)
- **Linting**: ESLint with Vuetify configuration
- **Type Checking**: TypeScript compiler
- **Hot Reload**: Vite development server
- **Process Management**: Nodemon for backend development

## 🚀 Installation & Setup

### Prerequisites
- **Node.js**: Version 18 or higher
- **npm**: Version 8 or higher
- **Modern Browser**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

### Quick Start

1. **Clone the Repository**
   ```bash
   git clone https://github.com/your-repo/iot-dashboard-demo.git
   cd iot-dashboard-demo
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Start Development Servers**
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm run dev

   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

5. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

### Environment Configuration

#### Backend Environment Variables
Create a `.env` file in the backend directory:
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# WebSocket Configuration
WS_ORIGINS=http://localhost:3000

# Data Retention
MAX_HISTORICAL_RECORDS=10000
MAX_ALERTS=1000
CLEANUP_INTERVAL=3600000

# Alert Configuration
ALERT_SUPPRESSION_TIME=300000
```

#### Frontend Environment Variables
Create a `.env` file in the frontend directory:
```env
# API Configuration
VITE_API_BASE_URL=http://localhost:5000
VITE_WS_URL=http://localhost:5000

# Feature Flags
VITE_ENABLE_NOTIFICATIONS=true
VITE_ENABLE_OFFLINE_MODE=false

# Map Configuration
VITE_MAP_TILE_URL=https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
VITE_MAP_ATTRIBUTION=© OpenStreetMap contributors

# Analytics
VITE_ENABLE_ANALYTICS=false
```

## 📡 API Documentation

### REST Endpoints

#### Health Check
```http
GET /api/health
```
Returns system health status and metrics.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "connectedClients": 3,
  "activeDevices": 8
}
```

#### Get Devices
```http
GET /api/devices
```
Returns list of all registered devices.

**Response:**
```json
[
  {
    "id": "AIR_001",
    "name": "Office Air Monitor",
    "location": {
      "name": "Main Office",
      "coordinates": { "lat": 40.7128, "lng": -74.0060 }
    },
    "status": "online",
    "batteryLevel": 85,
    "lastSeen": "2024-01-15T10:29:45.000Z",
    "type": "air_quality"
  }
]
```

#### Get Historical Data
```http
GET /api/historical/:deviceId?hours=24
```
Returns historical sensor data for a specific device.

**Parameters:**
- `deviceId`: Device identifier
- `hours`: Number of hours of historical data (default: 24)

**Response:**
```json
[
  {
    "deviceId": "AIR_001",
    "deviceName": "Office Air Monitor",
    "timestamp": "2024-01-15T10:25:00.000Z",
    "measurements": {
      "pm25": 12.5,
      "pm10": 18.2,
      "co2": 420,
      "temperature": 22.5,
      "humidity": 45.8,
      "aqi": 35
    },
    "analytics": {
      "healthIndex": {
        "score": 85,
        "category": "Good",
        "primaryConcerns": []
      }
    }
  }
]
```

#### Get Alerts
```http
GET /api/alerts?active=true
```
Returns alerts based on status filter.

**Parameters:**
- `active`: Filter by active status (default: true)

#### Acknowledge Alert
```http
POST /api/alerts/:alertId/acknowledge
```
Acknowledges a specific alert.

### WebSocket Events

#### Client Events
- `connect`: Establish WebSocket connection
- `subscribe_device`: Subscribe to specific device updates
- `unsubscribe_device`: Unsubscribe from device updates
- `disconnect`: Close WebSocket connection

#### Server Events
- `sensor_data`: Real-time sensor data updates
- `device_data`: Device-specific data updates
- `new_alert`: New alert notifications
- `alert_acknowledged`: Alert acknowledgment confirmations

### Data Models

#### Sensor Data Model
```typescript
interface SensorData {
  deviceId: string
  deviceName: string
  location: {
    name: string
    coordinates: { lat: number, lng: number }
  }
  timestamp: string
  status: 'online' | 'offline'
  batteryLevel: number
  measurements: {
    pm25: number        // PM2.5 (µg/m³)
    pm10: number        // PM10 (µg/m³)
    co2: number         // CO2 (ppm)
    co: number          // CO (ppm)
    no2: number         // NO2 (ppb)
    o3: number          // O3 (ppb)
    so2: number         // SO2 (ppb)
    temperature: number // Temperature (°C)
    humidity: number    // Humidity (%)
    pressure: number    // Pressure (hPa)
    voc: number         // VOC (ppb)
    aqi: number         // Air Quality Index
  }
  analytics: {
    healthIndex: {
      score: number
      category: string
      primaryConcerns: string[]
    }
    recommendations: string[]
    trends: Record<string, any>
  }
}
```

#### Alert Model
```typescript
interface Alert {
  id: string
  deviceId: string
  deviceName: string
  severity: 'critical' | 'warning' | 'error' | 'info'
  message: string
  timestamp: string
  status: 'active' | 'acknowledged' | 'resolved'
  metric: string
  value: number
  threshold: number
}
```

## 🧩 Frontend Components

### Page Components

#### Dashboard (`/src/pages/dashboard.vue`)
Main dashboard with real-time overview of all systems.

**Features:**
- Live connection status indicator
- Key performance metrics cards
- AQI gauge with color-coded status
- Environmental conditions panel
- Quick device selection
- Real-time chart visualization

#### Devices (`/src/pages/devices.vue`)
Comprehensive device management interface.

**Features:**
- Device grid with status indicators
- Detailed device information cards
- Battery level monitoring
- Location-based filtering
- Real-time sensor readings
- Device configuration options

#### Analytics (`/src/pages/analytics.vue`)
Advanced analytics and trend analysis.

**Features:**
- Interactive time-series charts
- Trend analysis with D3.js
- Statistical calculations
- Performance metrics
- Comparative analysis
- Custom date range selection

#### Reports (`/src/pages/reports.vue`)
Report generation and data export functionality.

**Features:**
- PDF report generation
- CSV data export
- Custom report templates
- Scheduled reporting
- Historical data analysis
- Performance summaries

### Reusable Components

#### AQI Gauge (`/src/components/AQIGauge.vue`)
Air Quality Index visualization component.

**Props:**
- `value`: Current AQI value
- `size`: Gauge size (small, medium, large)
- `showDetails`: Display detailed information

**Features:**
- Color-coded AQI levels
- Animated value changes
- Responsive sizing
- Accessibility support

#### Device Map (`/src/components/DeviceMap.vue`)
Interactive map for device visualization.

**Props:**
- `devices`: Array of device objects
- `selectedDevice`: Currently selected device ID
- `height`: Map container height

**Features:**
- Leaflet.js integration
- Custom device markers
- Real-time status updates
- Zoom and pan controls
- Click-to-select functionality

#### Environmental Panel (`/src/components/EnvironmentalPanel.vue`)
Environmental metrics display component.

**Props:**
- `data`: Sensor data object

**Features:**
- Temperature, humidity, pressure display
- Progress bars for visual representation
- Status indicators
- Responsive grid layout

#### Enhanced Real-time Chart (`/src/components/EnhancedRealTimeChart.vue`)
Advanced charting component with real-time updates.

**Props:**
- `data`: Chart data array
- `metrics`: Metrics to display
- `timeRange`: Time range for data

**Features:**
- D3.js implementation
- Multiple metric support
- Zoom and pan functionality
- Real-time data streaming
- Customizable styling

### Layout Components

#### App Header (`/src/components/AppHeader.vue`)
Main application header with navigation.

**Features:**
- Application branding
- Theme toggle
- User profile menu
- Responsive design

#### App Navigation (`/src/components/AppNavigation.vue`)
Sidebar navigation with device selection.

**Features:**
- Collapsible sidebar
- Device list with status
- Rail mode for mobile
- Quick device switching

#### App Footer (`/src/components/AppFooter.vue`)
Application footer with system information.

## 🔧 Backend Services

### Core Services

#### Sensor Simulator (`/backend/services/sensorSimulator.js`)
Simulates IoT sensor data for development and testing.

**Features:**
- **Multiple Device Types**: Air quality, temperature, gas, noise, water leak sensors
- **Realistic Data Generation**: Time-based variations and location-specific values
- **Device Status Simulation**: Random offline/online status changes
- **AQI Calculation**: Air Quality Index calculation based on PM2.5 levels
- **Event Emission**: EventEmitter pattern for real-time data streaming

**Configuration:**
```javascript
// Simulated devices
const devices = [
  {
    id: 'AIR_001',
    name: 'Office Air Monitor',
    location: {
      name: 'Main Office',
      coordinates: { lat: 40.7128, lng: -74.0060 }
    },
    type: 'air_quality'
  }
  // ... more devices
]
```

#### Data Processor (`/backend/services/dataProcessor.js`)
Processes raw sensor data with validation and analytics.

**Features:**
- **Data Validation**: Range checking and value clamping
- **Moving Averages**: Smoothed data for trend analysis
- **Health Index Calculation**: Weighted scoring system
- **Trend Analysis**: Direction and confidence calculations
- **Recommendations**: Automated suggestions based on data

**Health Index Calculation:**
```javascript
const weights = {
  pm25: 0.3,
  pm10: 0.2,
  co2: 0.2,
  co: 0.1,
  no2: 0.1,
  voc: 0.1
}
```

#### Alert System (`/backend/services/alertSystem.js`)
Intelligent alerting system with configurable rules.

**Features:**
- **Configurable Rules**: Threshold-based alert rules
- **Alert Suppression**: Time-based suppression to prevent spam
- **Severity Levels**: Critical, warning, error, info levels
- **Alert History**: Complete audit trail of all alerts
- **Acknowledgment**: Manual alert acknowledgment system

**Alert Rules Configuration:**
```javascript
const alertRules = [
  {
    id: 'pm25_critical',
    metric: 'pm25',
    threshold: 150,
    condition: 'greater',
    severity: 'critical',
    message: 'PM2.5 levels are unhealthy for everyone'
  }
  // ... more rules
]
```

### Data Models

#### Health Index Categories
- **Excellent** (80-100): All metrics within optimal ranges
- **Good** (60-79): Most metrics acceptable, minor concerns
- **Moderate** (40-59): Some metrics elevated, monitoring needed
- **Poor** (20-39): Several metrics concerning, action recommended
- **Hazardous** (0-19): Critical levels, immediate action required

#### AQI Scale
- **Good** (0-50): Air quality is satisfactory
- **Moderate** (51-100): Acceptable for most people
- **Unhealthy for Sensitive Groups** (101-150): Sensitive individuals may experience symptoms
- **Unhealthy** (151-200): Everyone may experience health effects
- **Very Unhealthy** (201-300): Health alert, significant effects for everyone
- **Hazardous** (301-500): Emergency conditions, avoid outdoor activities

## 🔄 Data Flow

### Real-time Data Processing Pipeline

1. **Sensor Data Generation**
   ```
   SensorSimulator → generateSensorData() → Raw sensor readings
   ```

2. **Data Processing**
   ```
   Raw Data → DataProcessor.process() → Validated & enriched data
   ```

3. **Alert Checking**
   ```
   Processed Data → AlertSystem.checkAlerts() → Alert generation
   ```

4. **Data Storage**
   ```
   Processed Data → In-memory storage → Historical data retention
   ```

5. **Real-time Broadcasting**
   ```
   WebSocket → Real-time updates → Frontend components
   ```

### Frontend State Management

The application uses Pinia for state management with the following stores:

#### App Store (`/src/stores/app.ts`)
Central state management for the entire application.

**State Properties:**
- `devices`: Array of all IoT devices
- `sensorData`: Map of current sensor readings
- `chartData`: Historical data for charts
- `alerts`: Array of system alerts
- `selectedDevice`: Currently selected device ID
- `connected`: WebSocket connection status

**Actions:**
- `initializeApp()`: Initialize application and connect to backend
- `connectWebSocket()`: Establish WebSocket connection
- `loadInitialData()`: Load devices and historical data
- `updateSensorData()`: Update sensor readings
- `selectDevice()`: Change selected device
- `acknowledgeAlert()`: Acknowledge system alerts

### WebSocket Communication

#### Connection Management
```javascript
// Frontend connection
this.socket = io('http://localhost:5000')

// Device subscription
this.socket.emit('subscribe_device', deviceId)

// Data reception
this.socket.on('sensor_data', (data) => {
  this.updateSensorData(data)
})
```

#### Backend Event Handling
```javascript
// Client connection
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`)

  // Device subscription
  socket.on('subscribe_device', (deviceId) => {
    socket.join(`device_${deviceId}`)
  })
})

// Data broadcasting
io.emit('sensor_data', processedData)
io.to(`device_${deviceId}`).emit('device_data', deviceData)
```

## ⚙️ Configuration

### Frontend Configuration

#### Vite Configuration (`/frontend/vite.config.mts`)
```typescript
export default defineConfig({
  plugins: [
    VueRouter({ dts: 'src/typed-router.d.ts' }),
    Vuetify({ autoImport: true }),
    AutoImport({ imports: ['vue', 'pinia'] }),
    Components({ dts: 'src/components.d.ts' }),
    VitePWA({ registerType: 'autoUpdate' })
  ],
  server: { port: 3000 },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('src', import.meta.url)),
      '~': fileURLToPath(new URL('src', import.meta.url))
    }
  }
})
```

#### Vuetify Theme Configuration (`/frontend/src/plugins/vuetify.ts`)
```typescript
export default createVuetify({
  theme: {
    defaultTheme: 'dark',
    themes: {
      dark: {
        colors: {
          primary: '#6366F1',
          secondary: '#8B5CF6',
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
          // Custom AQI colors
          'aqi-good': '#10B981',
          'aqi-moderate': '#F59E0B',
          'aqi-unhealthy': '#EF4444'
        }
      }
    }
  }
})
```

### Backend Configuration

#### Express Server Setup (`/backend/index.js`)
```javascript
// Middleware configuration
app.use(helmet())
app.use(compression())
app.use(cors({ origin: process.env.CORS_ORIGIN }))
app.use(express.json())

// Socket.IO configuration
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN,
    methods: ["GET", "POST"]
  }
})
```

#### Service Configuration
```javascript
// Data retention limits
const MAX_HISTORICAL_RECORDS = 10000
const MAX_ALERTS = 50

// Alert suppression time
const ALERT_SUPPRESSION_TIME = 300000 // 5 minutes

// Sensor simulation intervals
const SENSOR_INTERVAL = 2000 + Math.random() * 3000 // 2-5 seconds
```

## 👨‍💻 Development Guide

### Project Structure
```
iot-dashboard-demo/
├── frontend/                 # Vue.js frontend application
│   ├── src/
│   │   ├── components/      # Reusable Vue components
│   │   ├── pages/          # Page components (auto-routed)
│   │   ├── layouts/        # Layout templates
│   │   ├── stores/         # Pinia state management
│   │   ├── plugins/        # Vuetify and other plugins
│   │   ├── styles/         # Global styles and themes
│   │   └── types/          # TypeScript type definitions
│   ├── public/             # Static assets
│   ├── package.json        # Frontend dependencies
│   └── vite.config.mts     # Vite configuration
├── backend/                 # Node.js backend application
│   ├── services/           # Business logic services
│   │   ├── sensorSimulator.js
│   │   ├── dataProcessor.js
│   │   └── alertSystem.js
│   ├── index.js            # Express server setup
│   └── package.json        # Backend dependencies
└── README.md               # Project documentation
```

### Development Workflow

#### 1. Feature Development
```bash
# Create feature branch
git checkout -b feature/new-component

# Make changes
# Add new component or modify existing code

# Test changes
npm run dev

# Commit changes
git commit -m "Add new component functionality"

# Push to remote
git push origin feature/new-component
```

#### 2. Adding New Components
```typescript
// 1. Create component file
// /src/components/NewComponent.vue

<template>
  <div class="new-component">
    <!-- Component template -->
  </div>
</template>

<script lang="ts" setup>
// Component logic
import { ref, computed } from 'vue'

// Props
interface Props {
  data: any
}
const props = defineProps<Props>()

// Reactive state
const isVisible = ref(true)

// Computed properties
const formattedData = computed(() => {
  return props.data ? props.data.formatted : null
})
</script>

<style scoped>
.new-component {
  /* Component styles */
}
</style>
```

#### 3. Adding New API Endpoints
```javascript
// Backend route definition
app.get('/api/new-endpoint', (req, res) => {
  try {
    // Process request
    const data = processData(req.query)

    // Return response
    res.json(data)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})
```

#### 4. State Management
```typescript
// Add new state to Pinia store
export const useAppStore = defineStore('app', {
  state: () => ({
    newData: [] as NewDataType[],
    // ... other state
  }),

  actions: {
    async loadNewData() {
      try {
        const response = await fetch('/api/new-endpoint')
        this.newData = await response.json()
      } catch (error) {
        console.error('Failed to load new data:', error)
      }
    }
  }
})
```

### Code Style Guidelines

#### TypeScript/JavaScript
- Use TypeScript for all frontend code
- Follow ESLint rules configured in the project
- Use meaningful variable and function names
- Document complex functions with JSDoc comments

#### Vue.js
- Use Composition API with `<script setup>` syntax
- Define component props with TypeScript interfaces
- Use reactive and computed properties appropriately
- Follow Vue.js style guide conventions

#### CSS/Styling
- Use Vuetify components and themes
- Follow BEM methodology for custom CSS classes
- Use CSS custom properties for theming
- Maintain responsive design principles

### Performance Optimization

#### Frontend Optimizations
```typescript
// Lazy loading for large components
const AnalyticsPage = defineAsyncComponent(() => import('@/pages/analytics.vue'))

// Memoized computations
const expensiveComputation = computed(() => {
  return useMemoize(() => complexCalculation(props.data))
})

// Virtual scrolling for large lists
// Use Vuetify's virtual scroller for device lists
```

#### Backend Optimizations
```javascript
// Data pagination
app.get('/api/data', (req, res) => {
  const { page = 1, limit = 50 } = req.query
  const offset = (page - 1) * limit

  const paginatedData = data.slice(offset, offset + limit)
  res.json(paginatedData)
})

// Response compression
app.use(compression())

// Data cleanup
setInterval(() => {
  cleanupOldData()
}, CLEANUP_INTERVAL)
```

## 🧪 Testing

### Frontend Testing

#### Unit Testing
```typescript
// Component test example
import { mount } from '@vue/test-utils'
import AQIGauge from '@/components/AQIGauge.vue'

describe('AQIGauge', () => {
  it('displays correct AQI value', () => {
    const wrapper = mount(AQIGauge, {
      props: { value: 75 }
    })

    expect(wrapper.text()).toContain('75')
  })

  it('shows correct color for AQI level', () => {
    const wrapper = mount(AQIGauge, {
      props: { value: 150 }
    })

    expect(wrapper.classes()).toContain('aqi-unhealthy')
  })
})
```

#### Integration Testing
```typescript
// Store integration test
import { setActivePinia, createPinia } from 'pinia'
import { useAppStore } from '@/stores/app'

describe('App Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('loads initial data correctly', async () => {
    const store = useAppStore()
    await store.loadInitialData()

    expect(store.devices.length).toBeGreaterThan(0)
  })
})
```

### Backend Testing

#### API Testing
```javascript
// Express route test
const request = require('supertest')
const app = require('../index')

describe('API Endpoints', () => {
  it('GET /api/health returns system status', async () => {
    const response = await request(app)
      .get('/api/health')
      .expect(200)

    expect(response.body.status).toBe('healthy')
  })

  it('GET /api/devices returns device list', async () => {
    const response = await request(app)
      .get('/api/devices')
      .expect(200)

    expect(Array.isArray(response.body)).toBe(true)
  })
})
```

#### Service Testing
```javascript
// Data processor test
const DataProcessor = require('../services/dataProcessor')

describe('DataProcessor', () => {
  let processor

  beforeEach(() => {
    processor = new DataProcessor()
  })

  it('validates measurement values', () => {
    const result = processor.validateMeasurement('pm25', -10)
    expect(result).toBe(0) // Should clamp to minimum
  })

  it('calculates health index correctly', () => {
    const measurements = {
      pm25: 25,
      co2: 500,
      temperature: 22
    }

    const healthIndex = processor.calculateHealthIndex(measurements)
    expect(healthIndex.score).toBeGreaterThan(0)
    expect(healthIndex.category).toBeTruthy()
  })
})
```

### Testing Commands
```bash
# Frontend testing
cd frontend
npm run test          # Run unit tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Generate coverage report

# Backend testing
cd backend
npm test              # Run all tests
npm run test:unit     # Run unit tests only
npm run test:integration # Run integration tests
```

## 🚀 Deployment

### Production Build

#### Frontend Build
```bash
cd frontend
npm run build         # Generate production build
npm run preview       # Preview production build locally
```

#### Backend Preparation
```bash
cd backend
npm run start         # Production server start
```

### Environment-specific Configuration

#### Production Environment Variables
```env
# Backend .env.production
NODE_ENV=production
PORT=5000
CORS_ORIGIN=https://your-domain.com

# Frontend .env.production
VITE_API_BASE_URL=https://api.your-domain.com
VITE_WS_URL=wss://api.your-domain.com
```

### Docker Deployment

#### Dockerfile (Frontend)
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### Dockerfile (Backend)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
USER node
CMD ["node", "index.js"]
```

#### Docker Compose
```yaml
version: '3.8'
services:
  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - CORS_ORIGIN=http://localhost
```

### Cloud Deployment Options

#### AWS Deployment
- **Frontend**: AWS S3 + CloudFront
- **Backend**: AWS EC2 or AWS Lambda
- **Database**: AWS RDS (for production data storage)
- **WebSocket**: AWS API Gateway WebSocket

#### Google Cloud Platform
- **Frontend**: Google Cloud Storage + CDN
- **Backend**: Google Cloud Run or Compute Engine
- **Database**: Google Cloud SQL
- **WebSocket**: Google Cloud Load Balancer

#### Heroku Deployment
```bash
# Create Heroku apps
heroku create iot-dashboard-backend
heroku create iot-dashboard-frontend

# Deploy backend
cd backend
git subtree push --prefix=backend heroku main

# Deploy frontend
cd frontend
npm run build
# Deploy dist folder to static hosting
```

### Performance Monitoring

#### Production Monitoring Setup
```javascript
// Backend monitoring
const monitoring = require('@google-cloud/monitoring')
const client = new monitoring.MetricServiceClient()

// Custom metrics
function recordMetric(metricName, value) {
  // Implementation for cloud monitoring
}

// Health check endpoint with detailed metrics
app.get('/api/health', (req, res) => {
  const metrics = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    connectedClients: io.engine.clientsCount,
    activeDevices: connectedDevices.size,
    memoryUsage: process.memoryUsage(),
    uptime: process.uptime()
  }

  res.json(metrics)
})
```

## 🔍 Troubleshooting

### Common Issues

#### Frontend Issues

**Issue: WebSocket Connection Failed**
```
Solution:
1. Check backend server is running on correct port
2. Verify CORS configuration allows frontend origin
3. Check firewall settings for WebSocket ports
4. Ensure WebSocket URL is correct in frontend configuration
```

**Issue: Components Not Auto-importing**
```
Solution:
1. Restart Vite development server
2. Check component file naming convention
3. Verify components.d.ts is being generated
4. Clear Vite cache: rm -rf node_modules/.vite
```

**Issue: Vuetify Styles Not Loading**
```
Solution:
1. Check Vuetify plugin configuration
2. Verify SCSS compilation settings
3. Ensure @mdi/font is properly installed
4. Check for CSS import order conflicts
```

#### Backend Issues

**Issue: CORS Errors**
```javascript
// Solution: Configure CORS properly
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}))
```

**Issue: High Memory Usage**
```javascript
// Solution: Implement data cleanup
function cleanupOldData() {
  const cutoffTime = Date.now() - (24 * 60 * 60 * 1000) // 24 hours

  historicalData = historicalData.filter(
    data => new Date(data.timestamp).getTime() > cutoffTime
  )

  // Cleanup old alerts
  alertSystem.cleanup()
}

setInterval(cleanupOldData, 60 * 60 * 1000) // Every hour
```

**Issue: WebSocket Memory Leaks**
```javascript
// Solution: Proper cleanup on disconnect
io.on('connection', (socket) => {
  const cleanup = () => {
    // Remove from device subscriptions
    // Clear any intervals or timeouts
    // Release references
  }

  socket.on('disconnect', cleanup)
})
```

### Performance Issues

#### Slow Chart Rendering
```typescript
// Solution: Optimize data processing
const optimizedChartData = computed(() => {
  // Limit data points for performance
  const maxPoints = 100
  const data = rawChartData.value

  if (data.length <= maxPoints) return data

  // Downsample data
  const step = Math.ceil(data.length / maxPoints)
  return data.filter((_, index) => index % step === 0)
})
```

#### High CPU Usage
```javascript
// Solution: Throttle real-time updates
const throttledUpdate = debounce((data) => {
  io.emit('sensor_data', data)
}, 100) // Limit to 10 updates per second
```

### Debugging Tools

#### Frontend Debugging
```typescript
// Vue DevTools integration
app.config.devtools = true

// Console debugging for store
watch(() => appStore.connected, (newVal) => {
  console.log('Connection status changed:', newVal)
})

// Network debugging
fetch('/api/devices').then(response => {
  console.log('API Response:', response)
})
```

#### Backend Debugging
```javascript
// Request logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.query)
  next()
})

// WebSocket debugging
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`)

  socket.on('disconnect', (reason) => {
    console.log(`Client disconnected: ${socket.id}, reason: ${reason}`)
  })
})

// Service debugging
sensorSimulator.on('data', (data) => {
  console.log(`Generated data for device: ${data.deviceId}`)
})
```

### Log Analysis

#### Application Logs
```bash
# Frontend build logs
npm run build 2>&1 | tee build.log

# Backend application logs
node index.js 2>&1 | tee app.log

# PM2 process management (production)
pm2 logs iot-dashboard
pm2 monit
```

#### Error Tracking
```javascript
// Global error handler
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error)
  // Log to monitoring service
  // Graceful shutdown
})

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason)
  // Log to monitoring service
})
```

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

### Coding Standards
- Follow existing code style and conventions
- Write meaningful commit messages
- Add documentation for new features
- Include unit tests for new components
- Update this documentation as needed

### Pull Request Process
1. Ensure your code follows the project's coding standards
2. Update documentation if necessary
3. Add or update tests as appropriate
4. Ensure all existing tests still pass
5. Request review from maintainers

### Reporting Issues
When reporting issues, please include:
- Clear description of the problem
- Steps to reproduce
- Expected vs actual behavior
- Browser/environment information
- Console errors or logs

---

## 📄 License

This project is licensed under the MIT License. See the LICENSE file for details.

## 📞 Support

For questions, issues, or contributions, please:
- Open an issue on GitHub
- Contact the development team
- Check the troubleshooting section
- Review the documentation

---

**Version:** 1.0.0
**Last Updated:** January 2024
**Documentation Status:** Complete
