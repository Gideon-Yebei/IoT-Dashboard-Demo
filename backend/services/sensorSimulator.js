/**
 * Enhanced IoT Sensor Simulator
 *
 * Simulates realistic IoT sensor data for development and testing purposes.
 * Provides comprehensive device simulation including various sensor types,
 * realistic data patterns, and device status management.
 *
 * Features:
 * - Multiple sensor types (air quality, temperature, gas, noise, water)
 * - Realistic data generation with time-based variations
 * - Device status simulation (online/offline, battery levels)
 * - Location-specific environmental variations
 * - AQI calculation based on multiple pollutants
 * - Device failure and recovery simulation
 * - Configurable data generation patterns
 *
 * @author IoT Dashboard Team
 * @version 2.0.0
 */

import { EventEmitter } from 'events';

export class SensorSimulator extends EventEmitter {
	/**
	 * Initialize the sensor simulator
	 * @param {Object} options - Configuration options
	 */
	constructor(options = {}) {
		super();

		// Configuration with defaults
		this.config = {
			dataInterval: options.config?.dataInterval || 3000,
			statusCheckInterval: options.config?.statusCheckInterval || 30000,
			simulateFailures: options.config?.simulateFailures !== false,
			enableRealisticPatterns: options.config?.enableRealisticPatterns !== false,
			maxDevices: options.config?.maxDevices || 20,
			...options.config
		};

		// Logger instance
		this.logger = options.logger || console;

		// Device definitions with enhanced metadata
		this.devices = [
			{
				id: 'AIR_001',
				name: 'Office Air Monitor',
				location: {
					name: 'Main Office',
					coordinates: { lat: 40.7128, lng: -74.0060 }, // New York City
					altitude: 10,
					indoor: true
				},
				type: 'air_quality',
				manufacturer: 'NodeWave',
				model: 'AQM-2024',
				firmware: '2.1.4',
				installDate: '2024-01-15',
				calibrationDate: '2024-01-15',
				maintenanceSchedule: 'monthly'
			},
			{
				id: 'AIR_002',
				name: 'Factory Floor Monitor',
				location: {
					name: 'Factory Floor A',
					coordinates: { lat: 40.7580, lng: -73.9855 }, // Times Square area
					altitude: 8,
					indoor: true
				},
				type: 'air_quality',
				manufacturer: 'NodeWave',
				model: 'AQM-2024-Industrial',
				firmware: '2.1.4',
				installDate: '2024-01-10',
				calibrationDate: '2024-01-10',
				maintenanceSchedule: 'weekly'
			},
			{
				id: 'AIR_003',
				name: 'Warehouse Monitor',
				location: {
					name: 'Storage Warehouse',
					coordinates: { lat: 40.6782, lng: -73.9442 }, // Brooklyn
					altitude: 5,
					indoor: true
				},
				type: 'air_quality',
				manufacturer: 'NodeWave',
				model: 'AQM-2024',
				firmware: '2.1.3',
				installDate: '2024-01-08',
				calibrationDate: '2024-01-08',
				maintenanceSchedule: 'monthly'
			},
			{
				id: 'AIR_004',
				name: 'Outdoor Monitor',
				location: {
					name: 'Outdoor Parking',
					coordinates: { lat: 40.7505, lng: -73.9934 }, // Near Penn Station
					altitude: 12,
					indoor: false
				},
				type: 'air_quality',
				manufacturer: 'NodeWave',
				model: 'AQM-2024-Outdoor',
				firmware: '2.1.4',
				installDate: '2024-01-12',
				calibrationDate: '2024-01-12',
				maintenanceSchedule: 'monthly'
			},
			{
				id: 'TEMP_001',
				name: 'Server Room Temp Sensor',
				location: {
					name: 'Data Center Room 3B',
					coordinates: { lat: 37.7749, lng: -122.4194 }, // San Francisco
					altitude: 15,
					indoor: true
				},
				type: 'temperature',
				manufacturer: 'NodeWave',
				model: 'THS-2024',
				firmware: '1.8.2',
				installDate: '2023-12-20',
				calibrationDate: '2024-01-01',
				maintenanceSchedule: 'quarterly'
			},
			{
				id: 'GAS_001',
				name: 'Gas Leak Detector',
				location: {
					name: 'Chemical Storage Unit',
					coordinates: { lat: 34.0522, lng: -118.2437 }, // Los Angeles
					altitude: 8,
					indoor: true
				},
				type: 'gas_sensor',
				manufacturer: 'NodeWave',
				model: 'GLD-2024',
				firmware: '3.0.1',
				installDate: '2024-01-05',
				calibrationDate: '2024-01-05',
				maintenanceSchedule: 'monthly'
			},
			{
				id: 'NOISE_001',
				name: 'Noise Level Sensor',
				location: {
					name: 'Conference Hall',
					coordinates: { lat: 51.5074, lng: -0.1278 }, // London
					altitude: 20,
					indoor: true
				},
				type: 'noise_monitor',
				manufacturer: 'NodeWave',
				model: 'NLM-2024',
				firmware: '1.5.0',
				installDate: '2023-12-15',
				calibrationDate: '2024-01-01',
				maintenanceSchedule: 'quarterly'
			},
			{
				id: 'WATER_001',
				name: 'Water Leakage Detector',
				location: {
					name: 'Basement Utility Room',
					coordinates: { lat: 48.8566, lng: 2.3522 }, // Paris
					altitude: -5,
					indoor: true
				},
				type: 'water_leak',
				manufacturer: 'NodeWave',
				model: 'WLD-2024',
				firmware: '1.2.3',
				installDate: '2023-11-20',
				calibrationDate: '2023-12-01',
				maintenanceSchedule: 'semi-annual'
			}
		];

		// Performance tracking (initialize before device states)
		this.stats = {
			totalDataGenerated: 0,
			devicesOnline: 0,
			devicesOffline: 0,
			lastStatUpdate: Date.now()
		};

		// Device runtime state
		this.deviceStates = new Map();
		this.initializeDeviceStates();

		// Simulation control
		this.intervals = [];
		this.isRunning = false;
		this.startTime = null;

		this.logger.info('🎯 Sensor simulator initialized', {
			deviceCount: this.devices.length,
			config: this.config
		});
	}

