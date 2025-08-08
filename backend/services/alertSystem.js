import { v4 as uuidv4 } from 'uuid';
import { Logger } from '../utils/logger.js';
import { EventEmitter } from 'events';

/**
 * Enhanced Alert System Service
 *
 * Comprehensive alert management system with advanced features:
 * - Multi-tier alert rules with dynamic thresholds
 * - Smart suppression and escalation
 * - Alert correlation and aggregation
 * - Performance-based rule adjustment
 * - Machine learning-ready anomaly detection
 * - Notification routing and delivery tracking
 * - Alert lifecycle management
 * - Comprehensive reporting and analytics
 *
 * @class AlertSystem
 * @extends EventEmitter
 * @version 2.0.0
 * @author IoT Dashboard Team
 * @since 2024-01-15
 */
export class AlertSystem extends EventEmitter {
	/**
	 * Create an AlertSystem instance
	 * @param {Object} config - Configuration options
	 * @param {number} config.suppressionTime - Alert suppression time in ms (default: 300000)
	 * @param {number} config.escalationTime - Time before escalating alerts in ms (default: 1800000)
	 * @param {number} config.maxActiveAlerts - Maximum active alerts per device (default: 50)
	 * @param {boolean} config.enableCorrelation - Enable alert correlation (default: true)
	 * @param {boolean} config.enableEscalation - Enable alert escalation (default: true)
	 * @param {boolean} config.verboseLogging - Enable detailed logging (default: false)
	 * @param {number} config.historyRetentionDays - Days to retain alert history (default: 90)
	 */
	constructor(config = {}) {
		super();

		// Configuration with defaults
		this.config = {
			suppressionTime: 300000,    // 5 minutes
			escalationTime: 1800000,    // 30 minutes
			maxActiveAlerts: 50,
			enableCorrelation: true,
			enableEscalation: true,
			verboseLogging: false,
			historyRetentionDays: 90,
			maxHistorySize: 10000,
			correlationWindowMs: 600000, // 10 minutes
			...config
		};

		// Initialize logger
		this.logger = new Logger('AlertSystem', {
			level: this.config.verboseLogging ? 'debug' : 'info'
		});

		// Alert storage structures
		this.activeAlerts = new Map();      // alertKey -> alert object
		this.alertHistory = [];             // Historical alerts
		this.suppressedAlerts = new Map();  // Suppressed alert tracking
		this.escalatedAlerts = new Map();   // Escalated alert tracking
		this.correlatedAlerts = new Map();  // Correlated alert groups

		// Alert rules with enhanced definitions
		this.alertRules = this.initializeAlertRules();

		// Performance and statistics tracking
		this.stats = {
			totalAlerts: 0,
			alertsGenerated: 0,
			alertsResolved: 0,
			alertsEscalated: 0,
			alertsAcknowledged: 0,
			falsePositives: 0,
			averageResolutionTime: 0,
			lastProcessingTime: null,
			processingTimes: []
		};

		// Device-specific alert tracking
		this.deviceAlertCounts = new Map();
		this.deviceAlertRates = new Map();

		// Notification tracking
		this.notificationQueues = new Map();
		this.deliveryStatus = new Map();

		// Start periodic cleanup and maintenance
		this.startMaintenanceTasks();

		this.logger.info('🚨 AlertSystem initialized', {
			suppressionTime: `${this.config.suppressionTime}ms`,
			escalationEnabled: this.config.enableEscalation,
			correlationEnabled: this.config.enableCorrelation,
			alertRules: this.alertRules.length,
			historyRetention: `${this.config.historyRetentionDays} days`
		});
	}

