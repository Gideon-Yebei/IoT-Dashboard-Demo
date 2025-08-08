/**
 * Performance Monitor Utility
 *
 * Tracks and analyzes system performance metrics including response times,
 * memory usage, WebSocket connections, and error rates for the IoT Dashboard.
 *
 * Features:
 * - Request/response time tracking
 * - Memory and CPU usage monitoring
 * - WebSocket connection metrics
 * - Error rate analysis
 * - Performance trend analysis
 * - Resource usage alerts
 *
 * @author IoT Dashboard Team
 * @version 1.0.0
 */

import { Logger } from './logger.js';

export class PerformanceMonitor {
	/**
	 * Create a new performance monitor instance
	 * @param {Object} options - Configuration options
	 */
	constructor(options = {}) {
		this.logger = options.logger || new Logger('PerformanceMonitor');
		this.options = {
			maxDataPoints: options.maxDataPoints || 1000,
			aggregationInterval: options.aggregationInterval || 60000, // 1 minute
			memoryThreshold: options.memoryThreshold || 80, // 80% memory usage
			responseTimeThreshold: options.responseTimeThreshold || 1000, // 1 second
			errorRateThreshold: options.errorRateThreshold || 5, // 5% error rate
			...options
		};

		// Initialize metrics storage
		this.metrics = {
			requests: [],
			responses: [],
			errors: [],
			websocketConnections: [],
			dataProcessing: [],
			systemStats: []
		};

		// Initialize counters
		this.counters = {
			totalRequests: 0,
			totalErrors: 0,
			totalWebSocketConnections: 0,
			totalWebSocketDisconnections: 0,
			totalDataProcessed: 0,
			peakConnections: 0,
			peakMemoryUsage: 0,
			startTime: Date.now()
		};

		// Initialize aggregated data
		this.aggregated = {
			hourly: [],
			daily: [],
			lastAggregation: Date.now()
		};

		// Start periodic monitoring
		this.startPeriodicMonitoring();
	}

	/**
	 * Record an HTTP request
	 * @param {string} method - HTTP method
	 * @param {string} path - Request path
	 * @param {number} statusCode - Response status code
	 * @param {number} duration - Request duration in milliseconds
	 */
	recordRequest(method, path, statusCode, duration) {
		const timestamp = Date.now();

		const requestMetric = {
			timestamp,
			method,
			path,
			statusCode,
			duration,
			isError: statusCode >= 400
		};

		this.metrics.requests.push(requestMetric);
		this.counters.totalRequests++;

		if (statusCode >= 400) {
			this.recordError('http_request', new Error(`HTTP ${statusCode}`));
		}

		// Check for slow requests
		if (duration > this.options.responseTimeThreshold) {
			this.logger.warn('🐌 Slow request detected', {
				method,
				path,
				duration: `${duration}ms`,
				statusCode
			});
		}

		// Cleanup old data
		this.cleanupOldData();
	}

	/**
	 * Record an error occurrence
	 * @param {string} type - Error type
	 * @param {Error} error - Error object
	 */
	recordError(type, error) {
		const timestamp = Date.now();

		const errorMetric = {
			timestamp,
			type,
			message: error.message,
			stack: error.stack,
			name: error.name
		};

		this.metrics.errors.push(errorMetric);
		this.counters.totalErrors++;

		// Check error rate
		this.checkErrorRate();

		// Cleanup old data
		this.cleanupOldData();
	}

	/**
	 * Record WebSocket connection
	 */
	recordWebSocketConnection() {
		const timestamp = Date.now();

		this.metrics.websocketConnections.push({
			timestamp,
			type: 'connection'
		});

		this.counters.totalWebSocketConnections++;

		// Update peak connections
		const currentConnections = this.getCurrentWebSocketConnections();
		if (currentConnections > this.counters.peakConnections) {
			this.counters.peakConnections = currentConnections;
		}

		this.logger.debug('📡 WebSocket connection recorded', {
			totalConnections: this.counters.totalWebSocketConnections,
			currentConnections
		});
	}

	/**
	 * Record WebSocket disconnection
	 */
	recordWebSocketDisconnection() {
		const timestamp = Date.now();

		this.metrics.websocketConnections.push({
			timestamp,
			type: 'disconnection'
		});

		this.counters.totalWebSocketDisconnections++;

		this.logger.debug('📡 WebSocket disconnection recorded', {
			totalDisconnections: this.counters.totalWebSocketDisconnections,
			currentConnections: this.getCurrentWebSocketConnections()
		});
	}