	/**
	 * Initialize device runtime states
	 */
	initializeDeviceStates() {
		this.devices.forEach(device => {
			this.deviceStates.set(device.id, {
				isOnline: true,
				batteryLevel: 80 + Math.random() * 20, // 80-100%
				lastDataTime: null,
				failureCount: 0,
				dataHistory: [],
				lastMaintenanceDate: new Date(device.calibrationDate),
				nextMaintenanceDate: this.calculateNextMaintenance(device),
				operationalHours: Math.floor(Math.random() * 1000),
				temperatureDrift: (Math.random() - 0.5) * 2, // ±1°C drift
				humidityDrift: (Math.random() - 0.5) * 5, // ±2.5% drift
				sensorAge: this.calculateSensorAge(device.installDate)
			});
		});

		this.updateDeviceStats();
	}

	/**
	 * Calculate next maintenance date based on schedule
	 * @param {Object} device - Device object
	 * @returns {Date} Next maintenance date
	 */
	calculateNextMaintenance(device) {
		const lastMaintenance = new Date(device.calibrationDate);
		const schedule = device.maintenanceSchedule;

		switch (schedule) {
			case 'weekly':
				return new Date(lastMaintenance.getTime() + 7 * 24 * 60 * 60 * 1000);
			case 'monthly':
				return new Date(lastMaintenance.getTime() + 30 * 24 * 60 * 60 * 1000);
			case 'quarterly':
				return new Date(lastMaintenance.getTime() + 90 * 24 * 60 * 60 * 1000);
			case 'semi-annual':
				return new Date(lastMaintenance.getTime() + 180 * 24 * 60 * 60 * 1000);
			default:
				return new Date(lastMaintenance.getTime() + 30 * 24 * 60 * 60 * 1000);
		}
	}