	/**
	 * Initialize comprehensive alert rules
	 * @returns {Array} Alert rules configuration
	 */
	initializeAlertRules() {
		return [
			// Air Quality Alerts
			{
				id: 'pm25_moderate',
				metric: 'pm25',
				threshold: 35.4,
				condition: 'greater',
				severity: 'warning',
				category: 'air_quality',
				message: 'PM2.5 levels unhealthy for sensitive groups',
				description: 'Particulate matter may cause health issues for sensitive individuals',
				actions: ['increase_ventilation', 'use_air_purifier'],
				escalationThreshold: 55.4,
				priority: 'medium'
			},
			{
				id: 'pm25_unhealthy',
				metric: 'pm25',
				threshold: 55.4,
				condition: 'greater',
				severity: 'critical',
				category: 'air_quality',
				message: 'PM2.5 levels unhealthy for everyone',
				description: 'Dangerous particulate matter levels affecting all individuals',
				actions: ['avoid_outdoor_activity', 'emergency_ventilation'],
				escalationThreshold: 150.4,
				priority: 'high'
			},
			{
				id: 'pm25_hazardous',
				metric: 'pm25',
				threshold: 250.4,
				condition: 'greater',
				severity: 'emergency',
				category: 'air_quality',
				message: 'PM2.5 levels are hazardous',
				description: 'Emergency level particulate matter - immediate action required',
				actions: ['evacuate_area', 'emergency_response'],
				priority: 'critical'
			},
			{
				id: 'pm10_unhealthy',
				metric: 'pm10',
				threshold: 154,
				condition: 'greater',
				severity: 'warning',
				category: 'air_quality',
				message: 'PM10 levels are unhealthy for sensitive groups',
				actions: ['limit_outdoor_activity'],
				priority: 'medium'
			},

			// Gas Detection Alerts
			{
				id: 'co2_elevated',
				metric: 'co2',
				threshold: 1000,
				condition: 'greater',
				severity: 'warning',
				category: 'gas_detection',
				message: 'CO2 levels elevated - increase ventilation',
				description: 'Indoor air quality compromised, ventilation needed',
				actions: ['increase_ventilation', 'check_hvac'],
				escalationThreshold: 2000,
				priority: 'medium'
			},
			{
				id: 'co2_dangerous',
				metric: 'co2',
				threshold: 5000,
				condition: 'greater',
				severity: 'critical',
				category: 'gas_detection',
				message: 'CO2 levels dangerously high',
				description: 'Potentially hazardous CO2 concentration',
				actions: ['emergency_ventilation', 'evacuate_if_necessary'],
				priority: 'high'
			},
			{
				id: 'co_detected',
				metric: 'co',
				threshold: 9,
				condition: 'greater',
				severity: 'emergency',
				category: 'gas_detection',
				message: 'Carbon monoxide detected - evacuate immediately',
				description: 'Life-threatening CO levels detected',
				actions: ['immediate_evacuation', 'emergency_services'],
				priority: 'critical',
				suppressionTime: 30000 // 30 seconds for CO
			},
			{
				id: 'no2_high',
				metric: 'no2',
				threshold: 100,
				condition: 'greater',
				severity: 'warning',
				category: 'gas_detection',
				message: 'High NO2 levels detected',
				actions: ['check_ventilation'],
				priority: 'medium'
			},
			{
				id: 'o3_unhealthy',
				metric: 'o3',
				threshold: 200,
				condition: 'greater',
				severity: 'warning',
				category: 'gas_detection',
				message: 'Ozone levels unhealthy for sensitive groups',
				actions: ['limit_outdoor_exposure'],
				priority: 'medium'
			},

			// Environmental Alerts
			{
				id: 'temperature_extreme_high',
				metric: 'temperature',
				threshold: 40,
				condition: 'greater',
				severity: 'critical',
				category: 'environmental',
				message: 'Extreme high temperature detected',
				description: 'Dangerously high temperatures may cause health issues',
				actions: ['cooling_measures', 'health_precautions'],
				priority: 'high'
			},
			{
				id: 'temperature_extreme_low',
				metric: 'temperature',
				threshold: -10,
				condition: 'less',
				severity: 'critical',
				category: 'environmental',
				message: 'Extreme low temperature detected',
				description: 'Dangerously low temperatures may cause freezing',
				actions: ['heating_measures', 'freeze_protection'],
				priority: 'high'
			},
			{
				id: 'humidity_very_high',
				metric: 'humidity',
				threshold: 80,
				condition: 'greater',
				severity: 'warning',
				category: 'environmental',
				message: 'Very high humidity - mold risk',
				description: 'High humidity promotes mold growth and discomfort',
				actions: ['dehumidification', 'ventilation'],
				priority: 'low'
			},
			{
				id: 'humidity_very_low',
				metric: 'humidity',
				threshold: 20,
				condition: 'less',
				severity: 'info',
				category: 'environmental',
				message: 'Very low humidity - comfort issue',
				description: 'Low humidity may cause discomfort and static',
				actions: ['humidification'],
				priority: 'low'
			},

			// Chemical Detection Alerts
			{
				id: 'voc_high',
				metric: 'voc',
				threshold: 220,
				condition: 'greater',
				severity: 'warning',
				category: 'chemical',
				message: 'High VOC levels detected',
				description: 'Volatile organic compounds may indicate chemical contamination',
				actions: ['identify_source', 'increase_ventilation'],
				escalationThreshold: 660,
				priority: 'medium'
			},
			{
				id: 'voc_dangerous',
				metric: 'voc',
				threshold: 2200,
				condition: 'greater',
				severity: 'critical',
				category: 'chemical',
				message: 'Dangerous VOC levels',
				description: 'Very high chemical contamination levels',
				actions: ['evacuate_area', 'identify_source'],
				priority: 'high'
			},

			// Noise Alerts
			{
				id: 'noise_excessive',
				metric: 'noise',
				threshold: 85,
				condition: 'greater',
				severity: 'warning',
				category: 'environmental',
				message: 'Excessive noise levels',
				description: 'Noise levels may cause hearing damage with prolonged exposure',
				actions: ['hearing_protection', 'noise_reduction'],
				priority: 'medium'
			},

			// Water Detection Alerts
			{
				id: 'water_leak_detected',
				metric: 'waterLevel',
				threshold: 1,
				condition: 'greater',
				severity: 'warning',
				category: 'safety',
				message: 'Water leak detected',
				description: 'Potential water damage risk',
				actions: ['inspect_area', 'water_shutoff'],
				escalationThreshold: 5,
				priority: 'medium'
			},

			// Air Quality Index Alerts
			{
				id: 'aqi_unhealthy_sensitive',
				metric: 'aqi',
				threshold: 100,
				condition: 'greater',
				severity: 'info',
				category: 'air_quality',
				message: 'Air quality unhealthy for sensitive groups',
				actions: ['sensitive_group_precautions'],
				priority: 'low'
			},
			{
				id: 'aqi_unhealthy',
				metric: 'aqi',
				threshold: 150,
				condition: 'greater',
				severity: 'warning',
				category: 'air_quality',
				message: 'Air quality is unhealthy',
				actions: ['limit_outdoor_activity'],
				priority: 'medium'
			},
			{
				id: 'aqi_very_unhealthy',
				metric: 'aqi',
				threshold: 200,
				condition: 'greater',
				severity: 'critical',
				category: 'air_quality',
				message: 'Air quality is very unhealthy',
				actions: ['avoid_outdoor_activity'],
				priority: 'high'
			},

			// System/Device Alerts
			{
				id: 'device_offline',
				metric: 'status',
				threshold: 'offline',
				condition: 'equals',
				severity: 'error',
				category: 'system',
				message: 'Device has gone offline',
				description: 'Loss of communication with monitoring device',
				actions: ['check_connectivity', 'device_maintenance'],
				priority: 'medium'
			},
			{
				id: 'low_battery',
				metric: 'batteryLevel',
				threshold: 15,
				condition: 'less',
				severity: 'warning',
				category: 'system',
				message: 'Device battery low',
				description: 'Device requires battery replacement soon',
				actions: ['schedule_maintenance', 'battery_replacement'],
				priority: 'low'
			},
			{
				id: 'critical_battery',
				metric: 'batteryLevel',
				threshold: 5,
				condition: 'less',
				severity: 'error',
				category: 'system',
				message: 'Device battery critical',
				description: 'Device may stop functioning soon',
				actions: ['immediate_battery_replacement'],
				priority: 'medium'
			},
			{
				id: 'poor_signal',
				metric: 'signalStrength',
				threshold: 30,
				condition: 'less',
				severity: 'warning',
				category: 'system',
				message: 'Poor device signal strength',
				description: 'Communication issues may affect data reliability',
				actions: ['check_antenna', 'improve_signal'],
				priority: 'low'
			}
		];
	}

