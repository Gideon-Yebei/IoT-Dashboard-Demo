import { Logger } from '../utils/logger.js';
import { EventEmitter } from 'events';

/**
 * Enhanced Data Processor Service
 *
 * Processes raw sensor data with advanced analytics, validation, and quality assessment.
 * Features include:
 * - Real-time data validation and normalization
 * - Moving averages and trend analysis
 * - Health index calculation
 * - Alert generation and risk assessment
 * - Data quality scoring
 * - Predictive analytics
 * - Historical data aggregation
 * - Anomaly detection
 *
 * @class DataProcessor
 * @extends EventEmitter
 * @version 2.0.0
 * @author IoT Dashboard Team
 * @since 2024-01-15
 */
export class DataProcessor extends EventEmitter {
	/**
	 * Create a DataProcessor instance
	 * @param {Object} config - Configuration options
	 * @param {number} config.windowSize - Moving average window size (default: 20)
	 * @param {boolean} config.enablePrediction - Enable predictive analytics (default: true)
	 * @param {boolean} config.enableAnomalyDetection - Enable anomaly detection (default: true)
	 * @param {number} config.qualityThreshold - Minimum data quality threshold (default: 0.7)
	 * @param {boolean} config.verboseLogging - Enable detailed logging (default: false)
	 */
	constructor(config = {}) {
		super();

		// Configuration with defaults
		this.config = {
			windowSize: 20,
			enablePrediction: true,
			enableAnomalyDetection: true,
			qualityThreshold: 0.7,
			verboseLogging: false,
			maxHistorySize: 1000,
			alertCooldownMs: 300000, // 5 minutes
			...config
		};

		// Initialize logger
		this.logger = new Logger('DataProcessor', {
			level: this.config.verboseLogging ? 'debug' : 'info'
		});

		// Data storage structures
		this.movingAverages = new Map(); // Device ID -> metric history
		this.deviceStats = new Map();    // Device ID -> statistics
		this.alertHistory = new Map();   // Device ID -> alert history
		this.dataQuality = new Map();    // Device ID -> quality metrics
		this.anomalies = new Map();      // Device ID -> anomaly data
		this.predictions = new Map();    // Device ID -> predictions

		// Performance tracking
		this.stats = {
			totalProcessed: 0,
			validationErrors: 0,
			anomaliesDetected: 0,
			alertsGenerated: 0,
			averageProcessingTime: 0,
			lastProcessingTime: null,
			processingTimes: []
		};

		// Alert cooldown tracking
		this.lastAlerts = new Map();

		// Metric validation limits with extended ranges
		this.validationLimits = {
			pm25: { min: 0, max: 500, unit: 'µg/m³', category: 'pollutant' },
			pm10: { min: 0, max: 600, unit: 'µg/m³', category: 'pollutant' },
			co2: { min: 300, max: 10000, unit: 'ppm', category: 'gas' },
			co: { min: 0, max: 100, unit: 'ppm', category: 'gas' },
			no2: { min: 0, max: 500, unit: 'ppb', category: 'gas' },
			o3: { min: 0, max: 500, unit: 'ppb', category: 'gas' },
			so2: { min: 0, max: 200, unit: 'ppb', category: 'gas' },
			temperature: { min: -50, max: 80, unit: '°C', category: 'environmental' },
			humidity: { min: 0, max: 100, unit: '%', category: 'environmental' },
			pressure: { min: 900, max: 1100, unit: 'hPa', category: 'environmental' },
			voc: { min: 0, max: 5000, unit: 'ppb', category: 'pollutant' },
			noise: { min: 0, max: 140, unit: 'dB', category: 'environmental' },
			aqi: { min: 0, max: 500, unit: 'index', category: 'calculated' },
			waterLevel: { min: 0, max: 100, unit: 'mm', category: 'environmental' }
		};

		this.logger.info('🔧 DataProcessor initialized', {
			windowSize: this.config.windowSize,
			enablePrediction: this.config.enablePrediction,
			enableAnomalyDetection: this.config.enableAnomalyDetection,
			qualityThreshold: this.config.qualityThreshold,
			supportedMetrics: Object.keys(this.validationLimits).length
		});
	}

	/**
	 * Process raw sensor data with comprehensive analysis
	 * @param {Object|Array} rawData - Raw sensor data (single object or array)
	 * @returns {Object|Array} Processed data with analytics
	 */
	process(rawData) {
		const startTime = Date.now();

		try {
			// Handle both single data and array input
			const isArray = Array.isArray(rawData);
			const dataArray = isArray ? rawData : [rawData];
			const processedResults = [];

			this.logger.debug('📊 Processing sensor data batch', {
				dataCount: dataArray.length,
				isArray
			});

			for (const data of dataArray) {
				try {
					const processedData = this.processIndividualData(data);
					processedResults.push(processedData);
					this.stats.totalProcessed++;
				} catch (error) {
					this.logger.error('❌ Error processing individual data', {
						deviceId: data?.deviceId || 'unknown',
						error: error.message,
						stack: error.stack
					});
					this.stats.validationErrors++;
				}
			}

			// Update performance statistics
			const processingTime = Date.now() - startTime;
			this.updatePerformanceStats(processingTime);

			// Emit processing complete event
			this.emit('processed', {
				inputCount: dataArray.length,
				outputCount: processedResults.length,
				processingTime,
				timestamp: new Date().toISOString()
			});

			this.logger.info('✅ Data processing complete', {
				processed: processedResults.length,
				errors: dataArray.length - processedResults.length,
				processingTime: `${processingTime}ms`
			});

			return isArray ? processedResults : processedResults[0];

		} catch (error) {
			this.logger.error('❌ Critical error in data processing', {
				error: error.message,
				stack: error.stack
			});

			this.emit('error', {
				error: error.message,
				timestamp: new Date().toISOString()
			});

			throw error;
		}
	}