	/**
	 * Calculate sensor age in days
	 * @param {string} installDate - Installation date string
	 * @returns {number} Age in days
	 */
	calculateSensorAge(installDate) {
		const install = new Date(installDate);
		const now = new Date();
		return Math.floor((now - install) / (24 * 60 * 60 * 1000));
	}

	/**
	 * Start sensor simulation
	 */
	start() {
		if (this.isRunning) {
			this.logger.warn('⚠️ Sensor simulation already running');
			return;
		}

		this.isRunning = true;
		this.startTime = new Date();

		this.logger.info('🎯 Starting sensor simulation...', {
			deviceCount: this.devices.length,
			dataInterval: this.config.dataInterval,
			simulateFailures: this.config.simulateFailures
		});

		// Start data generation for each device
		this.devices.forEach(device => {
			const interval = setInterval(() => {
				this.generateSensorData(device);
			}, this.config.dataInterval + Math.random() * 2000); // Add jitter

			this.intervals.push(interval);
		});

		// Start device status monitoring
		const statusInterval = setInterval(() => {
			this.simulateDeviceStatus();
		}, this.config.statusCheckInterval);

		this.intervals.push(statusInterval);

		// Start performance monitoring
		const statsInterval = setInterval(() => {
			this.updateDeviceStats();
			this.logPerformanceStats();
		}, 60000); // Every minute

		this.intervals.push(statsInterval);

		this.emit('started', {
			timestamp: this.startTime.toISOString(),
			deviceCount: this.devices.length
		});
	}

	/**
	 * Stop sensor simulation
	 */
	stop() {
		if (!this.isRunning) {
			this.logger.warn('⚠️ Sensor simulation not running');
			return;
		}

		this.isRunning = false;
		this.intervals.forEach(interval => clearInterval(interval));
		this.intervals = [];

		const stopTime = new Date();
		const runtime = stopTime - this.startTime;

		this.logger.info('🛑 Sensor simulation stopped', {
			runtime: `${Math.floor(runtime / 1000)}s`,
			totalDataGenerated: this.stats.totalDataGenerated,
			averageDataPerSecond: Math.round(this.stats.totalDataGenerated / (runtime / 1000))
		});

		this.emit('stopped', {
			timestamp: stopTime.toISOString(),
			runtime,
			stats: this.stats
		});
	}

	/**
	 * Generate realistic sensor data for a device
	 * @param {Object} device - Device configuration
	 */
	generateSensorData(device) {
		try {
			const deviceState = this.deviceStates.get(device.id);

			if (!deviceState) {
				this.logger.error('❌ Device state not found', { deviceId: device.id });
				return;
			}

			// Check if device is online
			if (!deviceState.isOnline) {
				this.logger.debug('📴 Device offline, skipping data generation', {
					deviceId: device.id
				});
				return;
			}

			const now = new Date();

			// Update operational hours
			if (deviceState.lastDataTime) {
				const timeDiff = now - deviceState.lastDataTime;
				deviceState.operationalHours += timeDiff / (1000 * 60 * 60);
			}
			deviceState.lastDataTime = now;

			// Generate base measurements
			const baseValues = this.getBaseValues(device, deviceState);

			// Apply realistic variations and sensor aging
			const measurements = this.applyRealisticVariations(baseValues, device, deviceState);

			// Create sensor data object
			const sensorData = {
				deviceId: device.id,
				deviceName: device.name,
				location: device.location,
				timestamp: now.toISOString(),
				status: deviceState.isOnline ? 'online' : 'offline',
				batteryLevel: Math.round(deviceState.batteryLevel),
				measurements,
				metadata: {
					sensorVersion: device.firmware,
					calibrationDate: device.calibrationDate,
					dataQuality: this.calculateDataQuality(deviceState),
					operationalHours: Math.round(deviceState.operationalHours),
					nextMaintenanceDate: deviceState.nextMaintenanceDate.toISOString(),
					sensorAge: deviceState.sensorAge,
					signalStrength: this.calculateSignalStrength(device, deviceState)
				},
				type: device.type
			};

			// Store in device history (limited size)
			deviceState.dataHistory.push({
				timestamp: now,
				measurements,
				dataQuality: sensorData.metadata.dataQuality
			});

			if (deviceState.dataHistory.length > 100) {
				deviceState.dataHistory = deviceState.dataHistory.slice(-100);
			}

			// Update statistics
			this.stats.totalDataGenerated++;

			// Emit the data
			this.emit('data', sensorData);

			this.logger.debug('📊 Sensor data generated', {
				deviceId: device.id,
				timestamp: sensorData.timestamp,
				batteryLevel: sensorData.batteryLevel,
				dataQuality: sensorData.metadata.dataQuality
			});

		} catch (error) {
			this.logger.error('❌ Failed to generate sensor data', {
				deviceId: device.id,
				error: error.message,
				stack: error.stack
			});

			this.emit('error', error);
		}
	}