	/**
	 * Start maintenance tasks for cleanup and optimization
	 */
	startMaintenanceTasks() {
		// Cleanup task every hour
		setInterval(() => {
			this.performMaintenance();
		}, 3600000); // 1 hour

		// Statistics update every 5 minutes
		setInterval(() => {
			this.updateStatistics();
		}, 300000); // 5 minutes

		this.logger.debug('📅 Maintenance tasks scheduled');
	}

	/**
	 * Check for alerts based on sensor data
	 * @param {Object} sensorData - Sensor data to check
	 * @returns {Array} New alerts generated
	 */
	checkAlerts(sensorData) {
		const startTime = Date.now();

		try {
			const deviceId = sensorData.deviceId;
			const timestamp = new Date().toISOString();
			const newAlerts = [];

			this.logger.debug('🔍 Checking alerts for device', {
				deviceId,
				deviceName: sensorData.deviceName
			});

			// Check each alert rule
			for (const rule of this.alertRules) {
				try {
					const alert = this.evaluateRule(rule, sensorData, timestamp);
					if (alert) {
						newAlerts.push(alert);
					}
				} catch (error) {
					this.logger.error('❌ Error evaluating alert rule', {
						ruleId: rule.id,
						deviceId,
						error: error.message
					});
				}
			}

			// Handle alert correlation if enabled
			if (this.config.enableCorrelation && newAlerts.length > 1) {
				this.handleAlertCorrelation(newAlerts, deviceId);
			}

			// Update device alert statistics
			this.updateDeviceAlertStats(deviceId, newAlerts.length);

			// Process escalations if enabled
			if (this.config.enableEscalation) {
				this.checkForEscalations(deviceId);
			}

			// Update performance statistics
			const processingTime = Date.now() - startTime;
			this.updatePerformanceStats(processingTime);

			// Emit events for new alerts
			if (newAlerts.length > 0) {
				this.emit('alertsGenerated', {
					deviceId,
					alerts: newAlerts,
					timestamp,
					count: newAlerts.length
				});

				this.logger.info('🚨 Alerts generated', {
					deviceId,
					count: newAlerts.length,
					severities: this.getAlertSeverityCount(newAlerts)
				});
			}

			return newAlerts;

		} catch (error) {
			this.logger.error('❌ Error in alert checking', {
				deviceId: sensorData.deviceId,
				error: error.message,
				stack: error.stack
			});

			this.emit('error', {
				error: error.message,
				context: 'checkAlerts',
				deviceId: sensorData.deviceId
			});

			return [];
		}
	}

	/**
	 * Evaluate a single alert rule
	 * @param {Object} rule - Alert rule to evaluate
	 * @param {Object} sensorData - Sensor data
	 * @param {string} timestamp - Current timestamp
	 * @returns {Object|null} Generated alert or null
	 */
	evaluateRule(rule, sensorData, timestamp) {
		const deviceId = sensorData.deviceId;
		const alertKey = `${deviceId}_${rule.id}`;

		// Get the metric value
		let value;
		if (rule.metric === 'status') {
			value = sensorData.status || (sensorData.metadata?.isOnline ? 'online' : 'offline');
		} else if (rule.metric === 'batteryLevel') {
			value = sensorData.metadata?.batteryLevel;
		} else if (rule.metric === 'signalStrength') {
			value = sensorData.metadata?.signalStrength;
		} else {
			value = sensorData.measurements?.[rule.metric];
		}

		// Check if we should trigger the alert
		const shouldTrigger = this.shouldTriggerAlert(rule, value);
		const existingAlert = this.activeAlerts.get(alertKey);

		if (shouldTrigger) {
			// Check suppression
			if (this.isAlertSuppressed(alertKey, rule)) {
				return null;
			}

			// Check if this is a new alert or reactivation
			if (!existingAlert || this.shouldReactivateAlert(existingAlert, rule)) {
				const alert = this.createAlert(rule, sensorData, value, timestamp);

				// Store the alert
				this.activeAlerts.set(alertKey, alert);
				this.alertHistory.push(alert);

				// Update statistics
				this.stats.alertsGenerated++;
				this.stats.totalAlerts++;

				return alert;
			}
		} else {
			// Alert condition no longer met, resolve if active
			if (existingAlert && existingAlert.status === 'active') {
				this.resolveAlert(alertKey, timestamp, 'condition_cleared');
			}
		}

		return null;
	}