	/**
	 * Process individual sensor data point
	 * @param {Object} rawData - Single sensor data point
	 * @returns {Object} Processed data with analytics
	 */
	processIndividualData(rawData) {
		const deviceId = rawData.deviceId;

		if (!deviceId) {
			throw new Error('Device ID is required for data processing');
		}

		// Initialize device data structures if needed
		this.initializeDeviceData(deviceId);

		// Validate and normalize measurements
		const validatedMeasurements = this.validateAndNormalizeMeasurements(rawData.measurements, deviceId);

		// Update moving averages
		this.updateMovingAverages(deviceId, validatedMeasurements);

		// Calculate data quality score
		const dataQuality = this.calculateDataQuality(rawData, validatedMeasurements, deviceId);

		// Detect anomalies if enabled
		const anomalies = this.config.enableAnomalyDetection ?
			this.detectAnomalies(deviceId, validatedMeasurements) : [];

		// Calculate comprehensive analytics
		const analytics = this.calculateComprehensiveAnalytics(
			validatedMeasurements,
			deviceId,
			dataQuality
		);

		// Generate predictions if enabled
		const predictions = this.config.enablePrediction ?
			this.generatePredictions(deviceId, validatedMeasurements) : null;

		// Generate alerts and recommendations
		const alerts = this.generateAlerts(deviceId, validatedMeasurements, anomalies);
		const recommendations = this.generateRecommendations(validatedMeasurements, alerts);

		// Update device statistics
		this.updateDeviceStats(deviceId, validatedMeasurements, dataQuality);

		// Construct processed data
		const processedData = {
			...rawData,
			measurements: validatedMeasurements,
			analytics: {
				...analytics,
				dataQuality,
				anomalies,
				predictions,
				alerts,
				recommendations
			},
			processing: {
				timestamp: new Date().toISOString(),
				processorVersion: '2.0.0',
				qualityScore: dataQuality.overallScore,
				anomalyCount: anomalies.length,
				alertCount: alerts.length
			}
		};

		// Log verbose processing details if enabled
		if (this.config.verboseLogging) {
			this.logger.debug('📊 Data processed for device', {
				deviceId,
				qualityScore: dataQuality.overallScore,
				anomalyCount: anomalies.length,
				alertCount: alerts.length,
				healthIndex: analytics.healthIndex?.score || 'N/A'
			});
		}

		return processedData;
	}

	/**
	 * Initialize data structures for a new device
	 * @param {string} deviceId - Device identifier
	 */
	initializeDeviceData(deviceId) {
		if (!this.movingAverages.has(deviceId)) {
			this.movingAverages.set(deviceId, new Map());
			this.deviceStats.set(deviceId, {
				totalReadings: 0,
				firstSeen: new Date(),
				lastSeen: null,
				averageQuality: 0,
				alertCount: 0,
				anomalyCount: 0
			});
			this.alertHistory.set(deviceId, []);
			this.dataQuality.set(deviceId, []);
			this.anomalies.set(deviceId, []);
			this.predictions.set(deviceId, new Map());
			this.lastAlerts.set(deviceId, new Map());

			this.logger.info('🆕 Initialized data structures for new device', { deviceId });
		}
	}

	/**
	 * Validate and normalize sensor measurements
	 * @param {Object} measurements - Raw measurements
	 * @param {string} deviceId - Device identifier
	 * @returns {Object} Validated and normalized measurements
	 */
	validateAndNormalizeMeasurements(measurements, deviceId) {
		const validated = {};
		const validationIssues = [];

		Object.entries(measurements).forEach(([metric, value]) => {
			try {
				const validatedValue = this.validateMeasurement(metric, value);
				validated[metric] = validatedValue;

				// Check if value was clamped
				if (validatedValue !== value) {
					validationIssues.push({
						metric,
						originalValue: value,
						clampedValue: validatedValue,
						reason: 'out_of_range'
					});
				}

			} catch (error) {
				this.logger.warn('⚠️ Invalid measurement excluded', {
					deviceId,
					metric,
					value,
					error: error.message
				});

				validationIssues.push({
					metric,
					originalValue: value,
					reason: 'validation_error',
					error: error.message
				});
			}
		});

		// Log validation issues if any
		if (validationIssues.length > 0) {
			this.logger.warn('📊 Measurement validation issues', {
				deviceId,
				issueCount: validationIssues.length,
				issues: validationIssues
			});
		}

		return validated;
	}

	/**
	 * Validate individual measurement with enhanced checks
	 * @param {string} type - Measurement type
	 * @param {number} value - Measurement value
	 * @returns {number} Validated value
	 */
	validateMeasurement(type, value) {
		// Check if value is a valid number
		if (typeof value !== 'number' || isNaN(value) || !isFinite(value)) {
			throw new Error(`Invalid numeric value: ${value}`);
		}

		const limit = this.validationLimits[type];
		if (!limit) {
			// For unknown metrics, just ensure it's a valid number
			return Math.round(value * 1000) / 1000; // 3 decimal places
		}

		// Apply min/max constraints
		const clampedValue = Math.max(limit.min, Math.min(limit.max, value));

		// Round based on typical precision for measurement type
		const precision = this.getMeasurementPrecision(type);
		const multiplier = Math.pow(10, precision);

		return Math.round(clampedValue * multiplier) / multiplier;
	}

	/**
	 * Get appropriate precision for measurement type
	 * @param {string} type - Measurement type
	 * @returns {number} Decimal places for precision
	 */
	getMeasurementPrecision(type) {
		const precisionMap = {
			pm25: 1,
			pm10: 1,
			co2: 0,
			co: 2,
			no2: 1,
			o3: 1,
			so2: 1,
			temperature: 1,
			humidity: 1,
			pressure: 2,
			voc: 0,
			noise: 1,
			aqi: 0,
			waterLevel: 2
		};

		return precisionMap[type] || 2;
	}