	/**
	 * Get base sensor values for a device with location and time variations
	 * @param {Object} device - Device configuration
	 * @param {Object} deviceState - Current device state
	 * @returns {Object} Base sensor values
	 */
	getBaseValues(device, deviceState) {
		const time = new Date();
		const hour = time.getHours();
		const dayOfYear = Math.floor((time - new Date(time.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));

		// Seasonal variation (simplified)
		const seasonalFactor = Math.sin((dayOfYear / 365) * 2 * Math.PI);

		// Base environmental values with realistic ranges
		let baseValues = {
			pm25: 12 + Math.random() * 8,  // 12-20 µg/m³ baseline
			pm10: 20 + Math.random() * 15, // 20-35 µg/m³ baseline
			co2: 400 + Math.random() * 50, // 400-450 ppm baseline
			co: 0.1 + Math.random() * 0.4, // 0.1-0.5 ppm baseline
			no2: 15 + Math.random() * 10,  // 15-25 ppb baseline
			o3: 40 + Math.random() * 20,   // 40-60 ppb baseline
			so2: 2 + Math.random() * 3,    // 2-5 ppb baseline
			temperature: 20 + Math.random() * 5, // 20-25°C baseline
			humidity: 40 + Math.random() * 20,   // 40-60% baseline
			pressure: 1013.25 + Math.random() * 20, // 1013-1033 hPa
			voc: 30 + Math.random() * 40,  // 30-70 ppb baseline
			noise: 35 + Math.random() * 10, // 35-45 dB baseline (for noise sensors)
			waterLevel: 0 // For water leak sensors
		};

		// Apply location-specific variations
		switch (device.id) {
			case 'AIR_002': // Factory Floor - more polluted
				baseValues.pm25 += 15 + Math.random() * 10;
				baseValues.pm10 += 20 + Math.random() * 15;
				baseValues.co2 += 150 + Math.random() * 100;
				baseValues.co += 1.0 + Math.random() * 0.5;
				baseValues.no2 += 10 + Math.random() * 5;
				baseValues.voc += 80 + Math.random() * 40;
				baseValues.noise += 20 + Math.random() * 10;
				break;

			case 'AIR_004': // Outdoor - weather and traffic dependent
				// Apply seasonal temperature variation
				baseValues.temperature += seasonalFactor * 15;
				baseValues.humidity += seasonalFactor * 10;

				// Traffic patterns affect pollution
				if ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) {
					baseValues.pm25 += 8 + Math.random() * 5;
					baseValues.no2 += 15 + Math.random() * 10;
					baseValues.co += 0.5 + Math.random() * 0.3;
				}

				// Ozone is higher during sunny days
				if (hour > 10 && hour < 18) {
					baseValues.o3 += 20 + Math.random() * 15;
				}
				break;

			case 'TEMP_001': // Server Room - controlled environment
				baseValues.temperature = 18 + Math.random() * 4; // Cooler
				baseValues.humidity = 30 + Math.random() * 10;   // Drier
				baseValues.co2 += 50; // Slightly elevated due to equipment
				break;

			case 'GAS_001': // Chemical Storage - potential gas leaks
				if (Math.random() > 0.98) { // 2% chance of leak simulation
					baseValues.co += 5 + Math.random() * 3;
					baseValues.voc += 200 + Math.random() * 100;
				}
				break;

			case 'NOISE_001': // Conference Hall - variable noise
				if (hour >= 9 && hour <= 17) { // Business hours
					baseValues.noise += 15 + Math.random() * 20;
				} else {
					baseValues.noise = 25 + Math.random() * 5; // Quieter
				}
				break;

			case 'WATER_001': // Water Leak Detector
				if (Math.random() > 0.995) { // 0.5% chance of leak
					baseValues.waterLevel = 1 + Math.random() * 4;
				}
				break;
		}

		// Apply sensor aging effects
		const agingFactor = Math.min(1.0, deviceState.sensorAge / 365); // Age effect over 1 year
		baseValues.temperature += deviceState.temperatureDrift * agingFactor;
		baseValues.humidity += deviceState.humidityDrift * agingFactor;

		// Indoor/outdoor adjustments
		if (!device.location.indoor) {
			// Outdoor sensors have more variation
			Object.keys(baseValues).forEach(key => {
				if (key !== 'waterLevel') {
					baseValues[key] += (Math.random() - 0.5) * baseValues[key] * 0.1;
				}
			});
		}

		return baseValues;
	}

