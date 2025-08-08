/**
 * IoT Air Quality Dashboard Backend Server
 *
 * This Express.js server provides a comprehensive backend for an IoT air quality monitoring system.
 * It features real-time data processing, WebSocket communication, alert management, and device monitoring.
 *
 * Key Features:
 * - Real-time sensor data simulation and processing
 * - WebSocket-based real-time communication with frontend
 * - Intelligent alert system with configurable thresholds
 * - Historical data storage and retrieval
 * - Device management and status monitoring
 * - Comprehensive logging and error handling
 *
 * @author IoT Dashboard Team
 * @version 2.0.0
 * @since 2024-01-01
 */

import compression from 'compression';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { AlertSystem } from './services/alertSystem.js';
import { DataProcessor } from './services/dataProcessor.js';
import { SensorSimulator } from './services/sensorSimulator.js';
import { Logger } from './utils/logger.js';
import { ErrorHandler } from './utils/errorHandler.js';
import { ValidationHelper } from './utils/validation.js';
import { PerformanceMonitor } from './utils/performanceMonitor.js';

// Load environment variables
dotenv.config();

// Initialize logger
const logger = new Logger('IoTDashboardServer');

// Initialize performance monitor
const performanceMonitor = new PerformanceMonitor();

// Validate environment configuration
const config = {
	port: process.env.PORT || 5000,
	corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
	nodeEnv: process.env.NODE_ENV || 'development',
	maxHistoricalRecords: parseInt(process.env.MAX_HISTORICAL_RECORDS) || 10000,
	maxAlerts: parseInt(process.env.MAX_ALERTS) || 1000,
	cleanupInterval: parseInt(process.env.CLEANUP_INTERVAL) || 3600000, // 1 hour
};

logger.info('🚀 Starting IoT Dashboard Backend Server', {
	nodeVersion: process.version,
	environment: config.nodeEnv,
	port: config.port,
	corsOrigin: config.corsOrigin
});

// Create Express application
const app = express();
const server = createServer(app);

// Configure Socket.IO with enhanced options
const io = new Server(server, {
	cors: {
		origin: config.corsOrigin,
		methods: ["GET", "POST", "PUT", "DELETE"],
		credentials: true
	},
	transports: ['websocket', 'polling'],
	pingTimeout: 60000,
	pingInterval: 25000
});

// Request logging middleware
app.use((req, res, next) => {
	const startTime = Date.now();
	const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

	req.requestId = requestId;
	req.startTime = startTime;

	logger.info(`📥 ${req.method} ${req.path}`, {
		requestId,
		method: req.method,
		path: req.path,
		query: req.query,
		userAgent: req.get('User-Agent'),
		ip: req.ip
	});

	// Log response when finished
	res.on('finish', () => {
		const duration = Date.now() - startTime;
		const logLevel = res.statusCode >= 400 ? 'warn' : 'info';

		logger[logLevel](`📤 ${req.method} ${req.path} - ${res.statusCode}`, {
			requestId,
			statusCode: res.statusCode,
			duration: `${duration}ms`,
			contentLength: res.get('content-length') || 0
		});

		// Track performance metrics
		performanceMonitor.recordRequest(req.method, req.path, res.statusCode, duration);
	});

	next();
});

// Security middleware
app.use(helmet({
	contentSecurityPolicy: {
		directives: {
			defaultSrc: ["'self'"],
			scriptSrc: ["'self'", "'unsafe-inline'"],
			styleSrc: ["'self'", "'unsafe-inline'"],
			imgSrc: ["'self'", "data:", "https:"],
			connectSrc: ["'self'", config.corsOrigin]
		}
	},
	crossOriginEmbedderPolicy: false
}));

// Compression middleware
app.use(compression({
	level: 6,
	threshold: 1024,
	filter: (req, res) => {
		if (req.headers['x-no-compression']) {
			return false;
		}
		return compression.filter(req, res);
	}
}));

// CORS middleware with enhanced configuration
app.use(cors({
	origin: config.corsOrigin,
	credentials: true,
	methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
	allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
	exposedHeaders: ['X-Total-Count', 'X-Request-ID']
}));

// Body parsing middleware
app.use(express.json({
	limit: '10mb',
	strict: true
}));
app.use(express.urlencoded({
	extended: true,
	limit: '10mb'
}));

// Initialize core services
logger.info('🔧 Initializing core services...');

const sensorSimulator = new SensorSimulator({
	logger: logger.child('SensorSimulator'),
	config: {
		dataInterval: process.env.SENSOR_DATA_INTERVAL || 3000,
		statusCheckInterval: process.env.STATUS_CHECK_INTERVAL || 30000,
		simulateFailures: process.env.SIMULATE_FAILURES === 'true'
	}
});

const dataProcessor = new DataProcessor({
	logger: logger.child('DataProcessor'),
	config: {
		movingAverageWindow: parseInt(process.env.MOVING_AVERAGE_WINDOW) || 10,
		enableAdvancedAnalytics: process.env.ENABLE_ADVANCED_ANALYTICS !== 'false'
	}
});

const alertSystem = new AlertSystem({
	logger: logger.child('AlertSystem'),
	config: {
		suppressionTime: parseInt(process.env.ALERT_SUPPRESSION_TIME) || 300000,
		maxActiveAlerts: parseInt(process.env.MAX_ACTIVE_ALERTS) || 100,
		enableEmailNotifications: process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true'
	}
});

logger.info('✅ Core services initialized successfully');