	/**
	 * Record data processing metrics
	 * @param {number} processingTime - Processing time in milliseconds
	 */
	recordDataProcessing(processingTime) {
		const timestamp = Date.now();

		const processingMetric = {
			timestamp,
			processingTime
		};

		this.metrics.dataProcessing.push(processingMetric);
		this.counters.totalDataProcessed++;

		// Check for slow processing
		if (processingTime > 100) {
			this.logger.warn('🐌 Slow data processing detected', {
				processingTime: `${processingTime}ms`,
				totalProcessed: this.counters.totalDataProcessed
			});
		}

		// Cleanup old data
		this.cleanupOldData();
	}

	/**
	 * Record system statistics
	 */
	recordSystemStats() {
		const timestamp = Date.now();
		const memoryUsage = process.memoryUsage();
		const cpuUsage = process.cpuUsage();

		const systemStat = {
			timestamp,
			memory: {
				rss: memoryUsage.rss,
				heapTotal: memoryUsage.heapTotal,
				heapUsed: memoryUsage.heapUsed,
				external: memoryUsage.external,
				heapUsedPercent: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100
			},
			cpu: {
				user: cpuUsage.user,
				system: cpuUsage.system
			},
			uptime: process.uptime(),
			activeHandles: process._getActiveHandles?.().length || 0,
			activeRequests: process._getActiveRequests?.().length || 0
		};

		this.metrics.systemStats.push(systemStat);

		// Update peak memory usage
		if (systemStat.memory.heapUsedPercent > this.counters.peakMemoryUsage) {
			this.counters.peakMemoryUsage = systemStat.memory.heapUsedPercent;
		}

		// Check memory threshold
		if (systemStat.memory.heapUsedPercent > this.options.memoryThreshold) {
			this.logger.warn('⚠️ High memory usage detected', {
				heapUsedPercent: Math.round(systemStat.memory.heapUsedPercent),
				heapUsedMB: Math.round(systemStat.memory.heapUsed / 1024 / 1024),
				threshold: this.options.memoryThreshold
			});
		}

		// Cleanup old data
		this.cleanupOldData();
	}

	/**
	 * Get current WebSocket connections count
	 * @returns {number} Current connections count
	 */
	getCurrentWebSocketConnections() {
		const now = Date.now();
		const recentWindow = 60000; // 1 minute window

		const recentConnections = this.metrics.websocketConnections.filter(
			conn => now - conn.timestamp <= recentWindow
		);

		const connections = recentConnections.filter(conn => conn.type === 'connection').length;
		const disconnections = recentConnections.filter(conn => conn.type === 'disconnection').length;

		return Math.max(0, connections - disconnections);
	}

	/**
	 * Get average response time over a time period
	 * @param {number} timeWindow - Time window in milliseconds
	 * @returns {number} Average response time
	 */
	getAverageResponseTime(timeWindow = 300000) { // 5 minutes default
		const now = Date.now();
		const recentRequests = this.metrics.requests.filter(
			req => now - req.timestamp <= timeWindow && !req.isError
		);

		if (recentRequests.length === 0) return 0;

		const totalTime = recentRequests.reduce((sum, req) => sum + req.duration, 0);
		return Math.round(totalTime / recentRequests.length);
	}

	/**
	 * Get requests per minute
	 * @returns {number} Requests per minute
	 */
	getRequestsPerMinute() {
		const now = Date.now();
		const oneMinuteAgo = now - 60000;

		const recentRequests = this.metrics.requests.filter(
			req => req.timestamp >= oneMinuteAgo
		);

		return recentRequests.length;
	}

	/**
	 * Get error rate as percentage
	 * @param {number} timeWindow - Time window in milliseconds
	 * @returns {number} Error rate percentage
	 */
	getErrorRate(timeWindow = 300000) { // 5 minutes default
		const now = Date.now();
		const recentRequests = this.metrics.requests.filter(
			req => now - req.timestamp <= timeWindow
		);

		if (recentRequests.length === 0) return 0;

		const errorRequests = recentRequests.filter(req => req.isError);
		return Math.round((errorRequests.length / recentRequests.length) * 100);
	}

	/**
	 * Check error rate and alert if threshold exceeded
	 */
	checkErrorRate() {
		const errorRate = this.getErrorRate();

		if (errorRate > this.options.errorRateThreshold) {
			this.logger.warn('🚨 High error rate detected', {
				errorRate: `${errorRate}%`,
				threshold: `${this.options.errorRateThreshold}%`,
				recentErrors: this.getRecentErrors(300000).length
			});
		}
	}