	/**
	 * Create a new alert object
	 * @param {Object} rule - Alert rule
	 * @param {Object} sensorData - Sensor data
	 * @param {any} value - Trigger value
	 * @param {string} timestamp - Timestamp
	 * @returns {Object} Alert object
	 */
	createAlert(rule, sensorData, value, timestamp) {
		const alert = {
			id: uuidv4(),
			ruleId: rule.id,
			deviceId: sensorData.deviceId,
			deviceName: sensorData.deviceName,
			location: sensorData.location,
			severity: rule.severity,
			category: rule.category || 'general',
			priority: rule.priority || 'medium',
			message: rule.message,
			description: rule.description || rule.message,
			metric: rule.metric,
			value: value,
			threshold: rule.threshold,
			condition: rule.condition,
			timestamp: timestamp,
			status: 'active',
			acknowledgedAt: null,
			acknowledgedBy: null,
			resolvedAt: null,
			resolvedBy: null,
			resolutionReason: null,
			escalatedAt: null,
			escalationLevel: 0,
			actions: rule.actions || [],
			correlationId: null,
			metadata: {
				ruleVersion: '2.0.0',
				dataQuality: sensorData.analytics?.dataQuality?.overallScore,
				signalStrength: sensorData.metadata?.signalStrength,
				batteryLevel: sensorData.metadata?.batteryLevel
			}
		};

		return alert;
	}

	/**
	 * Check if alert should be triggered based on rule conditions
	 * @param {Object} rule - Alert rule
	 * @param {any} value - Metric value
	 * @returns {boolean} Should trigger alert
	 */
	shouldTriggerAlert(rule, value) {
		if (value === undefined || value === null) return false;

		switch (rule.condition) {
			case 'greater':
				return typeof value === 'number' && value > rule.threshold;
			case 'greater_equal':
				return typeof value === 'number' && value >= rule.threshold;
			case 'less':
				return typeof value === 'number' && value < rule.threshold;
			case 'less_equal':
				return typeof value === 'number' && value <= rule.threshold;
			case 'equals':
				return value === rule.threshold;
			case 'not_equals':
				return value !== rule.threshold;
			case 'contains':
				return typeof value === 'string' && value.includes(rule.threshold);
			case 'between':
				return Array.isArray(rule.threshold) &&
					value >= rule.threshold[0] && value <= rule.threshold[1];
			case 'outside':
				return Array.isArray(rule.threshold) &&
					(value < rule.threshold[0] || value > rule.threshold[1]);
			default:
				this.logger.warn('⚠️ Unknown alert condition', {
					condition: rule.condition,
					ruleId: rule.id
				});
				return false;
		}
	}

	/**
	 * Check if alert is currently suppressed
	 * @param {string} alertKey - Alert key
	 * @param {Object} rule - Alert rule
	 * @returns {boolean} Is suppressed
	 */
	isAlertSuppressed(alertKey, rule) {
		const suppressedUntil = this.suppressedAlerts.get(alertKey);
		if (!suppressedUntil) return false;

		const now = Date.now();
		const suppressionTime = rule.suppressionTime || this.config.suppressionTime;

		if (now < suppressedUntil + suppressionTime) {
			return true;
		}

		// Remove expired suppression
		this.suppressedAlerts.delete(alertKey);
		return false;
	}

	/**
	 * Check if alert should be reactivated
	 * @param {Object} existingAlert - Existing alert
	 * @param {Object} rule - Alert rule
	 * @returns {boolean} Should reactivate
	 */
	shouldReactivateAlert(existingAlert, rule) {
		const now = Date.now();
		const lastAlertTime = new Date(existingAlert.timestamp).getTime();
		const suppressionTime = rule.suppressionTime || this.config.suppressionTime;

		return (now - lastAlertTime) > suppressionTime;
	}

	/**
	 * Handle alert correlation to group related alerts
	 * @param {Array} alerts - New alerts to correlate
	 * @param {string} deviceId - Device identifier
	 */
	handleAlertCorrelation(alerts, deviceId) {
		if (alerts.length < 2) return;

		// Look for correlation patterns
		const airQualityAlerts = alerts.filter(a => a.category === 'air_quality');
		const gasAlerts = alerts.filter(a => a.category === 'gas_detection');
		const systemAlerts = alerts.filter(a => a.category === 'system');

		// Correlate air quality alerts
		if (airQualityAlerts.length >= 2) {
			const correlationId = uuidv4();
			airQualityAlerts.forEach(alert => {
				alert.correlationId = correlationId;
			});

			this.correlatedAlerts.set(correlationId, {
				id: correlationId,
				type: 'air_quality_degradation',
				deviceId,
				alerts: airQualityAlerts.map(a => a.id),
				severity: this.getMaxSeverity(airQualityAlerts),
				message: `Multiple air quality issues detected: ${airQualityAlerts.map(a => a.metric).join(', ')}`,
				timestamp: new Date().toISOString()
			});

			this.logger.info('🔗 Air quality alerts correlated', {
				correlationId,
				deviceId,
				alertCount: airQualityAlerts.length,
				metrics: airQualityAlerts.map(a => a.metric)
			});
		}

		// Correlate gas detection alerts
		if (gasAlerts.length >= 2) {
			const correlationId = uuidv4();
			gasAlerts.forEach(alert => {
				alert.correlationId = correlationId;
			});

			this.correlatedAlerts.set(correlationId, {
				id: correlationId,
				type: 'gas_contamination',
				deviceId,
				alerts: gasAlerts.map(a => a.id),
				severity: this.getMaxSeverity(gasAlerts),
				message: `Multiple gas contamination detected: ${gasAlerts.map(a => a.metric).join(', ')}`,
				timestamp: new Date().toISOString()
			});
		}
	}