/**
 * Data storage layer
 * In production, these would be replaced with proper database connections
 * Current implementation uses in-memory storage for development/demo purposes
 */
class DataStorage {
	constructor() {
		this.historicalData = [];
		this.connectedDevices = new Map();
		this.alerts = [];
		this.sessionData = new Map();
		this.performanceMetrics = [];

		logger.info('📦 Data storage initialized', {
			storageType: 'in-memory',
			warning: 'Use proper database in production'
		});
	}

	/**
	 * Add historical sensor data with automatic cleanup
	 * @param {Object} data - Processed sensor data
	 */
	addHistoricalData(data) {
		this.historicalData.push({
			...data,
			storedAt: new Date().toISOString()
		});

		// Cleanup old data if exceeding limits
		if (this.historicalData.length > config.maxHistoricalRecords) {
			const removedCount = this.historicalData.length - config.maxHistoricalRecords;
			this.historicalData = this.historicalData.slice(-config.maxHistoricalRecords);

			logger.debug('🧹 Cleaned up historical data', {
				removedRecords: removedCount,
				remainingRecords: this.historicalData.length
			});
		}
	}

	/**
	 * Update device information
	 * @param {string} deviceId - Device identifier
	 * @param {Object} deviceInfo - Device information
	 */
	updateDevice(deviceId, deviceInfo) {
		const existingDevice = this.connectedDevices.get(deviceId);
		const isNewDevice = !existingDevice;

		this.connectedDevices.set(deviceId, {
			...deviceInfo,
			updatedAt: new Date().toISOString(),
			firstSeen: existingDevice?.firstSeen || new Date().toISOString()
		});

		if (isNewDevice) {
			logger.info('🆕 New device connected', {
				deviceId,
				deviceName: deviceInfo.name,
				location: deviceInfo.location?.name
			});
		}
	}

	/**
	 * Add alert with automatic cleanup
	 * @param {Object} alert - Alert object
	 */
	addAlert(alert) {
		this.alerts.push(alert);

		// Cleanup old alerts if exceeding limits
		if (this.alerts.length > config.maxAlerts) {
			const removedCount = this.alerts.length - config.maxAlerts;
			this.alerts = this.alerts.slice(-config.maxAlerts);

			logger.debug('🧹 Cleaned up old alerts', {
				removedAlerts: removedCount,
				remainingAlerts: this.alerts.length
			});
		}
	}

	/**
	 * Get historical data for a specific device
	 * @param {string} deviceId - Device identifier
	 * @param {number} hours - Hours of historical data to retrieve
	 * @returns {Array} Filtered historical data
	 */
	getHistoricalData(deviceId, hours = 24) {
		const hoursAgo = new Date();
		hoursAgo.setHours(hoursAgo.getHours() - hours);

		return this.historicalData.filter(
			data => data.deviceId === deviceId && new Date(data.timestamp) >= hoursAgo
		);
	}

	/**
	 * Get all connected devices
	 * @returns {Array} Array of device objects
	 */
	getDevices() {
		return Array.from(this.connectedDevices.values());
	}

	/**
	 * Get alerts with optional filtering
	 * @param {Object} filters - Filter options
	 * @returns {Array} Filtered alerts
	 */
	getAlerts(filters = {}) {
		let filteredAlerts = [...this.alerts];

		if (filters.active !== undefined) {
			const isActive = filters.active === 'true' || filters.active === true;
			filteredAlerts = filteredAlerts.filter(alert =>
				isActive ? alert.status === 'active' : alert.status !== 'active'
			);
		}

		if (filters.severity) {
			filteredAlerts = filteredAlerts.filter(alert =>
				alert.severity === filters.severity
			);
		}

		if (filters.deviceId) {
			filteredAlerts = filteredAlerts.filter(alert =>
				alert.deviceId === filters.deviceId
			);
		}

		const limit = parseInt(filters.limit) || 50;
		return filteredAlerts.slice(-limit);
	}

	/**
	 * Get system statistics
	 * @returns {Object} System statistics
	 */
	getSystemStats() {
		const now = new Date();
		const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);

		const recentData = this.historicalData.filter(
			data => new Date(data.timestamp) >= last24Hours
		);

		const recentAlerts = this.alerts.filter(
			alert => new Date(alert.timestamp) >= last24Hours
		);

		return {
			totalDevices: this.connectedDevices.size,
			onlineDevices: Array.from(this.connectedDevices.values()).filter(
				device => device.status === 'online'
			).length,
			totalDataPoints: this.historicalData.length,
			dataPointsLast24h: recentData.length,
			totalAlerts: this.alerts.length,
			alertsLast24h: recentAlerts.length,
			activeAlerts: this.alerts.filter(alert => alert.status === 'active').length,
			oldestDataPoint: this.historicalData.length > 0 ?
				this.historicalData[0].timestamp : null,
			newestDataPoint: this.historicalData.length > 0 ?
				this.historicalData[this.historicalData.length - 1].timestamp : null
		};
	}

	/**
	 * Perform data cleanup operations
	 */
	cleanup() {
		const beforeHistorical = this.historicalData.length;
		const beforeAlerts = this.alerts.length;

		// Clean historical data older than 7 days
		const sevenDaysAgo = new Date();
		sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

		this.historicalData = this.historicalData.filter(
			data => new Date(data.timestamp) >= sevenDaysAgo
		);

		// Clean alerts older than 30 days
		const thirtyDaysAgo = new Date();
		thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

		this.alerts = this.alerts.filter(
			alert => new Date(alert.timestamp) >= thirtyDaysAgo
		);

		logger.info('🧹 Data cleanup completed', {
			historicalDataRemoved: beforeHistorical - this.historicalData.length,
			alertsRemoved: beforeAlerts - this.alerts.length,
			remainingHistoricalData: this.historicalData.length,
			remainingAlerts: this.alerts.length
		});
	}
}