	/**
	 * Apply realistic variations and sensor characteristics to measurements
	 * @param {Object} baseValues - Base sensor values
	 * @param {Object} device - Device configuration
	 * @param {Object} deviceState - Current device state
	 * @returns {Object} Final measurements
	 */
	applyRealisticVariations(baseValues, device, deviceState) {
		const measurements = {};

		Object.entries(baseValues).forEach(([key, baseValue]) => {
			let value = baseValue;

			// Apply random variation (sensor noise)
			const noiseLevel = this.getSensorNoiseLevel(key, deviceState);
			value += (Math.random() - 0.5) * baseValue * noiseLevel;

			// Apply sensor-specific constraints and rounding
			value = this.applySensorConstraints(key, value);

			measurements[key] = value;
		});

		// Calculate derived values
		measurements.aqi = this.calculateAQI(
			measurements.pm25,
			measurements.pm10,
			measurements.o3,
			measurements.no2
		);

		// Add heat index for temperature sensors
		if (measurements.temperature && measurements.humidity) {
			measurements.heatIndex = this.calculateHeatIndex(
				measurements.temperature,
				measurements.humidity
			);
		}

		// Add dew point
		if (measurements.temperature && measurements.humidity) {
			measurements.dewPoint = this.calculateDewPoint(
				measurements.temperature,
				measurements.humidity
			);
		}

		return measurements;
	}

	/**
	 * Get sensor noise level based on sensor age and quality
	 * @param {string} sensorType - Type of sensor
	 * @param {Object} deviceState - Device state
	 * @returns {number} Noise level factor
	 */
	getSensorNoiseLevel(sensorType, deviceState) {
		let baseNoise = {
			pm25: 0.05,
			pm10: 0.05,
			co2: 0.02,
			co: 0.1,
			no2: 0.1,
			o3: 0.08,
			so2: 0.15,
			temperature: 0.02,
			humidity: 0.03,
			pressure: 0.001,
			voc: 0.1,
			noise: 0.05,
			waterLevel: 0.1
		}[sensorType] || 0.05;

		// Increase noise with sensor age and operational hours
		const agingFactor = 1 + (deviceState.sensorAge / 365) * 0.5; // 50% increase over 1 year
		const operationalFactor = 1 + (deviceState.operationalHours / 8760) * 0.3; // 30% increase per year of operation

		return baseNoise * agingFactor * operationalFactor;
	}