	/**
	 * Check for and handle alert escalations
	 * @param {string} deviceId - Device identifier
	 */
	checkForEscalations(deviceId) {
		const now = Date.now();

		this.activeAlerts.forEach((alert, alertKey) => {
			if (alert.deviceId !== deviceId || alert.escalatedAt) return;

			const alertAge = now - new Date(alert.timestamp).getTime();

			// Check if alert should be escalated
			if (alertAge > this.config.escalationTime) {
				this.escalateAlert(alertKey, alert);
			}
		});
	}

	/**
	 * Escalate an alert to higher priority
	 * @param {string} alertKey - Alert key
	 * @param {Object} alert - Alert object
	 */
	escalateAlert(alertKey, alert) {
		alert.escalatedAt = new Date().toISOString();
		alert.escalationLevel++;

		// Increase severity if possible
		const severityLevels = ['info', 'warning', 'error', 'critical', 'emergency'];
		const currentIndex = severityLevels.indexOf(alert.severity);
		if (currentIndex < severityLevels.length - 1) {
			alert.severity = severityLevels[currentIndex + 1];
		}

		this.escalatedAlerts.set(alertKey, {
			originalAlert: alert.id,
			escalatedAt: alert.escalatedAt,
			escalationLevel: alert.escalationLevel,
			reason: 'timeout_escalation'
		});

		this.stats.alertsEscalated++;

		this.emit('alertEscalated', {
			alert,
			escalationLevel: alert.escalationLevel,
			timestamp: alert.escalatedAt
		});

		this.logger.warn('⬆️ Alert escalated', {
			alertId: alert.id,
			deviceId: alert.deviceId,
			escalationLevel: alert.escalationLevel,
			newSeverity: alert.severity
		});
	}

	/**
	 * Get maximum severity from a list of alerts
	 * @param {Array} alerts - List of alerts
	 * @returns {string} Maximum severity
	 */
	getMaxSeverity(alerts) {
		const severityOrder = ['info', 'warning', 'error', 'critical', 'emergency'];
		let maxSeverity = 'info';

		alerts.forEach(alert => {
			if (severityOrder.indexOf(alert.severity) > severityOrder.indexOf(maxSeverity)) {
				maxSeverity = alert.severity;
			}
		});

		return maxSeverity;
	}

	/**
	 * Get severity count from alerts
	 * @param {Array} alerts - List of alerts
	 * @returns {Object} Severity counts
	 */
	getAlertSeverityCount(alerts) {
		const counts = { info: 0, warning: 0, error: 0, critical: 0, emergency: 0 };
		alerts.forEach(alert => {
			counts[alert.severity] = (counts[alert.severity] || 0) + 1;
		});
		return counts;
	}

	/**
	 * Update device alert statistics
	 * @param {string} deviceId - Device identifier
	 * @param {number} newAlertCount - Number of new alerts
	 */
	updateDeviceAlertStats(deviceId, newAlertCount) {
		if (!this.deviceAlertCounts.has(deviceId)) {
			this.deviceAlertCounts.set(deviceId, {
				total: 0,
				lastHour: [],
				lastDay: [],
				averageRate: 0
			});
		}

		const stats = this.deviceAlertCounts.get(deviceId);
		const now = Date.now();

		stats.total += newAlertCount;

		// Add to time-based tracking
		for (let i = 0; i < newAlertCount; i++) {
			stats.lastHour.push(now);
			stats.lastDay.push(now);
		}

		// Clean up old entries
		const hourAgo = now - 3600000;
		const dayAgo = now - 86400000;

		stats.lastHour = stats.lastHour.filter(t => t > hourAgo);
		stats.lastDay = stats.lastDay.filter(t => t > dayAgo);

		// Calculate average rate (alerts per hour)
		stats.averageRate = stats.lastHour.length;
	}

	/**
	 * Update performance statistics
	 * @param {number} processingTime - Processing time in ms
	 */
	updatePerformanceStats(processingTime) {
		this.stats.lastProcessingTime = Date.now();
		this.stats.processingTimes.push(processingTime);

		// Keep only recent processing times
		if (this.stats.processingTimes.length > 100) {
			this.stats.processingTimes.shift();
		}

		// Calculate average processing time
		if (this.stats.processingTimes.length > 0) {
			this.stats.averageProcessingTime =
				this.stats.processingTimes.reduce((a, b) => a + b, 0) / this.stats.processingTimes.length;
		}
	}

	/**
	 * Acknowledge an alert
	 * @param {string} alertId - Alert ID
	 * @param {string} acknowledgedBy - Who acknowledged the alert
	 * @param {string} note - Optional acknowledgment note
	 * @returns {Object|null} Acknowledged alert or null
	 */
	acknowledgeAlert(alertId, acknowledgedBy = 'system', note = '') {
		// Find alert in active alerts
		for (const [alertKey, alert] of this.activeAlerts.entries()) {
			if (alert.id === alertId) {
				alert.status = 'acknowledged';
				alert.acknowledgedAt = new Date().toISOString();
				alert.acknowledgedBy = acknowledgedBy;
				alert.acknowledgmentNote = note;

				this.stats.alertsAcknowledged++;

				this.emit('alertAcknowledged', {
					alert,
					acknowledgedBy,
					note,
					timestamp: alert.acknowledgedAt
				});

				this.logger.info('✅ Alert acknowledged', {
					alertId,
					deviceId: alert.deviceId,
					acknowledgedBy,
					note: note || 'No note provided'
				});

				return alert;
			}
		}

		// Check alert history
		const historicalAlert = this.alertHistory.find(a => a.id === alertId);
		if (historicalAlert && historicalAlert.status !== 'acknowledged') {
			historicalAlert.status = 'acknowledged';
			historicalAlert.acknowledgedAt = new Date().toISOString();
			historicalAlert.acknowledgedBy = acknowledgedBy;
			historicalAlert.acknowledgmentNote = note;

			this.stats.alertsAcknowledged++;
			return historicalAlert;
		}

		this.logger.warn('⚠️ Alert not found for acknowledgment', { alertId });
		return null;
	}