	/**
	 * Update moving averages for device metrics
	 * @param {string} deviceId - Device identifier
	 * @param {Object} measurements - Current measurements
	 */
	updateMovingAverages(deviceId, measurements) {
		const deviceAverages = this.movingAverages.get(deviceId);

		Object.entries(measurements).forEach(([metric, value]) => {
			if (!deviceAverages.has(metric)) {
				deviceAverages.set(metric, []);
			}

			const values = deviceAverages.get(metric);
			values.push(value);

			// Maintain window size
			if (values.length > this.config.windowSize) {
				values.shift();
			}
		});
	}

	/**
	 * Calculate comprehensive data quality score
	 * @param {Object} rawData - Original raw data
	 * @param {Object} measurements - Validated measurements
	 * @param {string} deviceId - Device identifier
	 * @returns {Object} Data quality assessment
	 */
	calculateDataQuality(rawData, measurements, deviceId) {
		let qualityScore = 1.0;
		const qualityFactors = [];

		// Check for missing expected measurements
		const expectedMetrics = ['pm25', 'pm10', 'co2', 'temperature', 'humidity'];
		const missingMetrics = expectedMetrics.filter(metric =>
			measurements[metric] === undefined || measurements[metric] === null
		);

		if (missingMetrics.length > 0) {
			const missingPenalty = missingMetrics.length / expectedMetrics.length * 0.3;
			qualityScore -= missingPenalty;
			qualityFactors.push({
				factor: 'missing_metrics',
				impact: -missingPenalty,
				details: missingMetrics
			});
		}

		// Check metadata quality
		if (rawData.metadata) {
			const metadata = rawData.metadata;

			// Signal strength impact
			if (metadata.signalStrength !== undefined) {
				if (metadata.signalStrength < 30) {
					qualityScore -= 0.2;
					qualityFactors.push({
						factor: 'low_signal_strength',
						impact: -0.2,
						value: metadata.signalStrength
					});
				} else if (metadata.signalStrength < 60) {
					qualityScore -= 0.1;
					qualityFactors.push({
						factor: 'moderate_signal_strength',
						impact: -0.1,
						value: metadata.signalStrength
					});
				}
			}

			// Battery level impact
			if (metadata.batteryLevel !== undefined && metadata.batteryLevel < 20) {
				qualityScore -= 0.15;
				qualityFactors.push({
					factor: 'low_battery',
					impact: -0.15,
					value: metadata.batteryLevel
				});
			}

			// Sensor age impact
			if (metadata.sensorAge !== undefined && metadata.sensorAge > 365) {
				const agingPenalty = Math.min(0.2, (metadata.sensorAge - 365) / 365 * 0.1);
				qualityScore -= agingPenalty;
				qualityFactors.push({
					factor: 'sensor_aging',
					impact: -agingPenalty,
					value: metadata.sensorAge
				});
			}
		}

		// Check for data consistency with historical values
		const consistencyScore = this.checkDataConsistency(deviceId, measurements);
		qualityScore *= consistencyScore;

		if (consistencyScore < 1.0) {
			qualityFactors.push({
				factor: 'data_inconsistency',
				impact: -(1.0 - consistencyScore),
				details: 'Values inconsistent with historical data'
			});
		}

		// Ensure quality score is between 0 and 1
		qualityScore = Math.max(0, Math.min(1, qualityScore));

		return {
			overallScore: Math.round(qualityScore * 100) / 100,
			category: this.getQualityCategory(qualityScore),
			factors: qualityFactors,
			timestamp: new Date().toISOString()
		};
	}

	/**
	 * Check data consistency with historical values
	 * @param {string} deviceId - Device identifier
	 * @param {Object} measurements - Current measurements
	 * @returns {number} Consistency score (0-1)
	 */
	checkDataConsistency(deviceId, measurements) {
		const deviceAverages = this.movingAverages.get(deviceId);
		if (!deviceAverages) return 1.0;

		let consistencyScore = 1.0;
		let checksPerformed = 0;

		Object.entries(measurements).forEach(([metric, value]) => {
			const historicalValues = deviceAverages.get(metric);

			if (historicalValues && historicalValues.length >= 3) {
				const avg = historicalValues.reduce((a, b) => a + b, 0) / historicalValues.length;
				const stdDev = Math.sqrt(
					historicalValues.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) /
					historicalValues.length
				);

				// Check if current value is within 3 standard deviations
				if (stdDev > 0) {
					const zScore = Math.abs(value - avg) / stdDev;
					if (zScore > 3) {
						consistencyScore -= 0.1; // Potential outlier
					} else if (zScore > 2) {
						consistencyScore -= 0.05; // Unusual but acceptable
					}
					checksPerformed++;
				}
			}
		});

