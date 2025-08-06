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

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
	cors: {
		origin: process.env.CORS_ORIGIN || "http://localhost:3000",
		methods: ["GET", "POST"]
	}
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
	origin: process.env.CORS_ORIGIN || "http://localhost:3000"
}));
app.use(express.json());

// Services
const sensorSimulator = new SensorSimulator();
const dataProcessor = new DataProcessor();
const alertSystem = new AlertSystem();

// Store for historical data (in production, use a proper database)
let historicalData = [];
let connectedDevices = new Map();
let alerts = [];

// Routes
app.get('/api/health', (_req, res) => {
	res.json({
		status: 'healthy',
		timestamp: new Date().toISOString(),
		connectedClients: io.engine.clientsCount,
		activeDevices: connectedDevices.size
	});
});

app.get('/api/devices', (_req, res) => {
	const devices = Array.from(connectedDevices.values());
	res.json(devices);
});

app.get('/api/historical/:deviceId', (req, res) => {
	const { deviceId } = req.params;
	const { hours = 24 } = req.query;

	const hoursAgo = new Date();
	hoursAgo.setHours(hoursAgo.getHours() - parseInt(hours));

	const deviceData = historicalData.filter(
		data => data.deviceId === deviceId && new Date(data.timestamp) >= hoursAgo
	);

	res.json(deviceData);
});

app.get('/api/alerts', (req, res) => {
	const { active = 'true' } = req.query;

	let filteredAlerts = alerts;
	if (active === 'true') {
		filteredAlerts = alerts.filter(alert => alert.status === 'active');
	}

	res.json(filteredAlerts.slice(-50)); // Return last 50 alerts
});

app.post('/api/alerts/:alertId/acknowledge', (req, res) => {
	const { alertId } = req.params;
	const alert = alerts.find(a => a.id === alertId);

	if (alert) {
		alert.status = 'acknowledged';
		alert.acknowledgedAt = new Date().toISOString();
		io.emit('alert_acknowledged', alert);
		res.json(alert);
	} else {
		res.status(404).json({ error: 'Alert not found' });
	}
});

// Socket.IO connections
io.on('connection', (socket) => {
	console.log(`Client connected: ${socket.id}`);

	socket.on('subscribe_device', (deviceId) => {
		socket.join(`device_${deviceId}`);
		console.log(`Socket ${socket.id} subscribed to device ${deviceId}`);
	});

	socket.on('unsubscribe_device', (deviceId) => {
		socket.leave(`device_${deviceId}`);
		console.log(`Socket ${socket.id} unsubscribed from device ${deviceId}`);
	});

	socket.on('disconnect', () => {
		console.log(`Client disconnected: ${socket.id}`);
	});
});

// Sensor data processing
sensorSimulator.on('data', (sensorData) => {
	// Process the raw sensor data
	const processedData = dataProcessor.process(sensorData);

	// Update device info
	connectedDevices.set(processedData.deviceId, {
		id: processedData.deviceId,
		name: processedData.deviceName,
		location: processedData.location,
		lastSeen: processedData.timestamp,
		status: processedData.status,
		batteryLevel: processedData.batteryLevel
	});

	// Store historical data
	historicalData.push(processedData);

	// Keep only last 10000 records (in production, use proper data retention)
	if (historicalData.length > 10000) {
		historicalData = historicalData.slice(-10000);
	}

	// Check for alerts
	const newAlerts = alertSystem.checkAlerts(processedData);
	if (newAlerts.length > 0) {
		alerts.push(...newAlerts);
		newAlerts.forEach(alert => {
			io.emit('new_alert', alert);
		});
	}

	// Broadcast to all connected clients
	io.emit('sensor_data', processedData);

	// Broadcast to device-specific rooms
	io.to(`device_${processedData.deviceId}`).emit('device_data', processedData);
});

// Start sensor simulation
sensorSimulator.start();

// Graceful shutdown
process.on('SIGTERM', () => {
	console.log('Shutting down gracefully...');
	sensorSimulator.stop();
	server.close(() => {
		console.log('Server closed');
		process.exit(0);
	});
});

server.listen(PORT, () => {
	console.log(`🌱 IoT Dashboard Backend running on port ${PORT}`);
	console.log(`📊 Environment: ${process.env.NODE_ENV}`);
	console.log(`🔗 CORS Origin: ${process.env.CORS_ORIGIN}`);
});

export default app;