// Initialize data storage
const dataStorage = new DataStorage();

/**
 * API Routes
 *
 * This section defines all REST API endpoints for the IoT dashboard.
 * All routes include comprehensive error handling, request validation,
 * and detailed logging for monitoring and debugging purposes.
 */

/**
 * Health check endpoint
 * GET /api/health
 *
 * Returns system health status and performance metrics
 */
app.get('/api/health', async (req, res) => {
	try {
		const startTime = Date.now();
		const systemStats = dataStorage.getSystemStats();
		const memoryUsage = process.memoryUsage();

		const healthData = {
			status: 'healthy',
			timestamp: new Date().toISOString(),
			requestId: req.requestId,
			server: {
				uptime: Math.floor(process.uptime()),
				nodeVersion: process.version,
				environment: config.nodeEnv,
				memoryUsage: {
					rss: `${Math.round(memoryUsage.rss / 1024 / 1024)}MB`,
					heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
					heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`
				}
			},
			websocket: {
				connectedClients: io.engine.clientsCount,
				totalConnections: performanceMonitor.getWebSocketStats().totalConnections
			},
			data: systemStats,
			performance: {
				averageResponseTime: performanceMonitor.getAverageResponseTime(),
				requestsPerMinute: performanceMonitor.getRequestsPerMinute(),
				errorRate: performanceMonitor.getErrorRate()
			}
		};

		// Add warning if system resources are high
		const heapUsedPercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
		if (heapUsedPercent > 80) {
			healthData.warnings = healthData.warnings || [];
			healthData.warnings.push('High memory usage detected');
		}

		const responseTime = Date.now() - startTime;
		res.set('X-Response-Time', `${responseTime}ms`);
		res.set('X-Request-ID', req.requestId);

		logger.info('📊 Health check requested', {
			requestId: req.requestId,
			responseTime,
			connectedClients: healthData.websocket.connectedClients,
			memoryUsedMB: Math.round(memoryUsage.heapUsed / 1024 / 1024)
		});

		res.json(healthData);
	} catch (error) {
		logger.error('❌ Health check failed', {
			requestId: req.requestId,
			error: error.message,
			stack: error.stack
		});

		res.status(500).json({
			status: 'error',
			message: 'Health check failed',
			requestId: req.requestId,
			timestamp: new Date().toISOString()
		});
	}
});

/**
 * Get all devices
 * GET /api/devices
 *
 * Returns a list of all registered IoT devices with their current status
 */
app.get('/api/devices', (req, res) => {
	try {
		const devices = dataStorage.getDevices();

		// Add additional computed fields
		const enrichedDevices = devices.map(device => ({
			...device,
			isOnline: device.status === 'online',
			lastSeenAgo: device.lastSeen ?
				Math.floor((Date.now() - new Date(device.lastSeen).getTime()) / 1000) : null,
			batteryStatus: device.batteryLevel > 20 ? 'normal' :
				device.batteryLevel > 10 ? 'low' : 'critical'
		}));

		res.set('X-Total-Count', enrichedDevices.length.toString());
		res.set('X-Request-ID', req.requestId);

		logger.info('📱 Devices list requested', {
			requestId: req.requestId,
			deviceCount: enrichedDevices.length,
			onlineDevices: enrichedDevices.filter(d => d.isOnline).length
		});

		res.json(enrichedDevices);
	} catch (error) {
		logger.error('❌ Failed to retrieve devices', {
			requestId: req.requestId,
			error: error.message
		});

		res.status(500).json({
			error: 'Failed to retrieve devices',
			message: error.message,
			requestId: req.requestId
		});
	}
});

/**
 * Get historical data for a specific device
 * GET /api/historical/:deviceId
 *
 * Query parameters:
 * - hours: Number of hours of historical data (default: 24, max: 168)
 * - metrics: Comma-separated list of metrics to include
 * - aggregation: Data aggregation level (raw, minute, hour)
 */
app.get('/api/historical/:deviceId', (req, res) => {
	try {
		const { deviceId } = req.params;
		const {
			hours = 24,
			metrics = 'all',
			aggregation = 'raw',
			limit = 1000
		} = req.query;

		// Validate parameters
		const hoursNum = parseInt(hours);
		const limitNum = parseInt(limit);

		if (isNaN(hoursNum) || hoursNum < 1 || hoursNum > 168) {
			return res.status(400).json({
				error: 'Invalid hours parameter',
				message: 'Hours must be between 1 and 168 (7 days)',
				requestId: req.requestId
			});
		}

		if (isNaN(limitNum) || limitNum < 1 || limitNum > 10000) {
			return res.status(400).json({
				error: 'Invalid limit parameter',
				message: 'Limit must be between 1 and 10000',
				requestId: req.requestId
			});
		}

		// Validate device exists
		const device = dataStorage.connectedDevices.get(deviceId);
		if (!device) {
			logger.warn('🔍 Historical data requested for unknown device', {
				requestId: req.requestId,
				deviceId
			});

			return res.status(404).json({
				error: 'Device not found',
				message: `Device with ID ${deviceId} not found`,
				requestId: req.requestId
			});
		}

		let deviceData = dataStorage.getHistoricalData(deviceId, hoursNum);

		// Apply metric filtering
		if (metrics !== 'all') {
			const requestedMetrics = metrics.split(',').map(m => m.trim());
			deviceData = deviceData.map(data => ({
				...data,
				measurements: Object.keys(data.measurements)
					.filter(key => requestedMetrics.includes(key))
					.reduce((obj, key) => {
						obj[key] = data.measurements[key];
						return obj;
					}, {})
			}));
		}

		// Apply aggregation if requested
		if (aggregation !== 'raw' && deviceData.length > 0) {
			deviceData = aggregateData(deviceData, aggregation);
		}

		// Apply limit
		if (deviceData.length > limitNum) {
			deviceData = deviceData.slice(-limitNum);
		}

		res.set('X-Total-Count', deviceData.length.toString());
		res.set('X-Device-ID', deviceId);
		res.set('X-Request-ID', req.requestId);

		logger.info('📈 Historical data requested', {
			requestId: req.requestId,
			deviceId,
			hours: hoursNum,
			dataPoints: deviceData.length,
			metrics: metrics === 'all' ? 'all' : metrics.split(',').length,
			aggregation
		});

		res.json(deviceData);
	} catch (error) {
		logger.error('❌ Failed to retrieve historical data', {
			requestId: req.requestId,
			deviceId: req.params.deviceId,
			error: error.message,
			stack: error.stack
		});

		res.status(500).json({
			error: 'Failed to retrieve historical data',
			message: error.message,
			requestId: req.requestId
		});
	}
});

/**
 * Get alerts with filtering options
 * GET /api/alerts
 *
 * Query parameters:
 * - active: Filter by active status (true/false)
 * - severity: Filter by severity level
 * - deviceId: Filter by device ID
 * - limit: Maximum number of alerts to return
 */
app.get('/api/alerts', (req, res) => {
	try {
		const filters = {
			active: req.query.active,
			severity: req.query.severity,
			deviceId: req.query.deviceId,
			limit: req.query.limit
		};

		// Validate severity if provided
		if (filters.severity && !['critical', 'warning', 'error', 'info'].includes(filters.severity)) {
			return res.status(400).json({
				error: 'Invalid severity parameter',
				message: 'Severity must be one of: critical, warning, error, info',
				requestId: req.requestId
			});
		}

		const filteredAlerts = dataStorage.getAlerts(filters);

		// Add additional computed fields
		const enrichedAlerts = filteredAlerts.map(alert => ({
			...alert,
			age: Math.floor((Date.now() - new Date(alert.timestamp).getTime()) / 1000),
			isActive: alert.status === 'active',
			isAcknowledged: alert.status === 'acknowledged',
			isResolved: alert.status === 'resolved'
		}));

		res.set('X-Total-Count', enrichedAlerts.length.toString());
		res.set('X-Request-ID', req.requestId);

		logger.info('🚨 Alerts requested', {
			requestId: req.requestId,
			filters,
			alertCount: enrichedAlerts.length,
			activeAlerts: enrichedAlerts.filter(a => a.isActive).length
		});

		res.json(enrichedAlerts);
	} catch (error) {
		logger.error('❌ Failed to retrieve alerts', {
			requestId: req.requestId,
			error: error.message
		});

		res.status(500).json({
			error: 'Failed to retrieve alerts',
			message: error.message,
			requestId: req.requestId
		});
	}
});

/**
 * Acknowledge an alert
 * POST /api/alerts/:alertId/acknowledge
 *
 * Body parameters:
 * - reason: Optional reason for acknowledgment
 * - userId: User ID acknowledging the alert
 */
app.post('/api/alerts/:alertId/acknowledge', (req, res) => {
	try {
		const { alertId } = req.params;
		const { reason, userId } = req.body;

		// Validate alertId format (UUID)
		const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
		if (!uuidRegex.test(alertId)) {
			return res.status(400).json({
				error: 'Invalid alert ID format',
				message: 'Alert ID must be a valid UUID',
				requestId: req.requestId
			});
		}

		const alert = dataStorage.alerts.find(a => a.id === alertId);

		if (!alert) {
			logger.warn('🔍 Attempt to acknowledge non-existent alert', {
				requestId: req.requestId,
				alertId
			});

			return res.status(404).json({
				error: 'Alert not found',
				message: `Alert with ID ${alertId} not found`,
				requestId: req.requestId
			});
		}

		if (alert.status !== 'active') {
			return res.status(400).json({
				error: 'Alert cannot be acknowledged',
				message: `Alert is already ${alert.status}`,
				requestId: req.requestId
			});
		}

		// Update alert status
		alert.status = 'acknowledged';
		alert.acknowledgedAt = new Date().toISOString();
		alert.acknowledgment = {
			reason: reason || 'No reason provided',
			userId: userId || 'anonymous',
			timestamp: new Date().toISOString()
		};

		// Broadcast acknowledgment to all connected clients
		io.emit('alert_acknowledged', {
			alertId: alert.id,
			alert: alert,
			acknowledgedBy: userId || 'anonymous',
			timestamp: alert.acknowledgedAt
		});

		logger.info('✅ Alert acknowledged', {
			requestId: req.requestId,
			alertId,
			deviceId: alert.deviceId,
			severity: alert.severity,
			acknowledgedBy: userId || 'anonymous',
			reason: reason || 'No reason provided'
		});

		res.json({
			success: true,
			alert: alert,
			message: 'Alert acknowledged successfully',
			requestId: req.requestId
		});
	} catch (error) {
		logger.error('❌ Failed to acknowledge alert', {
			requestId: req.requestId,
			alertId: req.params.alertId,
			error: error.message,
			stack: error.stack
		});

		res.status(500).json({
			error: 'Failed to acknowledge alert',
			message: error.message,
			requestId: req.requestId
		});
	}
});

/**
 * Get system statistics and analytics
 * GET /api/analytics
 */
app.get('/api/analytics', (req, res) => {
	try {
		const systemStats = dataStorage.getSystemStats();
		const performanceStats = performanceMonitor.getDetailedStats();
		const alertStats = alertSystem.getAlertStatistics();

		const analytics = {
			system: systemStats,
			performance: performanceStats,
			alerts: alertStats,
			timestamp: new Date().toISOString(),
			requestId: req.requestId
		};

		logger.info('📊 Analytics requested', {
			requestId: req.requestId,
			totalDevices: systemStats.totalDevices,
			dataPointsLast24h: systemStats.dataPointsLast24h
		});

		res.json(analytics);
	} catch (error) {
		logger.error('❌ Failed to retrieve analytics', {
			requestId: req.requestId,
			error: error.message
		});

		res.status(500).json({
			error: 'Failed to retrieve analytics',
			message: error.message,
			requestId: req.requestId
		});
	}
});

/**
 * Data aggregation helper function
 * @param {Array} data - Raw data points
 * @param {string} level - Aggregation level (minute, hour)
 * @returns {Array} Aggregated data
 */
function aggregateData(data, level) {
	if (level === 'raw' || data.length === 0) return data;

	const intervalMs = level === 'minute' ? 60000 : 3600000; // 1 min or 1 hour
	const aggregated = new Map();

	data.forEach(point => {
		const timestamp = new Date(point.timestamp);
		const intervalStart = new Date(Math.floor(timestamp.getTime() / intervalMs) * intervalMs);
		const key = intervalStart.toISOString();

		if (!aggregated.has(key)) {
			aggregated.set(key, {
				...point,
				timestamp: key,
				measurements: {},
				dataPoints: 0
			});
		}

		const existing = aggregated.get(key);
		existing.dataPoints++;

		// Average numerical measurements
		Object.keys(point.measurements).forEach(metric => {
			if (typeof point.measurements[metric] === 'number') {
				existing.measurements[metric] = existing.measurements[metric] || 0;
				existing.measurements[metric] += point.measurements[metric];
			}
		});
	});

	// Calculate averages
	return Array.from(aggregated.values()).map(point => {
		Object.keys(point.measurements).forEach(metric => {
			if (typeof point.measurements[metric] === 'number') {
				point.measurements[metric] = Math.round(
					(point.measurements[metric] / point.dataPoints) * 100
				) / 100;
			}
		});
		delete point.dataPoints;
		return point;
	});
}

/**
 * WebSocket Connection Management
 *
 * Handles real-time communication between the server and connected clients.
 * Includes connection tracking, room management, and event handling.
 */

// Track WebSocket connections and subscriptions
const connectedClients = new Map();
const deviceSubscriptions = new Map();

io.on('connection', (socket) => {
	const clientInfo = {
		id: socket.id,
		connectedAt: new Date().toISOString(),
		userAgent: socket.request.headers['user-agent'],
		remoteAddress: socket.request.connection.remoteAddress,
		subscriptions: new Set()
	};

	connectedClients.set(socket.id, clientInfo);
	performanceMonitor.recordWebSocketConnection();

	logger.info('🔌 WebSocket client connected', {
		socketId: socket.id,
		clientsCount: io.engine.clientsCount,
		userAgent: clientInfo.userAgent,
		remoteAddress: clientInfo.remoteAddress
	});

	// Send initial data to newly connected client
	socket.emit('connection_established', {
		socketId: socket.id,
		serverTime: new Date().toISOString(),
		availableDevices: dataStorage.getDevices().map(d => ({ id: d.id, name: d.name })),
		systemStatus: {
			uptime: process.uptime(),
			totalDevices: dataStorage.connectedDevices.size,
			activeAlerts: dataStorage.alerts.filter(a => a.status === 'active').length
		}
	});

	/**
	 * Handle device subscription requests
	 * Clients can subscribe to specific devices to receive targeted updates
	 */
	socket.on('subscribe_device', (data) => {
		try {
			const deviceId = typeof data === 'string' ? data : data?.deviceId;

			if (!deviceId || typeof deviceId !== 'string') {
				socket.emit('subscription_error', {
					error: 'Invalid device ID',
					message: 'Device ID must be a non-empty string'
				});
				return;
			}

			// Check if device exists
			const device = dataStorage.connectedDevices.get(deviceId);
			if (!device) {
				socket.emit('subscription_error', {
					error: 'Device not found',
					message: `Device with ID ${deviceId} not found`,
					deviceId
				});
				return;
			}

			// Add to device-specific room
			socket.join(`device_${deviceId}`);

			// Update tracking
			const client = connectedClients.get(socket.id);
			if (client) {
				client.subscriptions.add(deviceId);
			}

			if (!deviceSubscriptions.has(deviceId)) {
				deviceSubscriptions.set(deviceId, new Set());
			}
			deviceSubscriptions.get(deviceId).add(socket.id);

			// Send latest data for subscribed device
			const latestData = dataStorage.getHistoricalData(deviceId, 1);
			if (latestData.length > 0) {
				socket.emit('device_data', latestData[latestData.length - 1]);
			}

			socket.emit('subscription_confirmed', {
				deviceId,
				deviceName: device.name,
				subscribedAt: new Date().toISOString()
			});

			logger.info('📡 Device subscription added', {
				socketId: socket.id,
				deviceId,
				deviceName: device.name,
				totalSubscriptions: client?.subscriptions.size || 0
			});
		} catch (error) {
			logger.error('❌ Failed to process device subscription', {
				socketId: socket.id,
				error: error.message,
				data
			});

			socket.emit('subscription_error', {
				error: 'Subscription failed',
				message: error.message
			});
		}
	});

	/**
	 * Handle device unsubscription requests
	 */
	socket.on('unsubscribe_device', (data) => {
		try {
			const deviceId = typeof data === 'string' ? data : data?.deviceId;

			if (!deviceId) {
				socket.emit('subscription_error', {
					error: 'Invalid device ID',
					message: 'Device ID is required for unsubscription'
				});
				return;
			}

			// Remove from device-specific room
			socket.leave(`device_${deviceId}`);

			// Update tracking
			const client = connectedClients.get(socket.id);
			if (client) {
				client.subscriptions.delete(deviceId);
			}

			const deviceSubs = deviceSubscriptions.get(deviceId);
			if (deviceSubs) {
				deviceSubs.delete(socket.id);
				if (deviceSubs.size === 0) {
					deviceSubscriptions.delete(deviceId);
				}
			}

			socket.emit('unsubscription_confirmed', {
				deviceId,
				unsubscribedAt: new Date().toISOString()
			});

			logger.info('📡 Device subscription removed', {
				socketId: socket.id,
				deviceId,
				remainingSubscriptions: client?.subscriptions.size || 0
			});
		} catch (error) {
			logger.error('❌ Failed to process device unsubscription', {
				socketId: socket.id,
				error: error.message,
				data
			});

			socket.emit('subscription_error', {
				error: 'Unsubscription failed',
				message: error.message
			});
		}
	});

	/**
	 * Handle client status requests
	 */
	socket.on('get_status', () => {
		const client = connectedClients.get(socket.id);
		socket.emit('status_response', {
			socketId: socket.id,
			connectedAt: client?.connectedAt,
			subscriptions: Array.from(client?.subscriptions || []),
			serverTime: new Date().toISOString()
		});
	});

	/**
	 * Handle ping requests for connection testing
	 */
	socket.on('ping', (data) => {
		socket.emit('pong', {
			...data,
			serverTime: new Date().toISOString(),
			roundTripTime: data?.clientTime ? Date.now() - data.clientTime : null
		});
	});

	/**
	 * Handle client disconnection
	 */
	socket.on('disconnect', (reason) => {
		const client = connectedClients.get(socket.id);

		// Clean up subscriptions
		if (client?.subscriptions) {
			client.subscriptions.forEach(deviceId => {
				const deviceSubs = deviceSubscriptions.get(deviceId);
				if (deviceSubs) {
					deviceSubs.delete(socket.id);
					if (deviceSubs.size === 0) {
						deviceSubscriptions.delete(deviceId);
					}
				}
			});
		}

		connectedClients.delete(socket.id);
		performanceMonitor.recordWebSocketDisconnection();

		logger.info('🔌 WebSocket client disconnected', {
			socketId: socket.id,
			reason,
			connectionDuration: client ?
				Math.floor((Date.now() - new Date(client.connectedAt).getTime()) / 1000) : null,
			remainingClients: io.engine.clientsCount,
			subscriptionsRemoved: client?.subscriptions.size || 0
		});
	});

	/**
	 * Handle connection errors
	 */
	socket.on('error', (error) => {
		logger.error('🔌 WebSocket connection error', {
			socketId: socket.id,
			error: error.message,
			stack: error.stack
		});
	});
});

/**
 * Sensor Data Processing and Broadcasting
 *
 * This section handles the processing of incoming sensor data,
 * storage, alert checking, and real-time broadcasting to connected clients.
 */

// Enhanced sensor data processing with comprehensive logging and error handling
sensorSimulator.on('data', async (sensorData) => {
	const processingStartTime = Date.now();

	try {
		logger.debug('📊 Processing sensor data', {
			deviceId: sensorData.deviceId,
			timestamp: sensorData.timestamp,
			status: sensorData.status,
			batteryLevel: sensorData.batteryLevel
		});

		// Process the raw sensor data through data processor
		const processedData = dataProcessor.process(sensorData);

		// Update device information in storage
		dataStorage.updateDevice(processedData.deviceId, {
			id: processedData.deviceId,
			name: processedData.deviceName,
			location: processedData.location,
			lastSeen: processedData.timestamp,
			status: processedData.status,
			batteryLevel: processedData.batteryLevel,
			type: sensorData.type || 'air_quality'
		});

		// Store historical data
		dataStorage.addHistoricalData(processedData);

		// Check for alerts and process them
		const newAlerts = alertSystem.checkAlerts(processedData);
		if (newAlerts.length > 0) {
			// Store alerts
			newAlerts.forEach(alert => dataStorage.addAlert(alert));

			// Broadcast new alerts to all connected clients
			newAlerts.forEach(alert => {
				io.emit('new_alert', {
					alert,
					timestamp: new Date().toISOString(),
					deviceName: processedData.deviceName
				});

				logger.warn('🚨 New alert generated', {
					alertId: alert.id,
					deviceId: alert.deviceId,
					severity: alert.severity,
					metric: alert.metric,
					value: alert.value,
					threshold: alert.threshold,
					message: alert.message
				});
			});
		}

		// Broadcast processed data to all connected clients
		const broadcastData = {
			...processedData,
			broadcastAt: new Date().toISOString(),
			processingTime: Date.now() - processingStartTime
		};

		// Send to all clients
		io.emit('sensor_data', broadcastData);

		// Send device-specific data to subscribed clients
		const deviceSubscribers = deviceSubscriptions.get(processedData.deviceId);
		if (deviceSubscribers && deviceSubscribers.size > 0) {
			io.to(`device_${processedData.deviceId}`).emit('device_data', {
				...broadcastData,
				subscribersNotified: deviceSubscribers.size
			});

			logger.debug('📡 Device-specific data broadcast', {
				deviceId: processedData.deviceId,
				subscribersCount: deviceSubscribers.size
			});
		}

		// Track performance metrics
		const processingTime = Date.now() - processingStartTime;
		performanceMonitor.recordDataProcessing(processingTime);

		// Log data processing completion (only for slow processing or errors)
		if (processingTime > 100 || newAlerts.length > 0) {
			logger.info('📊 Sensor data processed', {
				deviceId: processedData.deviceId,
				processingTime: `${processingTime}ms`,
				alertsGenerated: newAlerts.length,
				clientsNotified: io.engine.clientsCount,
				dataQuality: processedData.metadata?.dataQuality,
				healthScore: processedData.analytics?.healthIndex?.score
			});
		}

	} catch (error) {
		const processingTime = Date.now() - processingStartTime;

		logger.error('❌ Failed to process sensor data', {
			deviceId: sensorData?.deviceId,
			error: error.message,
			stack: error.stack,
			processingTime: `${processingTime}ms`,
			sensorDataKeys: Object.keys(sensorData || {})
		});

		// Broadcast error to monitoring clients (if any)
		io.emit('processing_error', {
			deviceId: sensorData?.deviceId,
			error: 'Data processing failed',
			timestamp: new Date().toISOString(),
			processingTime
		});

		// Track error in performance monitor
		performanceMonitor.recordError('data_processing', error);
	}
});

/**
 * Enhanced error handling for sensor simulator
 */
sensorSimulator.on('error', (error) => {
	logger.error('❌ Sensor simulator error', {
		error: error.message,
		stack: error.stack,
		timestamp: new Date().toISOString()
	});

	// Broadcast system error to all clients
	io.emit('system_error', {
		component: 'sensor_simulator',
		error: 'Sensor simulation error occurred',
		timestamp: new Date().toISOString()
	});
});

/**
 * Enhanced error handling for data processor
 */
dataProcessor.on('error', (error) => {
	logger.error('❌ Data processor error', {
		error: error.message,
		stack: error.stack,
		timestamp: new Date().toISOString()
	});
});

/**
 * Enhanced error handling for alert system
 */
alertSystem.on('error', (error) => {
	logger.error('❌ Alert system error', {
		error: error.message,
		stack: error.stack,
		timestamp: new Date().toISOString()
	});
});

/**
 * Error Handling Middleware
 *
 * Global error handler for unhandled errors in Express routes
 */
app.use((error, req, res, next) => {
	logger.error('🚨 Unhandled route error', {
		requestId: req.requestId,
		error: error.message,
		stack: error.stack,
		method: req.method,
		path: req.path,
		body: req.body
	});

	res.status(error.status || 500).json({
		error: 'Internal server error',
		message: config.nodeEnv === 'development' ? error.message : 'An unexpected error occurred',
		requestId: req.requestId,
		timestamp: new Date().toISOString()
	});
});

/**
 * 404 Handler for unknown routes
 */
app.use('*', (req, res) => {
	logger.warn('❓ Route not found', {
		requestId: req.requestId,
		method: req.method,
		path: req.path,
		userAgent: req.get('User-Agent')
	});

	res.status(404).json({
		error: 'Route not found',
		message: `${req.method} ${req.path} is not a valid endpoint`,
		requestId: req.requestId,
		timestamp: new Date().toISOString(),
		availableEndpoints: [
			'GET /api/health',
			'GET /api/devices',
			'GET /api/historical/:deviceId',
			'GET /api/alerts',
			'POST /api/alerts/:alertId/acknowledge',
			'GET /api/analytics'
		]
	});
});

/**
 * Scheduled Tasks and Cleanup
 */

// Data cleanup task
const cleanupInterval = setInterval(() => {
	try {
		logger.info('🧹 Starting scheduled data cleanup...');

		dataStorage.cleanup();
		alertSystem.cleanup();
		performanceMonitor.cleanup();

		// Force garbage collection if available (development)
		if (global.gc && config.nodeEnv === 'development') {
			global.gc();
			logger.debug('🗑️ Garbage collection triggered');
		}

		logger.info('✅ Scheduled cleanup completed');
	} catch (error) {
		logger.error('❌ Cleanup task failed', {
			error: error.message,
			stack: error.stack
		});
	}
}, config.cleanupInterval);

// System health monitoring
const healthCheckInterval = setInterval(() => {
	try {
		const memoryUsage = process.memoryUsage();
		const heapUsedPercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;

		// Log warnings for high resource usage
		if (heapUsedPercent > 85) {
			logger.warn('⚠️ High memory usage detected', {
				heapUsedPercent: Math.round(heapUsedPercent),
				heapUsedMB: Math.round(memoryUsage.heapUsed / 1024 / 1024),
				heapTotalMB: Math.round(memoryUsage.heapTotal / 1024 / 1024)
			});
		}

		// Check for stale WebSocket connections
		const staleConnections = Array.from(connectedClients.entries()).filter(
			([, client]) => Date.now() - new Date(client.connectedAt).getTime() > 3600000 // 1 hour
		);

		if (staleConnections.length > 0) {
			logger.warn('⚠️ Stale WebSocket connections detected', {
				staleConnections: staleConnections.length,
				totalConnections: connectedClients.size
			});
		}

		// Log system status (only if there are issues or in development)
		if (heapUsedPercent > 70 || staleConnections.length > 0 || config.nodeEnv === 'development') {
			logger.info('💊 System health check', {
				uptime: Math.floor(process.uptime()),
				memoryUsedPercent: Math.round(heapUsedPercent),
				activeConnections: io.engine.clientsCount,
				connectedDevices: dataStorage.connectedDevices.size,
				historicalDataPoints: dataStorage.historicalData.length,
				activeAlerts: dataStorage.alerts.filter(a => a.status === 'active').length
			});
		}

	} catch (error) {
		logger.error('❌ Health check failed', {
			error: error.message
		});
	}
}, 300000); // Every 5 minutes

/**
 * Graceful Shutdown Handling
 */
const gracefulShutdown = (signal) => {
	logger.info(`🛑 ${signal} received, starting graceful shutdown...`);

	// Stop accepting new connections
	server.close((err) => {
		if (err) {
			logger.error('❌ Error during server shutdown', { error: err.message });
		} else {
			logger.info('✅ HTTP server closed');
		}
	});

	// Disconnect all WebSocket clients gracefully
	io.close(() => {
		logger.info('✅ WebSocket server closed');
	});

	// Stop sensor simulation
	try {
		sensorSimulator.stop();
		logger.info('✅ Sensor simulator stopped');
	} catch (error) {
		logger.error('❌ Error stopping sensor simulator', { error: error.message });
	}

	// Clear intervals
	clearInterval(cleanupInterval);
	clearInterval(healthCheckInterval);

	// Final cleanup
	try {
		dataStorage.cleanup();
		logger.info('✅ Final data cleanup completed');
	} catch (error) {
		logger.error('❌ Error during final cleanup', { error: error.message });
	}

	// Log shutdown statistics
	logger.info('📊 Shutdown statistics', {
		uptime: Math.floor(process.uptime()),
		totalDataProcessed: dataStorage.historicalData.length,
		totalAlertsGenerated: dataStorage.alerts.length,
		peakConnectedClients: performanceMonitor.getPeakConnections(),
		totalRequests: performanceMonitor.getTotalRequests()
	});

	logger.info('👋 Graceful shutdown completed');

	// Exit the process
	process.exit(0);
};

// Register shutdown handlers
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
	logger.error('🚨 Uncaught Exception', {
		error: error.message,
		stack: error.stack,
		timestamp: new Date().toISOString()
	});

	// Attempt graceful shutdown
	gracefulShutdown('UNCAUGHT_EXCEPTION');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
	logger.error('🚨 Unhandled Promise Rejection', {
		reason: reason?.message || reason,
		stack: reason?.stack,
		promise: promise.toString(),
		timestamp: new Date().toISOString()
	});

	// Don't exit on promise rejection, just log it
});

/**
 * Server Startup
 */
async function startServer() {
	try {
		// Start the sensor simulation
		logger.info('🎯 Starting sensor simulation...');
		sensorSimulator.start();
		logger.info('✅ Sensor simulation started');

		// Start the HTTP server
		await new Promise((resolve, reject) => {
			server.listen(config.port, (error) => {
				if (error) {
					reject(error);
				} else {
					resolve();
				}
			});
		});

		logger.info('🚀 IoT Dashboard Backend Server started successfully', {
			port: config.port,
			environment: config.nodeEnv,
			corsOrigin: config.corsOrigin,
			nodeVersion: process.version,
			memoryLimit: process.env.NODE_OPTIONS?.includes('max-old-space-size') ?
				process.env.NODE_OPTIONS.match(/--max-old-space-size=(\d+)/)?.[1] + 'MB' : 'default',
			uptime: process.uptime()
		});

		// Log initial system state
		logger.info('📊 Initial system state', {
			simulatedDevices: sensorSimulator.devices?.length || 0,
			configuredAlertRules: alertSystem.alertRules?.length || 0,
			dataRetentionLimit: config.maxHistoricalRecords,
			alertRetentionLimit: config.maxAlerts,
			cleanupInterval: `${config.cleanupInterval / 1000}s`
		});

		// Log helpful URLs
		logger.info('🔗 Server endpoints', {
			healthCheck: `http://localhost:${config.port}/api/health`,
			devices: `http://localhost:${config.port}/api/devices`,
			alerts: `http://localhost:${config.port}/api/alerts`,
			analytics: `http://localhost:${config.port}/api/analytics`
		});

	} catch (error) {
		logger.error('❌ Failed to start server', {
			error: error.message,
			stack: error.stack,
			port: config.port
		});

		process.exit(1);
	}
}

// Start the server
startServer();

export default app;