	/**
	 * Get recent errors
	 * @param {number} timeWindow - Time window in milliseconds
	 * @returns {Array} Recent errors
	 */
	getRecentErrors(timeWindow = 300000) {
		const now = Date.now();
		return this.metrics.errors.filter(
			error => now - error.timestamp <= timeWindow
		);
	}

	/**
	 * Get WebSocket statistics
	 * @returns {Object} WebSocket statistics
	 */
	getWebSocketStats() {
		return {
			totalConnections: this.counters.totalWebSocketConnections,
			totalDisconnections: this.counters.totalWebSocketDisconnections,
			currentConnections: this.getCurrentWebSocketConnections(),
			peakConnections: this.counters.peakConnections
		};
	}

	/**
	 * Get detailed performance statistics
	 * @returns {Object} Detailed statistics
	 */
	getDetailedStats() {
		const now = Date.now();
		const uptime = Math.floor((now - this.counters.startTime) / 1000);

		return {
			uptime,
			requests: {
				total: this.counters.totalRequests,
				perMinute: this.getRequestsPerMinute(),
				averageResponseTime: this.getAverageResponseTime(),
				errorRate: this.getErrorRate()
			},
			errors: {
				total: this.counters.totalErrors,
				recent: this.getRecentErrors().length,
				rate: this.getErrorRate()
			},
			websockets: this.getWebSocketStats(),
			dataProcessing: {
				total: this.counters.totalDataProcessed,
				averageTime: this.getAverageProcessingTime()
			},
			memory: {
				current: this.getCurrentMemoryUsage(),
				peak: this.counters.peakMemoryUsage
			},
			performance: {
				requestsPerSecond: Math.round(this.counters.totalRequests / uptime),
				dataPointsPerSecond: Math.round(this.counters.totalDataProcessed / uptime)
			}
		};
	}

	/**
	 * Get average data processing time
	 * @param {number} timeWindow - Time window in milliseconds
	 * @returns {number} Average processing time
	 */
	getAverageProcessingTime(timeWindow = 300000) {
		const now = Date.now();
		const recentProcessing = this.metrics.dataProcessing.filter(
			proc => now - proc.timestamp <= timeWindow
		);

		if (recentProcessing.length === 0) return 0;

		const totalTime = recentProcessing.reduce((sum, proc) => sum + proc.processingTime, 0);
		return Math.round(totalTime / recentProcessing.length);
	}

