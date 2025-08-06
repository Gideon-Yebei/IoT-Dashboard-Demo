import { EventEmitter } from 'events';

export class SensorSimulator extends EventEmitter {
	constructor() {
		super();
		this.devices = [
	{
		id: 'AIR_001',
		name: 'Office Air Monitor',
		location: {
			name: 'Main Office',
			coordinates: { lat: 40.7128, lng: -74.0060 } // New York City
		},
		type: 'air_quality'
	},
	{
		id: 'AIR_002',
		name: 'Factory Floor Monitor',
		location: {
			name: 'Factory Floor A',
			coordinates: { lat: 40.7580, lng: -73.9855 } // Times Square area
		},
		type: 'air_quality'
	},
	{
		id: 'AIR_003',
		name: 'Warehouse Monitor',
		location: {
			name: 'Storage Warehouse',
			coordinates: { lat: 40.6782, lng: -73.9442 } // Brooklyn
		},
		type: 'air_quality'
	},
	{
		id: 'AIR_004',
		name: 'Outdoor Monitor',
		location: {
			name: 'Outdoor Parking',
			coordinates: { lat: 40.7505, lng: -73.9934 } // Near Penn Station
		},
		type: 'air_quality'
	},
	{
		id: 'TEMP_001',
		name: 'Server Room Temp Sensor',
		location: {
			name: 'Data Center Room 3B',
			coordinates: { lat: 37.7749, lng: -122.4194 } // San Francisco
		},
		type: 'temperature'
	},
	{
		id: 'GAS_001',
		name: 'Gas Leak Detector',
		location: {
			name: 'Chemical Storage Unit',
			coordinates: { lat: 34.0522, lng: -118.2437 } // Los Angeles
		},
		type: 'gas_sensor'
	},
	{
		id: 'NOISE_001',
		name: 'Noise Level Sensor',
		location: {
			name: 'Conference Hall',
			coordinates: { lat: 51.5074, lng: -0.1278 } // London
		},
		type: 'noise_monitor'
	},
	{
		id: 'WATER_001',
		name: 'Water Leakage Detector',
		location: {
			name: 'Basement Utility Room',
			coordinates: { lat: 48.8566, lng: 2.3522 } // Paris
		},
		type: 'water_leak'
	}
];

		this.intervals = [];
		this.isRunning = false;
	}

	start() {
		if (this.isRunning) return;

		this.isRunning = true;
		console.log('🎯 Starting sensor simulation...');

		this.devices.forEach(device => {
			const interval = setInterval(() => {
				this.generateSensorData(device);
			}, 2000 + Math.random() * 3000); // Random interval between 2-5 seconds

			this.intervals.push(interval);
		});

		// Simulate some devices going offline occasionally
		setInterval(() => {
			this.simulateDeviceStatus();
		}, 30000); // Check every 30 seconds
	}

	stop() {
		this.isRunning = false;
		this.intervals.forEach(interval => clearInterval(interval));
		this.intervals = [];
		console.log('🛑 Sensor simulation stopped');
	}

	generateSensorData(device) {
		const now = new Date();
		const isOnline = Math.random() > 0.05; // 95% uptime

		if (!isOnline && Math.random() > 0.8) {
			// Occasionally simulate offline devices
			return;
		}

		// Base values with realistic variations
		const baseValues = this.getBaseValues(device);

		const sensorData = {
			deviceId: device.id,
			deviceName: device.name,
			location: device.location,
			timestamp: now.toISOString(),
			status: isOnline ? 'online' : 'offline',
			batteryLevel: Math.max(20, Math.min(100, 80 + (Math.random() - 0.5) * 40)),

			// Air Quality Measurements
			measurements: {
				// Particulate Matter
				pm25: this.addVariation(baseValues.pm25, 0.2), // PM2.5 (µg/m³)
				pm10: this.addVariation(baseValues.pm10, 0.2), // PM10 (µg/m³)

				// Gases
				co2: this.addVariation(baseValues.co2, 0.1),   // CO2 (ppm)
				co: this.addVariation(baseValues.co, 0.3),     // CO (ppm)
				no2: this.addVariation(baseValues.no2, 0.3),   // NO2 (ppb)
				o3: this.addVariation(baseValues.o3, 0.2),     // O3 (ppb)
				so2: this.addVariation(baseValues.so2, 0.4),   // SO2 (ppb)

				// Environmental
				temperature: this.addVariation(baseValues.temperature, 0.1), // °C
				humidity: this.addVariation(baseValues.humidity, 0.15),      // %
				pressure: this.addVariation(baseValues.pressure, 0.02),     // hPa

				// Volatile Organic Compounds
				voc: this.addVariation(baseValues.voc, 0.3),   // ppb

				// Air Quality Index
				aqi: this.calculateAQI(baseValues.pm25, baseValues.pm10, baseValues.o3, baseValues.no2)
			},

			metadata: {
				sensorVersion: '2.1.4',
				calibrationDate: '2024-01-15',
				dataQuality: Math.random() > 0.1 ? 'good' : 'fair'
			}
		};

		this.emit('data', sensorData);
	}

	getBaseValues(device) {
		const time = new Date();
		const hour = time.getHours();

		// Different base values based on location and time
		let baseValues = {
			pm25: 15,
			pm10: 25,
			co2: 400,
			co: 0.5,
			no2: 20,
			o3: 50,
			so2: 5,
			temperature: 22,
			humidity: 45,
			pressure: 1013.25,
			voc: 50
		};

		// Location-based variations
		switch (device.id) {
			case 'AIR_002': // Factory Floor - more polluted
				baseValues.pm25 += 20;
				baseValues.pm10 += 30;
				baseValues.co2 += 200;
				baseValues.co += 1.5;
				baseValues.voc += 100;
				break;
			case 'AIR_004': // Outdoor - weather dependent
				baseValues.temperature += (Math.sin(hour / 24 * Math.PI * 2) * 8);
				baseValues.humidity += (Math.sin((hour + 6) / 24 * Math.PI * 2) * 20);
				baseValues.o3 += hour > 10 && hour < 18 ? 20 : -10; // Higher O3 during day
				break;
		}

		// Time-based variations (rush hour effects)
		if ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) {
			baseValues.co2 += 100;
			baseValues.no2 += 15;
			baseValues.co += 0.3;
		}

		return baseValues;
	}

	addVariation(baseValue, variationPercent) {
		const variation = baseValue * variationPercent * (Math.random() - 0.5) * 2;
		return Math.max(0, baseValue + variation);
	}

	calculateAQI(pm25, _pm10, _o3, _no2) {
		// Simplified AQI calculation based on PM2.5 (most critical for health)
		if (pm25 <= 12) return Math.floor(Math.random() * 50); // Good (0-50)
		if (pm25 <= 35.4) return Math.floor(51 + Math.random() * 49); // Moderate (51-100)
		if (pm25 <= 55.4) return Math.floor(101 + Math.random() * 49); // Unhealthy for Sensitive (101-150)
		if (pm25 <= 150.4) return Math.floor(151 + Math.random() * 49); // Unhealthy (151-200)
		if (pm25 <= 250.4) return Math.floor(201 + Math.random() * 99); // Very Unhealthy (201-300)
		return Math.floor(301 + Math.random() * 199); // Hazardous (301-500)
	}

	simulateDeviceStatus() {
		// Randomly make a device go offline/online
		if (Math.random() > 0.9) {
			const device = this.devices[Math.floor(Math.random() * this.devices.length)];
			console.log(`📡 Simulating connection issue for device ${device.id}`);
		}
	}
}