		return checksPerformed > 0 ? Math.max(0.3, consistencyScore) : 1.0;
	}

	/**
	 * Get quality category from score
	 * @param {number} score - Quality score (0-1)
	 * @returns {string} Quality category
	 */
	getQualityCategory(score) {
		if (score >= 0.9) return 'excellent';
		if (score >= 0.7) return 'good';
		if (score >= 0.5) return 'fair';
		if (score >= 0.3) return 'poor';
		return 'critical';
	}

	/**
	 * Detect anomalies in sensor data
	 * @param {string} deviceId - Device identifier
	 * @param {Object} measurements - Current measurements
	 * @returns {Array} Detected anomalies
	 */
	detectAnomalies(deviceId, measurements) {
		const anomalies = [];
		const deviceAverages = this.movingAverages.get(deviceId);
		if (!deviceAverages) return anomalies;

		Object.entries(measurements).forEach(([metric, value]) => {
			const historicalValues = deviceAverages.get(metric);

			if (historicalValues && historicalValues.length >= 5) {
				const anomaly = this.detectMetricAnomaly(metric, value, historicalValues);
				if (anomaly) {
					anomalies.push({
						metric,
						value,
						type: anomaly.type,
						severity: anomaly.severity,
						confidence: anomaly.confidence,
						description: anomaly.description,
						timestamp: new Date().toISOString()
					});
				}
			}
		});

		// Store anomalies for historical tracking
		if (anomalies.length > 0) {
			const deviceAnomalies = this.anomalies.get(deviceId);
			deviceAnomalies.push(...anomalies);

			// Keep only recent anomalies
			const cutoffTime = Date.now() - 24 * 60 * 60 * 1000; // 24 hours
			this.anomalies.set(deviceId, deviceAnomalies.filter(
				a => new Date(a.timestamp).getTime() > cutoffTime
			));

			this.stats.anomaliesDetected += anomalies.length;
		}

		return anomalies;
	}

	/**
	 * Detect anomaly for a specific metric
	 * @param {string} metric - Metric name
	 * @param {number} value - Current value
	 * @param {Array} historicalValues - Historical values
	 * @returns {Object|null} Anomaly details or null
	 */
	detectMetricAnomaly(metric, value, historicalValues) {
		const avg = historicalValues.reduce((a, b) => a + b, 0) / historicalValues.length;
		const stdDev = Math.sqrt(
			historicalValues.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) /
			historicalValues.length
		);

		if (stdDev === 0) return null; // No variation in historical data

		const zScore = Math.abs(value - avg) / stdDev;

		// Detect different types of anomalies
		if (zScore > 4) {
			return {
				type: 'extreme_outlier',
				severity: 'high',
				confidence: Math.min(0.95, zScore / 5),
				description: `Value ${value} is ${Math.round(zScore * 10) / 10} standard deviations from average`
			};
		} else if (zScore > 3) {
			return {
				type: 'outlier',
				severity: 'medium',
				confidence: Math.min(0.8, zScore / 4),
				description: `Value ${value} is unusually ${value > avg ? 'high' : 'low'} compared to recent readings`
			};
		} else if (zScore > 2.5) {
			return {
				type: 'unusual_value',
				severity: 'low',
				confidence: Math.min(0.6, zScore / 3),
				description: `Value ${value} is notably different from recent pattern`
			};
		}

		// Check for sudden changes
		const recentValues = historicalValues.slice(-3);
		const recentAvg = recentValues.reduce((a, b) => a + b, 0) / recentValues.length;
		const changePercent = Math.abs((value - recentAvg) / recentAvg) * 100;

		if (changePercent > 50) {
			return {
				type: 'sudden_change',
				severity: changePercent > 100 ? 'high' : 'medium',
				confidence: Math.min(0.85, changePercent / 100),
				description: `Sudden ${Math.round(changePercent)}% change from recent readings`
			};
		}

		return null;
	}

	/**
	 * Calculate comprehensive analytics
	 * @param {Object} measurements - Current measurements
	 * @param {string} deviceId - Device identifier
	 * @param {Object} dataQuality - Data quality assessment
	 * @returns {Object} Comprehensive analytics
	 */
	calculateComprehensiveAnalytics(measurements, deviceId, dataQuality) {
		const deviceAverages = this.movingAverages.get(deviceId);

		return {
			trends: this.calculateTrends(deviceAverages),
			healthIndex: this.calculateHealthIndex(measurements),
			environmentalIndex: this.calculateEnvironmentalIndex(measurements),
			riskAssessment: this.calculateRiskAssessment(measurements),
			movingAverages: this.getMovingAveragesSummary(deviceAverages),
			dataQualityTrend: this.getDataQualityTrend(deviceId, dataQuality),
			timestamp: new Date().toISOString()
		};
	}

	/**
	 * Calculate trends for all metrics
	 * @param {Map} deviceAverages - Device historical averages
	 * @returns {Object} Trend analysis
	 */
	calculateTrends(deviceAverages) {
		const trends = {};

		if (!deviceAverages) return trends;

		deviceAverages.forEach((values, metric) => {
			if (values.length >= 6) {
				const recent = values.slice(-3);
				const older = values.slice(-6, -3);

				const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
				const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;

				const changePercent = olderAvg !== 0 ? ((recentAvg - olderAvg) / olderAvg) * 100 : 0;
				const absChange = Math.abs(changePercent);

				trends[metric] = {
					direction: changePercent > 5 ? 'increasing' :
						changePercent < -5 ? 'decreasing' : 'stable',
					changePercent: Math.round(changePercent * 100) / 100,
					magnitude: absChange > 20 ? 'significant' :
						absChange > 10 ? 'moderate' : 'minimal',
					confidence: Math.min(100, values.length * 5),
					recentAverage: Math.round(recentAvg * 100) / 100,
					historicalAverage: Math.round(olderAvg * 100) / 100
				};
			}
		});

		return trends;
	}

	/**
	 * Calculate enhanced health index
	 * @param {Object} measurements - Current measurements
	 * @returns {Object} Health index analysis
	 */
	calculateHealthIndex(measurements) {
		// Enhanced weighted health index
		const weights = {
			pm25: 0.25,    // High impact on health
			pm10: 0.15,    // Moderate impact
			co2: 0.15,     // Indoor air quality
			co: 0.15,      // Toxic gas
			no2: 0.10,     // Respiratory irritant
			o3: 0.10,      // Respiratory health
			voc: 0.10      // Chemical exposure
		};

		let totalScore = 0;
		let totalWeight = 0;
		const contributingFactors = [];

		Object.entries(weights).forEach(([metric, weight]) => {
			if (measurements[metric] !== undefined) {
				const score = this.getMetricHealthScore(metric, measurements[metric]);
				totalScore += score * weight;
				totalWeight += weight;

				contributingFactors.push({
					metric,
					value: measurements[metric],
					score,
					weight,
					contribution: score * weight
				});
			}
		});

		const healthIndex = totalWeight > 0 ? Math.round(totalScore / totalWeight) : 50;

		return {
			score: healthIndex,
			category: this.getHealthCategory(healthIndex),
			primaryConcerns: this.getPrimaryConcerns(measurements),
			contributingFactors,
			recommendations: this.getHealthRecommendations(healthIndex, measurements)
		};
	}

	/**
	 * Calculate environmental comfort index
	 * @param {Object} measurements - Current measurements
	 * @returns {Object} Environmental index
	 */
	calculateEnvironmentalIndex(measurements) {
		const comfortRanges = {
			temperature: { optimal: [20, 24], acceptable: [18, 26] },
			humidity: { optimal: [40, 60], acceptable: [30, 70] },
			co2: { optimal: [400, 800], acceptable: [400, 1000] },
			noise: { optimal: [30, 45], acceptable: [25, 55] }
		};

		let comfortScore = 100;
		const factors = [];

		Object.entries(comfortRanges).forEach(([metric, ranges]) => {
			if (measurements[metric] !== undefined) {
				const value = measurements[metric];
				let metricScore = 100;
				let status = 'optimal';

				if (value < ranges.optimal[0] || value > ranges.optimal[1]) {
					if (value >= ranges.acceptable[0] && value <= ranges.acceptable[1]) {
						metricScore = 75;
						status = 'acceptable';
					} else {
						metricScore = 25;
						status = 'poor';
					}
				}

				comfortScore = Math.min(comfortScore, metricScore);
				factors.push({
					metric,
					value,
					status,
					optimalRange: ranges.optimal,
					acceptableRange: ranges.acceptable
				});
			}
		});

		return {
			score: comfortScore,
			category: comfortScore >= 90 ? 'excellent' :
				comfortScore >= 70 ? 'good' :
					comfortScore >= 50 ? 'fair' : 'poor',
			factors
		};
	}

	/**
	 * Calculate risk assessment
	 * @param {Object} measurements - Current measurements
	 * @returns {Object} Risk assessment
	 */
	calculateRiskAssessment(measurements) {
		const riskFactors = [];
		let overallRisk = 'low';
		let riskScore = 0;

		// Define risk thresholds
		const riskThresholds = {
			pm25: { moderate: 35, high: 55, critical: 150 },
			pm10: { moderate: 50, high: 90, critical: 180 },
			co2: { moderate: 1000, high: 2000, critical: 5000 },
			co: { moderate: 9, high: 15, critical: 30 },
			no2: { moderate: 100, high: 200, critical: 400 },
			o3: { moderate: 120, high: 200, critical: 300 },
			voc: { moderate: 220, high: 660, critical: 2200 }
		};

		Object.entries(riskThresholds).forEach(([metric, thresholds]) => {
			if (measurements[metric] !== undefined) {
				const value = measurements[metric];
				let riskLevel = 'low';
				let points = 0;

				if (value >= thresholds.critical) {
					riskLevel = 'critical';
					points = 4;
				} else if (value >= thresholds.high) {
					riskLevel = 'high';
					points = 3;
				} else if (value >= thresholds.moderate) {
					riskLevel = 'moderate';
					points = 2;
				} else {
					points = 1;
				}

				riskFactors.push({
					metric,
					value,
					riskLevel,
					threshold: Object.entries(thresholds).find(([_, threshold]) => value < threshold)?.[0] || 'critical'
				});

				riskScore = Math.max(riskScore, points);
			}
		});

		// Determine overall risk
		if (riskScore >= 4) overallRisk = 'critical';
		else if (riskScore >= 3) overallRisk = 'high';
		else if (riskScore >= 2) overallRisk = 'moderate';

		return {
			level: overallRisk,
			score: riskScore,
			factors: riskFactors,
			immediateActions: this.getImmediateActions(overallRisk, riskFactors)
		};
	}

	/**
	 * Get moving averages summary
	 * @param {Map} deviceAverages - Device averages
	 * @returns {Object} Moving averages summary
	 */
	getMovingAveragesSummary(deviceAverages) {
		const summary = {};

		if (!deviceAverages) return summary;

		deviceAverages.forEach((values, metric) => {
			if (values.length > 0) {
				const avg = values.reduce((a, b) => a + b, 0) / values.length;
				const min = Math.min(...values);
				const max = Math.max(...values);
				const latest = values[values.length - 1];

				summary[metric] = {
					average: Math.round(avg * 100) / 100,
					minimum: min,
					maximum: max,
					latest: latest,
					sampleCount: values.length,
					trend: latest > avg ? 'above_average' : latest < avg ? 'below_average' : 'at_average'
				};
			}
		});

		return summary;
	}

	/**
	 * Get data quality trend for device
	 * @param {string} deviceId - Device identifier
	 * @param {Object} currentQuality - Current quality assessment
	 * @returns {Object} Quality trend analysis
	 */
	getDataQualityTrend(deviceId, currentQuality) {
		const qualityHistory = this.dataQuality.get(deviceId);

		// Store current quality
		qualityHistory.push({
			score: currentQuality.overallScore,
			timestamp: Date.now()
		});

		// Keep only recent history (last 24 hours)
		const cutoffTime = Date.now() - 24 * 60 * 60 * 1000;
		const recentQuality = qualityHistory.filter(q => q.timestamp > cutoffTime);
		this.dataQuality.set(deviceId, recentQuality);

		if (recentQuality.length < 2) {
			return { trend: 'insufficient_data', samples: recentQuality.length };
		}

		const scores = recentQuality.map(q => q.score);
		const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
		const recentScore = scores.slice(-3).reduce((a, b) => a + b, 0) / Math.min(3, scores.length);

		let trend = 'stable';
		if (recentScore > avgScore + 0.1) trend = 'improving';
		else if (recentScore < avgScore - 0.1) trend = 'declining';

		return {
			trend,
			currentScore: currentQuality.overallScore,
			averageScore: Math.round(avgScore * 100) / 100,
			recentScore: Math.round(recentScore * 100) / 100,
			samples: recentQuality.length
		};
	}

	/**
	 * Generate predictive analytics
	 * @param {string} deviceId - Device identifier
	 * @param {Object} measurements - Current measurements
	 * @returns {Object|null} Predictions
	 */
	generatePredictions(deviceId, measurements) {
		const deviceAverages = this.movingAverages.get(deviceId);
		if (!deviceAverages) return null;

		const predictions = {};

		// Generate predictions for key metrics
		['pm25', 'pm10', 'co2', 'temperature'].forEach(metric => {
			const values = deviceAverages.get(metric);
			if (values && values.length >= 10) {
				const prediction = this.predictNextValue(values);
				if (prediction) {
					predictions[metric] = prediction;
				}
			}
		});

		return Object.keys(predictions).length > 0 ? predictions : null;
	}

	/**
	 * Predict next value using simple linear regression
	 * @param {Array} values - Historical values
	 * @returns {Object|null} Prediction
	 */
	predictNextValue(values) {
		if (values.length < 5) return null;

		// Simple linear regression
		const n = values.length;
		const x = Array.from({ length: n }, (_, i) => i);
		const y = values;

		const sumX = x.reduce((a, b) => a + b, 0);
		const sumY = y.reduce((a, b) => a + b, 0);
		const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
		const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);

		const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
		const intercept = (sumY - slope * sumX) / n;

		const nextValue = slope * n + intercept;
		const confidence = Math.max(0.1, Math.min(0.9, 1 - Math.abs(slope) / (sumY / n)));

		return {
			value: Math.round(nextValue * 100) / 100,
			confidence: Math.round(confidence * 100) / 100,
			trend: slope > 0.1 ? 'increasing' : slope < -0.1 ? 'decreasing' : 'stable',
			timeframe: '5-10 minutes'
		};
	}

	/**
	 * Generate alerts based on thresholds and conditions
	 * @param {string} deviceId - Device identifier
	 * @param {Object} measurements - Current measurements
	 * @param {Array} anomalies - Detected anomalies
	 * @returns {Array} Generated alerts
	 */
	generateAlerts(deviceId, measurements, anomalies) {
		const alerts = [];
		const now = Date.now();
		const deviceLastAlerts = this.lastAlerts.get(deviceId);

		// Define alert thresholds
		const alertThresholds = {
			pm25: { warning: 35, critical: 55 },
			pm10: { warning: 50, critical: 90 },
			co2: { warning: 1000, critical: 2000 },
			co: { warning: 9, critical: 15 },
			no2: { warning: 100, critical: 200 },
			o3: { warning: 120, critical: 200 },
			voc: { warning: 220, critical: 660 },
			temperature: { warning_low: 15, warning_high: 30, critical_low: 10, critical_high: 35 },
			humidity: { warning_low: 25, warning_high: 70, critical_low: 20, critical_high: 80 }
		};

		// Check measurement-based alerts
		Object.entries(alertThresholds).forEach(([metric, thresholds]) => {
			if (measurements[metric] !== undefined) {
				const value = measurements[metric];
				const alertKey = `${metric}_threshold`;
				const lastAlert = deviceLastAlerts.get(alertKey);

				// Check if we're in cooldown period
				if (lastAlert && (now - lastAlert) < this.config.alertCooldownMs) {
					return;
				}

				let alertLevel = null;
				let message = '';

				if (metric === 'temperature' || metric === 'humidity') {
					// Handle range-based alerts
					if (value <= thresholds.critical_low || value >= thresholds.critical_high) {
						alertLevel = 'critical';
						message = `${metric.toUpperCase()} is at critical level: ${value}${this.validationLimits[metric]?.unit || ''}`;
					} else if (value <= thresholds.warning_low || value >= thresholds.warning_high) {
						alertLevel = 'warning';
						message = `${metric.toUpperCase()} is outside recommended range: ${value}${this.validationLimits[metric]?.unit || ''}`;
					}
				} else {
					// Handle threshold-based alerts
					if (value >= thresholds.critical) {
						alertLevel = 'critical';
						message = `${metric.toUpperCase()} has reached critical level: ${value}${this.validationLimits[metric]?.unit || ''}`;
					} else if (value >= thresholds.warning) {
						alertLevel = 'warning';
						message = `${metric.toUpperCase()} is elevated: ${value}${this.validationLimits[metric]?.unit || ''}`;
					}
				}

				if (alertLevel) {
					alerts.push({
						id: `${deviceId}_${metric}_${Date.now()}`,
						type: 'threshold',
						level: alertLevel,
						metric,
						value,
						threshold: alertLevel === 'critical' ?
							(thresholds.critical || thresholds.critical_high || thresholds.critical_low) :
							(thresholds.warning || thresholds.warning_high || thresholds.warning_low),
						message,
						timestamp: new Date().toISOString(),
						deviceId
					});

					deviceLastAlerts.set(alertKey, now);
				}
			}
		});

		// Add anomaly-based alerts
		anomalies.forEach(anomaly => {
			if (anomaly.severity === 'high') {
				alerts.push({
					id: `${deviceId}_anomaly_${Date.now()}`,
					type: 'anomaly',
					level: 'warning',
					metric: anomaly.metric,
					value: anomaly.value,
					message: `Anomaly detected: ${anomaly.description}`,
					timestamp: anomaly.timestamp,
					deviceId,
					confidence: anomaly.confidence
				});
			}
		});

		// Update statistics
		if (alerts.length > 0) {
			this.stats.alertsGenerated += alerts.length;

			const deviceStats = this.deviceStats.get(deviceId);
			deviceStats.alertCount += alerts.length;
		}

		return alerts;
	}

	/**
	 * Generate enhanced recommendations
	 * @param {Object} measurements - Current measurements
	 * @param {Array} alerts - Current alerts
	 * @returns {Array} Recommendations
	 */
	generateRecommendations(measurements, alerts) {
		const recommendations = [];

		// Air quality recommendations
		if (measurements.pm25 > 35 || measurements.pm10 > 50) {
			recommendations.push({
				category: 'air_quality',
				priority: 'high',
				action: 'Use air purifiers with HEPA filters',
				reason: 'High particulate matter levels detected'
			});
		}

		if (measurements.co2 > 1000) {
			recommendations.push({
				category: 'ventilation',
				priority: measurements.co2 > 2000 ? 'critical' : 'high',
				action: 'Increase ventilation or check HVAC system',
				reason: 'Elevated CO2 levels indicate poor air circulation'
			});
		}

		// Environmental comfort recommendations
		if (measurements.humidity < 30) {
			recommendations.push({
				category: 'comfort',
				priority: 'medium',
				action: 'Use humidifier to increase moisture levels',
				reason: 'Low humidity can cause discomfort and health issues'
			});
		} else if (measurements.humidity > 70) {
			recommendations.push({
				category: 'comfort',
				priority: 'medium',
				action: 'Use dehumidifier to reduce moisture levels',
				reason: 'High humidity can promote mold growth'
			});
		}

		if (measurements.temperature < 18 || measurements.temperature > 26) {
			recommendations.push({
				category: 'comfort',
				priority: 'medium',
				action: 'Adjust temperature to 20-24°C range',
				reason: 'Temperature outside optimal comfort range'
			});
		}

		// Chemical exposure recommendations
		if (measurements.voc > 220) {
			recommendations.push({
				category: 'safety',
				priority: 'high',
				action: 'Identify and remove sources of volatile organic compounds',
				reason: 'Elevated VOC levels may indicate chemical contamination'
			});
		}

		if (measurements.co > 9) {
			recommendations.push({
				category: 'safety',
				priority: 'critical',
				action: 'Immediately ventilate area and check for CO sources',
				reason: 'Carbon monoxide is a dangerous gas'
			});
		}

		// Alert-based recommendations
		const criticalAlerts = alerts.filter(alert => alert.level === 'critical');
		if (criticalAlerts.length > 0) {
			recommendations.push({
				category: 'urgent',
				priority: 'critical',
				action: 'Immediate attention required for critical conditions',
				reason: `${criticalAlerts.length} critical alert(s) detected`
			});
		}

		return recommendations;
	}

	/**
	 * Enhanced metric health score calculation
	 * @param {string} metric - Metric name
	 * @param {number} value - Metric value
	 * @returns {number} Health score (0-100)
	 */
	getMetricHealthScore(metric, value) {
		// Updated health score thresholds based on WHO/EPA guidelines
		const healthThresholds = {
			pm25: { excellent: 5, good: 12, moderate: 35, poor: 55, hazardous: 150 },
			pm10: { excellent: 15, good: 25, moderate: 50, poor: 90, hazardous: 180 },
			co2: { excellent: 400, good: 600, moderate: 1000, poor: 2000, hazardous: 5000 },
			co: { excellent: 0.5, good: 2, moderate: 9, poor: 15, hazardous: 30 },
			no2: { excellent: 25, good: 50, moderate: 100, poor: 200, hazardous: 400 },
			o3: { excellent: 60, good: 100, moderate: 120, poor: 200, hazardous: 300 },
			voc: { excellent: 65, good: 150, moderate: 220, poor: 660, hazardous: 2200 }
		};

		const threshold = healthThresholds[metric];
		if (!threshold) return 75; // Default for unknown metrics

		if (value <= threshold.excellent) return 100;
		if (value <= threshold.good) return 85;
		if (value <= threshold.moderate) return 65;
		if (value <= threshold.poor) return 35;
		if (value <= threshold.hazardous) return 15;
		return 5;
	}

	/**
	 * Get health category from score
	 * @param {number} score - Health score
	 * @returns {string} Health category
	 */
	getHealthCategory(score) {
		if (score >= 85) return 'Excellent';
		if (score >= 65) return 'Good';
		if (score >= 50) return 'Moderate';
		if (score >= 35) return 'Poor';
		return 'Hazardous';
	}

	/**
	 * Get primary health concerns
	 * @param {Object} measurements - Current measurements
	 * @returns {Array} Primary concerns
	 */
	getPrimaryConcerns(measurements) {
		const concerns = [];

		if (measurements.pm25 > 35) concerns.push('High PM2.5 - respiratory health risk');
		if (measurements.pm10 > 50) concerns.push('High PM10 - air quality degraded');
		if (measurements.co2 > 1000) concerns.push('Elevated CO2 - poor ventilation');
		if (measurements.co > 9) concerns.push('Carbon monoxide detected - immediate danger');
		if (measurements.no2 > 100) concerns.push('High NO2 - respiratory irritant');
		if (measurements.voc > 220) concerns.push('High VOC - chemical exposure risk');
		if (measurements.o3 > 120) concerns.push('High ozone - respiratory effects');

		return concerns;
	}

	/**
	 * Get health-based recommendations
	 * @param {number} healthIndex - Overall health index
	 * @param {Object} measurements - Current measurements
	 * @returns {Array} Health recommendations
	 */
	getHealthRecommendations(healthIndex, measurements) {
		const recommendations = [];

		if (healthIndex < 35) {
			recommendations.push('Avoid outdoor activities and ensure good indoor air filtration');
			recommendations.push('Consider wearing N95 masks if exposure is unavoidable');
		} else if (healthIndex < 65) {
			recommendations.push('Limit prolonged outdoor exposure, especially for sensitive individuals');
			recommendations.push('Ensure adequate ventilation in indoor spaces');
		}

		return recommendations;
	}

	/**
	 * Get immediate actions based on risk level
	 * @param {string} riskLevel - Overall risk level
	 * @param {Array} riskFactors - Individual risk factors
	 * @returns {Array} Immediate actions
	 */
	getImmediateActions(riskLevel, riskFactors) {
		const actions = [];

		if (riskLevel === 'critical') {
			actions.push('EVACUATE AREA IMMEDIATELY if safe to do so');
			actions.push('Contact emergency services if life-threatening conditions exist');
		} else if (riskLevel === 'high') {
			actions.push('Minimize exposure and ensure adequate ventilation');
			actions.push('Consider relocating to safer area');
		} else if (riskLevel === 'moderate') {
			actions.push('Monitor conditions closely and be prepared to take action');
			actions.push('Ensure sensitive individuals are protected');
		}

		// Specific actions based on risk factors
		const criticalFactors = riskFactors.filter(f => f.riskLevel === 'critical');
		criticalFactors.forEach(factor => {
			if (factor.metric === 'co') {
				actions.push('CHECK FOR CARBON MONOXIDE SOURCES - gas appliances, blocked vents');
			} else if (factor.metric === 'pm25' || factor.metric === 'pm10') {
				actions.push('Activate air purification systems immediately');
			}
		});

		return actions;
	}

	/**
	 * Update device statistics
	 * @param {string} deviceId - Device identifier
	 * @param {Object} measurements - Current measurements
	 * @param {Object} dataQuality - Data quality assessment
	 */
	updateDeviceStats(deviceId, measurements, dataQuality) {
		const stats = this.deviceStats.get(deviceId);

		stats.totalReadings++;
		stats.lastSeen = new Date();

		// Update average quality (exponential moving average)
		const alpha = 0.1; // Smoothing factor
		stats.averageQuality = stats.averageQuality * (1 - alpha) + dataQuality.overallScore * alpha;

		// Update anomaly count from stored anomalies
		const deviceAnomalies = this.anomalies.get(deviceId);
		stats.anomalyCount = deviceAnomalies.length;
	}

	/**
	 * Update performance statistics
	 * @param {number} processingTime - Time taken for processing
	 */
	updatePerformanceStats(processingTime) {
		this.stats.lastProcessingTime = Date.now();
		this.stats.processingTimes.push(processingTime);

		// Keep only recent processing times (last 100)
		if (this.stats.processingTimes.length > 100) {
			this.stats.processingTimes.shift();
		}

		// Calculate average processing time
		this.stats.averageProcessingTime =
			this.stats.processingTimes.reduce((a, b) => a + b, 0) / this.stats.processingTimes.length;
	}

	/**
	 * Get comprehensive statistics
	 * @returns {Object} Processing statistics
	 */
	getStats() {
		return {
			...this.stats,
			deviceCount: this.deviceStats.size,
			activeDevices: Array.from(this.deviceStats.entries()).filter(
				([_, stats]) => Date.now() - stats.lastSeen.getTime() < 300000 // 5 minutes
			).length,
			averageDataQuality: this.getAverageDataQuality(),
			totalAnomalies: Array.from(this.anomalies.values()).reduce(
				(total, anomalies) => total + anomalies.length, 0
			)
		};
	}

	/**
	 * Get average data quality across all devices
	 * @returns {number} Average data quality score
	 */
	getAverageDataQuality() {
		const stats = Array.from(this.deviceStats.values());
		if (stats.length === 0) return 0;

		const totalQuality = stats.reduce((sum, stat) => sum + stat.averageQuality, 0);
		return Math.round((totalQuality / stats.length) * 100) / 100;
	}

	/**
	 * Get device processing summary
	 * @param {string} deviceId - Device identifier (optional)
	 * @returns {Object} Device summary or all devices
	 */
	getDeviceSummary(deviceId = null) {
		if (deviceId) {
			const stats = this.deviceStats.get(deviceId);
			const anomalies = this.anomalies.get(deviceId);
			const predictions = this.predictions.get(deviceId);

			return stats ? {
				...stats,
				recentAnomalies: anomalies?.length || 0,
				hasPredictions: predictions ? Object.keys(predictions).length > 0 : false
			} : null;
		}

		// Return summary for all devices
		const summary = {};
		this.deviceStats.forEach((stats, id) => {
			summary[id] = this.getDeviceSummary(id);
		});

		return summary;
	}

	/**
	 * Clear historical data for device
	 * @param {string} deviceId - Device identifier
	 */
	clearDeviceData(deviceId) {
		this.movingAverages.delete(deviceId);
		this.deviceStats.delete(deviceId);
		this.alertHistory.delete(deviceId);
		this.dataQuality.delete(deviceId);
		this.anomalies.delete(deviceId);
		this.predictions.delete(deviceId);
		this.lastAlerts.delete(deviceId);

		this.logger.info('🗑️ Cleared historical data for device', { deviceId });
	}

	/**
	 * Reset all statistics and historical data
	 */
	resetAll() {
		this.movingAverages.clear();
		this.deviceStats.clear();
		this.alertHistory.clear();
		this.dataQuality.clear();
		this.anomalies.clear();
		this.predictions.clear();
		this.lastAlerts.clear();

		this.stats = {
			totalProcessed: 0,
			validationErrors: 0,
			anomaliesDetected: 0,
			alertsGenerated: 0,
			averageProcessingTime: 0,
			lastProcessingTime: null,
			processingTimes: []
		};

		this.logger.info('🔄 Reset all processor data and statistics');
	}
}