	/**
	 * Resolve an alert
	 * @param {string} alertKey - Alert key
	 * @param {string} timestamp - Resolution timestamp
	 * @param {string} reason - Resolution reason
	 * @param {string} resolvedBy - Who resolved the alert
	 */
	resolveAlert(alertKey, timestamp, reason = 'manual', resolvedBy = 'system') {
		const alert = this.activeAlerts.get(alertKey);
		if (!alert) return;

		alert.status = 'resolved';
		alert.resolvedAt = timestamp;
		alert.resolutionReason = reason;
		alert.resolvedBy = resolvedBy;

		// Calculate resolution time
		const resolutionTime = new Date(timestamp).getTime() - new Date(alert.timestamp).getTime();

		// Update average resolution time
		this.updateAverageResolutionTime(resolutionTime);

		this.activeAlerts.delete(alertKey);
		this.stats.alertsResolved++;

		this.emit('alertResolved', {
			alert,
			resolutionTime,
			reason,
			resolvedBy,
			timestamp
		});

		this.logger.info('✅ Alert resolved', {
			alertId: alert.id,
			deviceId: alert.deviceId,
			resolutionTime: `${Math.round(resolutionTime / 1000)}s`,
			reason,
			resolvedBy
		});
	}

	/**
	 * Update average resolution time
	 * @param {number} resolutionTime - Resolution time in ms
	 */
	updateAverageResolutionTime(resolutionTime) {
		if (this.stats.averageResolutionTime === 0) {
			this.stats.averageResolutionTime = resolutionTime;
		} else {
			// Exponential moving average
			const alpha = 0.1;
			this.stats.averageResolutionTime =
				this.stats.averageResolutionTime * (1 - alpha) + resolutionTime * alpha;
		}
	}

	/**
	 * Suppress an alert temporarily
	 * @param {string} alertId - Alert ID
	 * @param {number} duration - Suppression duration in ms
	 * @param {string} reason - Suppression reason
	 * @returns {boolean} Success
	 */
	suppressAlert(alertId, duration = null, reason = 'manual_suppression') {
		// Find the alert
		let alertKey = null;
		for (const [key, alert] of this.activeAlerts.entries()) {
			if (alert.id === alertId) {
				alertKey = key;
				break;
			}
		}

		if (!alertKey) {
			this.logger.warn('⚠️ Alert not found for suppression', { alertId });
			return false;
		}

		const suppressionDuration = duration || this.config.suppressionTime;
		this.suppressedAlerts.set(alertKey, Date.now() + suppressionDuration);

		this.emit('alertSuppressed', {
			alertId,
			duration: suppressionDuration,
			reason,
			timestamp: new Date().toISOString()
		});

		this.logger.info('🔇 Alert suppressed', {
			alertId,
			duration: `${suppressionDuration}ms`,
			reason
		});

		return true;
	}

	/**
	 * Get active alerts with optional filtering
	 * @param {Object} filters - Filter options
	 * @returns {Array} Filtered active alerts
	 */
	getActiveAlerts(filters = {}) {
		let alerts = Array.from(this.activeAlerts.values());

		// Apply filters
		if (filters.deviceId) {
			alerts = alerts.filter(alert => alert.deviceId === filters.deviceId);
		}

		if (filters.severity) {
			const severities = Array.isArray(filters.severity) ? filters.severity : [filters.severity];
			alerts = alerts.filter(alert => severities.includes(alert.severity));
		}

		if (filters.category) {
			alerts = alerts.filter(alert => alert.category === filters.category);
		}

		if (filters.status) {
			alerts = alerts.filter(alert => alert.status === filters.status);
		}

		// Sort by severity and timestamp
		const severityOrder = { emergency: 5, critical: 4, error: 3, warning: 2, info: 1 };
		alerts.sort((a, b) => {
			const severityDiff = (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0);
			if (severityDiff !== 0) return severityDiff;
			return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
		});

		return alerts;
	}

	/**
	 * Get alert history with optional filtering and pagination
	 * @param {Object} options - Query options
	 * @returns {Object} Alert history with metadata
	 */
	getAlertHistory(options = {}) {
		const {
			limit = 100,
			offset = 0,
			deviceId = null,
			severity = null,
			category = null,
			startDate = null,
			endDate = null,
			status = null
		} = options;

		let alerts = [...this.alertHistory];

		// Apply filters
		if (deviceId) {
			alerts = alerts.filter(alert => alert.deviceId === deviceId);
		}

		if (severity) {
			const severities = Array.isArray(severity) ? severity : [severity];
			alerts = alerts.filter(alert => severities.includes(alert.severity));
		}

		if (category) {
			alerts = alerts.filter(alert => alert.category === category);
		}

		if (status) {
			alerts = alerts.filter(alert => alert.status === status);
		}

		if (startDate) {
			const start = new Date(startDate);
			alerts = alerts.filter(alert => new Date(alert.timestamp) >= start);
		}

		if (endDate) {
			const end = new Date(endDate);
			alerts = alerts.filter(alert => new Date(alert.timestamp) <= end);
		}

		// Sort by timestamp (newest first)
		alerts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

		// Apply pagination
		const total = alerts.length;
		const paginatedAlerts = alerts.slice(offset, offset + limit);

		return {
			alerts: paginatedAlerts,
			pagination: {
				total,
				limit,
				offset,
				hasMore: offset + limit < total
			}
		};
	}

