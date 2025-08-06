export class DataProcessor {
	constructor() {
		this.movingAverages = new Map();
		this.windowSize = 10; // Keep last 10 readings for moving average
	}

	process(rawData) {
		const deviceId = rawData.deviceId;

		// Initialize moving average arrays if not exists
		if (!this.movingAverages.has(deviceId)) {
			this.movingAverages.set(deviceId, {
				pm25: [],
				pm10: [],
				co2: [],
				temperature: [],
				humidity: []
			});
		}

		const averages = this.movingAverages.get(deviceId);

		// Process measurements with smoothing and validation
		const processedMeasurements = {};

		Object.entries(rawData.measurements).forEach(([key, value]) => {
			// Validate and clamp values
			const validatedValue = this.validateMeasurement(key, value);
			processedMeasurements[key] = validatedValue;

			// Update moving averages for key metrics
			if (averages[key] !== undefined) {
				averages[key].push(validatedValue);
				if (averages[key].length > this.windowSize) {
					averages[key].shift();
				}
			}
		});

		// Calculate trends and add analytics
		const analytics = this.calculateAnalytics(processedMeasurements, averages);

		return {
			...rawData,
			measurements: processedMeasurements,
			analytics,
			processedAt: new Date().toISOString()
		};
	}

	validateMeasurement(type, value) {
		const limits = {
			pm25: { min: 0, max: 500 },
			pm10: { min: 0, max: 600 },
			co2: { min: 300, max: 5000 },
			co: { min: 0, max: 50 },
			no2: { min: 0, max: 200 },
			o3: { min: 0, max: 300 },
			so2: { min: 0, max: 100 },
			temperature: { min: -40, max: 60 },
			humidity: { min: 0, max: 100 },
			pressure: { min: 950, max: 1050 },
			voc: { min: 0, max: 1000 },
			aqi: { min: 0, max: 500 }
		};

		const limit = limits[type];
		if (!limit) return value;

		return Math.max(limit.min, Math.min(limit.max, value));
	}

	calculateAnalytics(current, historical) {
		const analytics = {
			trends: {},
			alerts: [],
			healthIndex: this.calculateHealthIndex(current),
			recommendations: this.generateRecommendations(current)
		};

		// Calculate trends for key metrics
		['pm25', 'pm10', 'co2', 'temperature', 'humidity'].forEach(metric => {
			if (historical[metric] && historical[metric].length >= 3) {
				const values = historical[metric];
				const recent = values.slice(-3);
				const older = values.slice(-6, -3);

				if (older.length > 0) {
					const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
					const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
					const change = ((recentAvg - olderAvg) / olderAvg) * 100;

					analytics.trends[metric] = {
						direction: change > 2 ? 'increasing' : change < -2 ? 'decreasing' : 'stable',
						changePercent: Math.round(change * 100) / 100,
						confidence: Math.min(100, values.length * 10)
					};
				}
			}
		});

		return analytics;
	}

	calculateHealthIndex(measurements) {
		// Weighted health index based on various factors
		const weights = {
			pm25: 0.3,
			pm10: 0.2,
			co2: 0.2,
			co: 0.1,
			no2: 0.1,
			voc: 0.1
		};

		let totalScore = 0;
		let totalWeight = 0;

		Object.entries(weights).forEach(([metric, weight]) => {
			if (measurements[metric] !== undefined) {
				const score = this.getMetricHealthScore(metric, measurements[metric]);
				totalScore += score * weight;
				totalWeight += weight;
			}
		});

		const healthIndex = totalWeight > 0 ? Math.round(totalScore / totalWeight) : 50;

		return {
			score: healthIndex,
			category: this.getHealthCategory(healthIndex),
			primaryConcerns: this.getPrimaryConcerns(measurements)
		};
	}

	getMetricHealthScore(metric, value) {
		// Return score from 0-100 (100 being best)
		const thresholds = {
			pm25: { excellent: 12, good: 35, moderate: 55, poor: 150 },
			pm10: { excellent: 20, good: 50, moderate: 90, poor: 180 },
			co2: { excellent: 400, good: 1000, moderate: 2000, poor: 5000 },
			co: { excellent: 1, good: 9, moderate: 15, poor: 30 },
			no2: { excellent: 53, good: 100, moderate: 360, poor: 649 },
			voc: { excellent: 65, good: 220, moderate: 660, poor: 2200 }
		};

		const threshold = thresholds[metric];
		if (!threshold) return 50;

		if (value <= threshold.excellent) return 100;
		if (value <= threshold.good) return 75;
		if (value <= threshold.moderate) return 50;
		if (value <= threshold.poor) return 25;
		return 0;
	}

	getHealthCategory(score) {
		if (score >= 80) return 'Excellent';
		if (score >= 60) return 'Good';
		if (score >= 40) return 'Moderate';
		if (score >= 20) return 'Poor';
		return 'Hazardous';
	}

	getPrimaryConcerns(measurements) {
		const concerns = [];

		if (measurements.pm25 > 35) concerns.push('High PM2.5 levels');
		if (measurements.pm10 > 50) concerns.push('High PM10 levels');
		if (measurements.co2 > 1000) concerns.push('Elevated CO2');
		if (measurements.co > 9) concerns.push('Carbon monoxide detected');
		if (measurements.voc > 220) concerns.push('High VOC levels');

		return concerns;
	}

	generateRecommendations(measurements) {
		const recommendations = [];

		if (measurements.pm25 > 35) {
			recommendations.push('Consider using air purifiers with HEPA filters');
		}

		if (measurements.co2 > 1000) {
			recommendations.push('Increase ventilation to reduce CO2 levels');
		}

		if (measurements.humidity < 30) {
			recommendations.push('Consider using a humidifier');
		} else if (measurements.humidity > 60) {
			recommendations.push('Reduce humidity to prevent mold growth');
		}

		if (measurements.voc > 220) {
			recommendations.push('Identify and remove sources of volatile organic compounds');
		}

		return recommendations;
	}
}