	/**
	 * Apply sensor-specific constraints and rounding
	 * @param {string} sensorType - Type of sensor
	 * @param {number} value - Raw value
	 * @returns {number} Constrained and rounded value
	 */
	applySensorConstraints(sensorType, value) {
		const constraints = {
			pm25: { min: 0, max: 500, decimals: 1 },
			pm10: { min: 0, max: 600, decimals: 1 },
			co2: { min: 300, max: 5000, decimals: 0 },
			co: { min: 0, max: 50, decimals: 2 },
			no2: { min: 0, max: 200, decimals: 1 },
			o3: { min: 0, max: 300, decimals: 1 },
			so2: { min: 0, max: 100, decimals: 1 },
			temperature: { min: -40, max: 60, decimals: 1 },
			humidity: { min: 0, max: 100, decimals: 1 },
			pressure: { min: 950, max: 1050, decimals: 2 },
			voc: { min: 0, max: 2000, decimals: 0 },
			noise: { min: 0, max: 140, decimals: 1 },
			waterLevel: { min: 0, max: 10, decimals: 2 }
		};

		const constraint = constraints[sensorType];
		if (!constraint) return Math.round(value * 100) / 100;

		// Apply min/max constraints
		value = Math.max(constraint.min, Math.min(constraint.max, value));

		// Apply decimal rounding
		const multiplier = Math.pow(10, constraint.decimals);
		return Math.round(value * multiplier) / multiplier;
	}

	/**
	 * Calculate Air Quality Index based on multiple pollutants
	 * @param {number} pm25 - PM2.5 concentration
	 * @param {number} pm10 - PM10 concentration
	 * @param {number} o3 - Ozone concentration
	 * @param {number} no2 - NO2 concentration
	 * @returns {number} AQI value
	 */
	calculateAQI(pm25, pm10, o3, no2) {
		// AQI breakpoints for PM2.5 (primary pollutant)
		const pm25Breakpoints = [
			{ low: 0, high: 12, aqiLow: 0, aqiHigh: 50 },
			{ low: 12.1, high: 35.4, aqiLow: 51, aqiHigh: 100 },
			{ low: 35.5, high: 55.4, aqiLow: 101, aqiHigh: 150 },
			{ low: 55.5, high: 150.4, aqiLow: 151, aqiHigh: 200 },
			{ low: 150.5, high: 250.4, aqiLow: 201, aqiHigh: 300 },
			{ low: 250.5, high: 500.4, aqiLow: 301, aqiHigh: 500 }
		];

		// Find appropriate breakpoint for PM2.5
		let breakpoint = pm25Breakpoints.find(bp => pm25 >= bp.low && pm25 <= bp.high);
		if (!breakpoint) {
			// If outside range, use the highest breakpoint
			breakpoint = pm25Breakpoints[pm25Breakpoints.length - 1];
		}

		// Calculate AQI using linear interpolation
		const aqi = ((breakpoint.aqiHigh - breakpoint.aqiLow) / (breakpoint.high - breakpoint.low)) *
			(pm25 - breakpoint.low) + breakpoint.aqiLow;

		return Math.round(Math.max(0, Math.min(500, aqi)));
	}

	/**
	 * Calculate heat index from temperature and humidity
	 * @param {number} temperature - Temperature in Celsius
	 * @param {number} humidity - Relative humidity percentage
	 * @returns {number} Heat index in Celsius
	 */
	calculateHeatIndex(temperature, humidity) {
		// Convert to Fahrenheit for calculation
		const tempF = (temperature * 9 / 5) + 32;
		const rh = humidity;

		// Simplified heat index calculation
		let heatIndexF = tempF;

		if (tempF >= 80) {
			heatIndexF = -42.379 +
				2.04901523 * tempF +
				10.14333127 * rh -
				0.22475541 * tempF * rh -
				0.00683783 * tempF * tempF -
				0.05481717 * rh * rh +
				0.00122874 * tempF * tempF * rh +
				0.00085282 * tempF * rh * rh -
				0.00000199 * tempF * tempF * rh * rh;
		}

		// Convert back to Celsius
		return Math.round(((heatIndexF - 32) * 5 / 9) * 10) / 10;
	}