	/**
	 * Get current memory usage percentage
	 * @returns {number} Memory usage percentage
	 */
	getCurrentMemoryUsage() {
		const memoryUsage = process.memoryUsage();
		return Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100);
	}

	/**
	 * Get peak connections count
	 * @returns {number} Peak connections
	 */
	getPeakConnections() {
		return this.counters.peakConnections;
	}

	/**
	 * Get total requests count
	 * @returns {number} Total requests
	 */
	getTotalRequests() {
		return this.counters.totalRequests;
	}

	/**
	 * Start periodic monitoring tasks
	 */
	startPeriodicMonitoring() {
		// Record system stats every 30 seconds
		setInterval(() => {
			this.recordSystemStats();
		}, 30000);

		// Aggregate data every minute
		setInterval(() => {
			this.aggregateData();
		}, this.options.aggregationInterval);

		// Cleanup old data every 5 minutes
		setInterval(() => {
			this.cleanupOldData();
		}, 300000);

		this.logger.info('📊 Performance monitoring started', {
			aggregationInterval: `${this.options.aggregationInterval / 1000}s`,
			maxDataPoints: this.options.maxDataPoints
		});
	}

	/**
	 * Aggregate data for long-term storage
	 */
	aggregateData() {
		const now = Date.now();
		const oneHourAgo = now - 3600000;
		const oneDayAgo = now - 86400000;

		// Aggregate hourly data
		const hourlyData = {
			timestamp: now,
			requests: this.metrics.requests.filter(req => req.timestamp >= oneHourAgo).length,
			errors: this.metrics.errors.filter(err => err.timestamp >= oneHourAgo).length,
			averageResponseTime: this.getAverageResponseTime(3600000),
			peakMemoryUsage: Math.max(...this.metrics.systemStats
				.filter(stat => stat.timestamp >= oneHourAgo)
				.map(stat => stat.memory.heapUsedPercent)
			) || 0
		};

		this.aggregated.hourly.push(hourlyData);

		// Keep only last 24 hours of hourly data
		this.aggregated.hourly = this.aggregated.hourly.filter(
			data => now - data.timestamp <= 86400000
		);

		// Aggregate daily data (every 24 hours)
		if (this.aggregated.hourly.length >= 24) {
			const dailyData = {
				timestamp: now,
				requests: this.aggregated.hourly.reduce((sum, hour) => sum + hour.requests, 0),
				errors: this.aggregated.hourly.reduce((sum, hour) => sum + hour.errors, 0),
				averageResponseTime: Math.round(
					this.aggregated.hourly.reduce((sum, hour) => sum + hour.averageResponseTime, 0) / 24
				),
				peakMemoryUsage: Math.max(...this.aggregated.hourly.map(hour => hour.peakMemoryUsage))
			};

			this.aggregated.daily.push(dailyData);

			// Keep only last 30 days of daily data
			this.aggregated.daily = this.aggregated.daily.filter(
				data => now - data.timestamp <= 2592000000 // 30 days
			);
		}

		this.aggregated.lastAggregation = now;
	}

	/**
	 * Clean up old data points to prevent memory leaks
	 */
	cleanupOldData() {
		const now = Date.now();
		const cutoffTime = now - (this.options.maxDataPoints * 1000); // Keep data based on max points

		// Clean up each metric array
		Object.keys(this.metrics).forEach(metricType => {
			const originalLength = this.metrics[metricType].length;

			this.metrics[metricType] = this.metrics[metricType].filter(
				item => now - item.timestamp <= 3600000 // Keep last hour of detailed data
			);

			// If still too many data points, keep only the most recent
			if (this.metrics[metricType].length > this.options.maxDataPoints) {
				this.metrics[metricType] = this.metrics[metricType].slice(-this.options.maxDataPoints);
			}

			const cleanedCount = originalLength - this.metrics[metricType].length;
			if (cleanedCount > 0) {
				this.logger.debug('🧹 Performance data cleaned', {
					metricType,
					cleanedCount,
					remaining: this.metrics[metricType].length
				});
			}
		});
	}

	/**
	 * Cleanup all monitoring data and stop periodic tasks
	 */
	cleanup() {
		// Clear all metrics
		Object.keys(this.metrics).forEach(metricType => {
			this.metrics[metricType] = [];
		});

		// Reset counters (except start time)
		const startTime = this.counters.startTime;
		this.counters = {
			totalRequests: 0,
			totalErrors: 0,
			totalWebSocketConnections: 0,
			totalWebSocketDisconnections: 0,
			totalDataProcessed: 0,
			peakConnections: 0,
			peakMemoryUsage: 0,
			startTime
		};

		// Clear aggregated data
		this.aggregated = {
			hourly: [],
			daily: [],
			lastAggregation: Date.now()
		};

		this.logger.info('🧹 Performance monitor cleanup completed');
	}

	/**
	 * Get performance trends
	 * @returns {Object} Performance trends
	 */
	getTrends() {
		const hourlyTrends = this.calculateTrends(this.aggregated.hourly);
		const dailyTrends = this.calculateTrends(this.aggregated.daily);

		return {
			hourly: hourlyTrends,
			daily: dailyTrends,
			current: {
				requestsPerMinute: this.getRequestsPerMinute(),
				errorRate: this.getErrorRate(),
				averageResponseTime: this.getAverageResponseTime(),
				memoryUsage: this.getCurrentMemoryUsage()
			}
		};
	}

	/**
	 * Calculate trends from data series
	 * @param {Array} data - Time series data
	 * @returns {Object} Trend analysis
	 */
	calculateTrends(data) {
		if (data.length < 2) {
			return { trend: 'insufficient_data', confidence: 0 };
		}

		const recent = data.slice(-5); // Last 5 data points
		const older = data.slice(-10, -5); // Previous 5 data points

		if (recent.length === 0 || older.length === 0) {
			return { trend: 'insufficient_data', confidence: 0 };
		}

		const recentAvg = recent.reduce((sum, item) => sum + item.requests, 0) / recent.length;
		const olderAvg = older.reduce((sum, item) => sum + item.requests, 0) / older.length;

		const change = ((recentAvg - olderAvg) / olderAvg) * 100;

		let trend = 'stable';
		if (change > 10) trend = 'increasing';
		else if (change < -10) trend = 'decreasing';

		return {
			trend,
			change: Math.round(change * 100) / 100,
			confidence: Math.min(100, data.length * 10) // Confidence based on data points
		};
	}
}

// Create and export default performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Export metric types for external use
export const METRIC_TYPES = {
	REQUEST: 'request',
	ERROR: 'error',
	WEBSOCKET: 'websocket',
	DATA_PROCESSING: 'data_processing',
	SYSTEM: 'system'
};