	/**
	 * Get comprehensive alert statistics
	 * @returns {Object} Alert statistics
	 */
	getAlertStatistics() {
		const now = new Date();
		const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
		const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
		const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

		// Filter alerts by time periods
		const recent24h = this.alertHistory.filter(alert =>
			new Date(alert.timestamp) >= last24Hours
		);

		const recent7d = this.alertHistory.filter(alert =>
			new Date(alert.timestamp) >= last7Days
		);

		const recent30d = this.alertHistory.filter(alert =>
			new Date(alert.timestamp) >= last30Days
		);

		// Calculate severity distributions
		const severityCount24h = this.getAlertSeverityCount(recent24h);
		const severityCount7d = this.getAlertSeverityCount(recent7d);

		// Calculate category distributions
		const categoryCount = {};
		recent7d.forEach(alert => {
			categoryCount[alert.category] = (categoryCount[alert.category] || 0) + 1;
		});

		// Calculate resolution statistics
		const resolvedAlerts = this.alertHistory.filter(alert => alert.status === 'resolved');
		const averageResolutionHours = resolvedAlerts.length > 0 ?
			this.stats.averageResolutionTime / (1000 * 60 * 60) : 0;

		return {
			overview: {
				...this.stats,
				averageResolutionHours: Math.round(averageResolutionHours * 100) / 100
			},
			active: {
				total: this.activeAlerts.size,
				bySeverity: this.getAlertSeverityCount(Array.from(this.activeAlerts.values())),
				byCategory: this.getCategoryCount(Array.from(this.activeAlerts.values()))
			},
			recent: {
				last24Hours: recent24h.length,
				last7Days: recent7d.length,
				last30Days: recent30d.length
			},
			distributions: {
				bySeverity24h: severityCount24h,
				bySeverity7d: severityCount7d,
				byCategory7d: categoryCount
			},
			topDevices: this.getTopAlertDevices(recent7d),
			correlations: {
				total: this.correlatedAlerts.size,
				recent: Array.from(this.correlatedAlerts.values()).filter(
					c => new Date(c.timestamp) >= last24Hours
				).length
			},
			escalations: {
				total: this.escalatedAlerts.size,
				recent: Array.from(this.escalatedAlerts.values()).filter(
					e => new Date(e.escalatedAt) >= last24Hours
				).length
			}
		};
	}

	/**
	 * Get category count from alerts
	 * @param {Array} alerts - List of alerts
	 * @returns {Object} Category counts
	 */
	getCategoryCount(alerts) {
		const counts = {};
		alerts.forEach(alert => {
			counts[alert.category] = (counts[alert.category] || 0) + 1;
		});
		return counts;
	}

	/**
	 * Get top alert-generating devices
	 * @param {Array} alerts - Alert list to analyze
	 * @param {number} limit - Number of top devices to return
	 * @returns {Array} Top devices by alert count
	 */
	getTopAlertDevices(alerts, limit = 5) {
		const deviceCounts = {};

		alerts.forEach(alert => {
			const deviceId = alert.deviceId;
			if (!deviceCounts[deviceId]) {
				deviceCounts[deviceId] = {
					deviceId,
					deviceName: alert.deviceName,
					count: 0,
					severities: { emergency: 0, critical: 0, error: 0, warning: 0, info: 0 }
				};
			}
			deviceCounts[deviceId].count++;
			deviceCounts[deviceId].severities[alert.severity]++;
		});

		return Object.values(deviceCounts)
			.sort((a, b) => b.count - a.count)
			.slice(0, limit);
	}

	/**
	 * Get alert trends and analytics
	 * @param {number} days - Number of days to analyze
	 * @returns {Object} Trend analysis
	 */
	getAlertTrends(days = 7) {
		const now = new Date();
		const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

		const relevantAlerts = this.alertHistory.filter(alert =>
			new Date(alert.timestamp) >= startDate
		);

		// Group by day
		const dailyAlerts = {};
		for (let i = 0; i < days; i++) {
			const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
			const dateKey = date.toISOString().split('T')[0];
			dailyAlerts[dateKey] = {
				date: dateKey,
				total: 0,
				bySeverity: { emergency: 0, critical: 0, error: 0, warning: 0, info: 0 }
			};
		}

		relevantAlerts.forEach(alert => {
			const dateKey = alert.timestamp.split('T')[0];
			if (dailyAlerts[dateKey]) {
				dailyAlerts[dateKey].total++;
				dailyAlerts[dateKey].bySeverity[alert.severity]++;
			}
		});

		// Calculate trend direction
		const dailyTotals = Object.values(dailyAlerts).map(d => d.total);
		const firstHalf = dailyTotals.slice(0, Math.floor(days / 2));
		const secondHalf = dailyTotals.slice(Math.floor(days / 2));

		const firstHalfAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
		const secondHalfAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

		let trend = 'stable';
		const changePercent = ((secondHalfAvg - firstHalfAvg) / (firstHalfAvg || 1)) * 100;

		if (changePercent > 10) trend = 'increasing';
		else if (changePercent < -10) trend = 'decreasing';

		return {
			dailyData: Object.values(dailyAlerts),
			summary: {
				totalAlerts: relevantAlerts.length,
				averagePerDay: Math.round(relevantAlerts.length / days * 10) / 10,
				trend,
				changePercent: Math.round(changePercent * 10) / 10
			}
		};
	}