	/**
	 * Calculate dew point from temperature and humidity
	 * @param {number} temperature - Temperature in Celsius
	 * @param {number} humidity - Relative humidity percentage
	 * @returns {number} Dew point in Celsius
	 */
	calculateDewPoint(temperature, humidity) {
		const a = 17.27;
		const b = 237.7;

		const alpha = ((a * temperature) / (b + temperature)) + Math.log(humidity / 100);
		const dewPoint = (b * alpha) / (a - alpha);

		return Math.round(dewPoint * 10) / 10;
	}

	/**
	 * Calculate data quality based on sensor condition and operation
	 * @param {Object} deviceState - Device state
	 * @returns {string} Data quality indicator
	 */
	calculateDataQuality(deviceState) {
		let qualityScore = 100;

		// Reduce quality based on sensor age
		qualityScore -= Math.min(20, deviceState.sensorAge / 365 * 20);

		// Reduce quality based on operational hours
		qualityScore -= Math.min(15, deviceState.operationalHours / 8760 * 15);

		// Reduce quality based on battery level
		if (deviceState.batteryLevel < 20) {
			qualityScore -= 30;
		} else if (deviceState.batteryLevel < 50) {
			qualityScore -= 15;
		}

		// Check maintenance status
		if (new Date() > deviceState.nextMaintenanceDate) {
			qualityScore -= 25;
		}

		// Reduce quality based on failure count
		qualityScore -= Math.min(20, deviceState.failureCount * 5);

		// Determine quality category
		if (qualityScore >= 85) return 'excellent';
		if (qualityScore >= 70) return 'good';
		if (qualityScore >= 50) return 'fair';
		if (qualityScore >= 30) return 'poor';
		return 'critical';
	}

	/**
	 * Calculate signal strength based on various factors
	 * @param {Object} device - Device configuration
	 * @param {Object} deviceState - Device state
	 * @returns {number} Signal strength percentage
	 */
	calculateSignalStrength(device, deviceState) {
		let signalStrength = 80 + Math.random() * 20; // Base 80-100%

		// Reduce signal based on battery level
		if (deviceState.batteryLevel < 20) {
			signalStrength -= 30;
		} else if (deviceState.batteryLevel < 50) {
			signalStrength -= 15;
		}

		// Indoor devices generally have better signal
		if (device.location.indoor) {
			signalStrength += 5;
		} else {
			// Weather effects for outdoor devices
			signalStrength -= Math.random() * 10;
		}

		// Altitude effects (higher altitude = potentially weaker signal)
		const altitudeEffect = Math.abs(device.location.altitude) / 100;
		signalStrength -= Math.min(15, altitudeEffect);

		return Math.round(Math.max(10, Math.min(100, signalStrength)));
	}

