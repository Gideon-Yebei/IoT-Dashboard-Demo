import { v4 as uuidv4 } from 'uuid';

export class AlertSystem {
	constructor() {
		this.alertRules = [
			{
				id: 'pm25_high',
				metric: 'pm25',
				threshold: 55,
				condition: 'greater',
				severity: 'warning',
				message: 'PM2.5 levels are unhealthy for sensitive groups'
			},
			{
				id: 'pm25_critical',
				metric: 'pm25',
				threshold: 150,
				condition: 'greater',
				severity: 'critical',
				message: 'PM2.5 levels are unhealthy for everyone'
			},
			{
				id: 'co2_high',
				metric: 'co2',
				threshold: 1000,
				condition: 'greater',
				severity: 'warning',
				message: 'CO2 levels are elevated, increase ventilation'
			},
			{
				id: 'co2_critical',
				metric: 'co2',
				threshold: 2000,
				condition: 'greater',
				severity: 'critical',
				message: 'CO2 levels are dangerously high'
			},
			{
				id: 'co_detected',
				metric: 'co',
				threshold: 9,
				condition: 'greater',
				severity: 'critical',
				message: 'Carbon monoxide detected - evacuate immediately'
			},
			{
				id: 'temperature_high',
				metric: 'temperature',
				threshold: 35,
				condition: 'greater',
				severity: 'warning',
				message: 'Temperature is dangerously high'
			},
			{
				id: 'temperature_low',
				metric: 'temperature',
				threshold: 5,
				condition: 'less',
				severity: 'warning',
				message: 'Temperature is dangerously low'
			},
			{
				id: 'humidity_high',
				metric: 'humidity',
				threshold: 70,
				condition: 'greater',
				severity: 'info',
				message: 'High humidity may promote mold growth'
			},
			{
				id: 'humidity_low',
				metric: 'humidity',
				threshold: 25,
				condition: 'less',
				severity: 'info',
				message: 'Low humidity may cause discomfort'
			},
			{
				id: 'aqi_unhealthy',
				metric: 'aqi',
				threshold: 150,
				condition: 'greater',
				severity: 'warning',
				message: 'Air quality is unhealthy'
			},
			{
				id: 'device_offline',
				metric: 'status',
				threshold: 'offline',
				condition: 'equals',
				severity: 'error',
				message: 'Device has gone offline'
			}
		];

		this.activeAlerts = new Map();
		this.alertHistory = [];
		this.suppressionTime = 300000; // 5 minutes in milliseconds
	}

	checkAlerts(sensorData) {
		const newAlerts = [];
		const deviceId = sensorData.deviceId;
		const timestamp = new Date().toISOString();

		this.alertRules.forEach(rule => {
			const alertKey = `${deviceId}_${rule.id}`;
			const value = rule.metric === 'status' ? sensorData.status : sensorData.measurements[rule.metric];

			if (this.shouldTriggerAlert(rule, value)) {
				// Check if this alert is already active or recently suppressed
				const existingAlert = this.activeAlerts.get(alertKey);

				if (!existingAlert || this.shouldReactivateAlert(existingAlert)) {
					const alert = {
						id: uuidv4(),
						ruleId: rule.id,
						deviceId: deviceId,
						deviceName: sensorData.deviceName,
						location: sensorData.location,
						severity: rule.severity,
						message: rule.message,
						metric: rule.metric,
						value: value,
						threshold: rule.threshold,
						timestamp: timestamp,
						status: 'active',
						acknowledgedAt: null,
						resolvedAt: null
					};

					this.activeAlerts.set(alertKey, alert);
					newAlerts.push(alert);
					this.alertHistory.push(alert);
				}
			} else {
				// Alert condition no longer met, resolve if active
				const existingAlert = this.activeAlerts.get(alertKey);
				if (existingAlert && existingAlert.status === 'active') {
					existingAlert.status = 'resolved';
					existingAlert.resolvedAt = timestamp;
					this.activeAlerts.delete(alertKey);
				}
			}
		});

		return newAlerts;
	}

	shouldTriggerAlert(rule, value) {
		if (value === undefined || value === null) return false;

		switch (rule.condition) {
			case 'greater':
				return value > rule.threshold;
			case 'less':
				return value < rule.threshold;
			case 'equals':
				return value === rule.threshold;
			case 'not_equals':
				return value !== rule.threshold;
			default:
				return false;
		}
	}

	shouldReactivateAlert(existingAlert) {
		const timeSinceLastAlert = Date.now() - new Date(existingAlert.timestamp).getTime();
		return timeSinceLastAlert > this.suppressionTime;
	}

	acknowledgeAlert(alertId) {
		for (const [, alert] of this.activeAlerts.entries()) {
			if (alert.id === alertId) {
				alert.status = 'acknowledged';
				alert.acknowledgedAt = new Date().toISOString();
				return alert;
			}
		}
		return null;
	}

	getActiveAlerts() {
		return Array.from(this.activeAlerts.values());
	}

	getAlertHistory(limit = 100) {
		return this.alertHistory.slice(-limit);
	}

	getAlertStatistics() {
		const now = new Date();
		const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
		const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

		const recent24h = this.alertHistory.filter(alert =>
			new Date(alert.timestamp) >= last24Hours
		);

		const recent7d = this.alertHistory.filter(alert =>
			new Date(alert.timestamp) >= last7Days
		);

		const severityCount = {
			critical: 0,
			warning: 0,
			error: 0,
			info: 0
		};

		recent24h.forEach(alert => {
			severityCount[alert.severity] = (severityCount[alert.severity] || 0) + 1;
		});

		return {
			total: this.alertHistory.length,
			active: this.activeAlerts.size,
			last24Hours: recent24h.length,
			last7Days: recent7d.length,
			bySeverity: severityCount,
			topDevices: this.getTopAlertDevices(recent7d)
		};
	}

	getTopAlertDevices(alerts, limit = 5) {
		const deviceCounts = {};

		alerts.forEach(alert => {
			const deviceId = alert.deviceId;
			deviceCounts[deviceId] = (deviceCounts[deviceId] || 0) + 1;
		});

		return Object.entries(deviceCounts)
			.sort(([, a], [, b]) => b - a)
			.slice(0, limit)
			.map(([deviceId, count]) => ({ deviceId, count }));
	}

	// Clean up old alerts
	cleanup() {
		const cutoffDate = new Date();
		cutoffDate.setDate(cutoffDate.getDate() - 30); // Keep 30 days of history

		this.alertHistory = this.alertHistory.filter(alert =>
			new Date(alert.timestamp) >= cutoffDate
		);
	}
}