	/**
	 * Perform maintenance tasks
	 */
	performMaintenance() {
		const startTime = Date.now();

		this.logger.debug('🧹 Starting maintenance tasks');

		// Clean up old alert history
		this.cleanupAlertHistory();

		// Clean up old suppressed alerts
		this.cleanupSuppressedAlerts();

		// Clean up old correlations
		this.cleanupCorrelations();

		// Update statistics
		this.updateStatistics();

		const duration = Date.now() - startTime;
		this.logger.info('✅ Maintenance completed', {
			duration: `${duration}ms`,
			activeAlerts: this.activeAlerts.size,
			historySize: this.alertHistory.length
		});
	}

	/**
	 * Clean up old alert history
	 */
	cleanupAlertHistory() {
		const cutoffDate = new Date();
		cutoffDate.setDate(cutoffDate.getDate() - this.config.historyRetentionDays);

		const originalSize = this.alertHistory.length;
		this.alertHistory = this.alertHistory.filter(alert =>
			new Date(alert.timestamp) >= cutoffDate
		);

		// Also enforce max history size
		if (this.alertHistory.length > this.config.maxHistorySize) {
			this.alertHistory = this.alertHistory.slice(-this.config.maxHistorySize);
		}

		const removedCount = originalSize - this.alertHistory.length;
		if (removedCount > 0) {
			this.logger.debug('🗑️ Cleaned up old alerts', { removedCount });
		}
	}

	/**
	 * Clean up expired suppressed alerts
	 */
	cleanupSuppressedAlerts() {
		const now = Date.now();
		let cleanedCount = 0;

		for (const [alertKey, suppressedUntil] of this.suppressedAlerts.entries()) {
			if (now > suppressedUntil) {
				this.suppressedAlerts.delete(alertKey);
				cleanedCount++;
			}
		}

		if (cleanedCount > 0) {
			this.logger.debug('🗑️ Cleaned up suppressed alerts', { cleanedCount });
		}
	}

	/**
	 * Clean up old correlations
	 */
	cleanupCorrelations() {
		const cutoffDate = new Date();
		cutoffDate.setDate(cutoffDate.getDate() - 1); // Keep 1 day of correlations

		let cleanedCount = 0;
		for (const [correlationId, correlation] of this.correlatedAlerts.entries()) {
			if (new Date(correlation.timestamp) < cutoffDate) {
				this.correlatedAlerts.delete(correlationId);
				cleanedCount++;
			}
		}

		if (cleanedCount > 0) {
			this.logger.debug('🗑️ Cleaned up old correlations', { cleanedCount });
		}
	}

	/**
	 * Update internal statistics
	 */
	updateStatistics() {
		// Update device alert rates
		this.deviceAlertCounts.forEach((stats, deviceId) => {
			const now = Date.now();
			const hourAgo = now - 3600000;

			stats.lastHour = stats.lastHour.filter(t => t > hourAgo);
			stats.averageRate = stats.lastHour.length;
		});
	}

	/**
	 * Add a custom alert rule
	 * @param {Object} rule - Alert rule configuration
	 * @returns {boolean} Success
	 */
	addAlertRule(rule) {
		try {
			// Validate rule structure
			const requiredFields = ['id', 'metric', 'threshold', 'condition', 'severity', 'message'];
			for (const field of requiredFields) {
				if (!rule[field]) {
					throw new Error(`Missing required field: ${field}`);
				}
			}

			// Check for duplicate rule ID
			if (this.alertRules.find(r => r.id === rule.id)) {
				throw new Error(`Rule ID already exists: ${rule.id}`);
			}

			// Add default values
			const newRule = {
				category: 'custom',
				priority: 'medium',
				actions: [],
				...rule
			};

			this.alertRules.push(newRule);

			this.logger.info('➕ Alert rule added', {
				ruleId: rule.id,
				metric: rule.metric,
				severity: rule.severity
			});

			return true;

		} catch (error) {
			this.logger.error('❌ Failed to add alert rule', {
				ruleId: rule.id,
				error: error.message
			});
			return false;
		}
	}

	/**
	 * Remove an alert rule
	 * @param {string} ruleId - Rule ID to remove
	 * @returns {boolean} Success
	 */
	removeAlertRule(ruleId) {
		const initialLength = this.alertRules.length;
		this.alertRules = this.alertRules.filter(rule => rule.id !== ruleId);

		if (this.alertRules.length < initialLength) {
			this.logger.info('➖ Alert rule removed', { ruleId });
			return true;
		}

		this.logger.warn('⚠️ Alert rule not found for removal', { ruleId });
		return false;
	}

	/**
	 * Get all alert rules
	 * @returns {Array} Alert rules
	 */
	getAlertRules() {
		return [...this.alertRules];
	}

	/**
	 * Reset all alerts and statistics
	 */
	resetAll() {
		this.activeAlerts.clear();
		this.alertHistory = [];
		this.suppressedAlerts.clear();
		this.escalatedAlerts.clear();
		this.correlatedAlerts.clear();
		this.deviceAlertCounts.clear();

		this.stats = {
			totalAlerts: 0,
			alertsGenerated: 0,
			alertsResolved: 0,
			alertsEscalated: 0,
			alertsAcknowledged: 0,
			falsePositives: 0,
			averageResolutionTime: 0,
			lastProcessingTime: null,
			processingTimes: []
		};

		this.logger.info('🔄 Alert system reset');
	}
}