	/**
	 * Simulate device status changes (online/offline, battery drain)
	 */
	simulateDeviceStatus() {
		this.devices.forEach(device => {
			const deviceState = this.deviceStates.get(device.id);
			if (!deviceState) return;

			// Battery drain simulation
			const batteryDrainRate = 0.1 + Math.random() * 0.1; // 0.1-0.2% per check
			deviceState.batteryLevel = Math.max(0, deviceState.batteryLevel - batteryDrainRate);

			// Device failure simulation (if enabled)
			if (this.config.simulateFailures) {
				// Higher chance of failure with low battery or old sensors
				let failureChance = 0.001; // 0.1% base chance

				if (deviceState.batteryLevel < 10) failureChance += 0.05;
				if (deviceState.sensorAge > 365) failureChance += 0.01;
				if (new Date() > deviceState.nextMaintenanceDate) failureChance += 0.02;

				if (Math.random() < failureChance) {
					deviceState.isOnline = false;
					deviceState.failureCount++;

					this.logger.warn('📡 Device simulated failure', {
						deviceId: device.id,
						deviceName: device.name,
						batteryLevel: Math.round(deviceState.batteryLevel),
						failureCount: deviceState.failureCount,
						reason: deviceState.batteryLevel < 10 ? 'low_battery' :
							deviceState.sensorAge > 365 ? 'sensor_aging' : 'random_failure'
					});
				}
			}

			// Device recovery simulation
			if (!deviceState.isOnline && Math.random() < 0.1) { // 10% chance of recovery
				deviceState.isOnline = true;

				this.logger.info('📡 Device recovered', {
					deviceId: device.id,
					deviceName: device.name,
					batteryLevel: Math.round(deviceState.batteryLevel)
				});
			}

			// Battery replacement simulation (when very low)
			if (deviceState.batteryLevel < 5 && Math.random() < 0.2) {
				deviceState.batteryLevel = 90 + Math.random() * 10;
				deviceState.isOnline = true;

				this.logger.info('🔋 Device battery replaced', {
					deviceId: device.id,
					newBatteryLevel: Math.round(deviceState.batteryLevel)
				});
			}
		});

		this.updateDeviceStats();
	}

	/**
	 * Update device statistics
	 */
	updateDeviceStats() {
		let online = 0;
		let offline = 0;

		this.deviceStates.forEach(state => {
			if (state.isOnline) {
				online++;
			} else {
				offline++;
			}
		});

		this.stats.devicesOnline = online;
		this.stats.devicesOffline = offline;
		this.stats.lastStatUpdate = Date.now();
	}

	/**
	 * Log performance statistics
	 */
	logPerformanceStats() {
		const runtime = this.isRunning ? Date.now() - this.startTime : 0;
		const dataPerSecond = runtime > 0 ? this.stats.totalDataGenerated / (runtime / 1000) : 0;

		this.logger.info('📊 Sensor simulation stats', {
			runtime: `${Math.floor(runtime / 1000)}s`,
			totalDataGenerated: this.stats.totalDataGenerated,
			dataPerSecond: Math.round(dataPerSecond * 100) / 100,
			devicesOnline: this.stats.devicesOnline,
			devicesOffline: this.stats.devicesOffline,
			averageBatteryLevel: this.getAverageBatteryLevel()
		});
	}

	/**
	 * Get average battery level across all devices
	 * @returns {number} Average battery level
	 */
	getAverageBatteryLevel() {
		let totalBattery = 0;
		let deviceCount = 0;

		this.deviceStates.forEach(state => {
			totalBattery += state.batteryLevel;
			deviceCount++;
		});

		return deviceCount > 0 ? Math.round(totalBattery / deviceCount) : 0;
	}

	/**
	 * Get device statistics
	 * @returns {Object} Device statistics
	 */
	getStats() {
		return {
			...this.stats,
			runtime: this.isRunning ? Date.now() - this.startTime : 0,
			averageBatteryLevel: this.getAverageBatteryLevel(),
			isRunning: this.isRunning,
			deviceCount: this.devices.length
		};
	}

	/**
	 * Get device state information
	 * @param {string} deviceId - Device ID (optional)
	 * @returns {Object} Device state or all device states
	 */
	getDeviceState(deviceId = null) {
		if (deviceId) {
			const state = this.deviceStates.get(deviceId);
			const device = this.devices.find(d => d.id === deviceId);

			if (state && device) {
				return {
					device,
					state: {
						...state,
						lastDataTime: state.lastDataTime?.toISOString(),
						nextMaintenanceDate: state.nextMaintenanceDate.toISOString()
					}
				};
			}
			return null;
		}

		// Return all device states
		const allStates = {};
		this.devices.forEach(device => {
			const state = this.deviceStates.get(device.id);
			if (state) {
				allStates[device.id] = {
					device,
					state: {
						...state,
						lastDataTime: state.lastDataTime?.toISOString(),
						nextMaintenanceDate: state.nextMaintenanceDate.toISOString()
					}
				};
			}
		});

		return allStates;
	}
}
