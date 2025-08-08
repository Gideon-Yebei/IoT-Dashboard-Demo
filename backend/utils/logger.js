/**
 * Enhanced Logger Utility
 *
 * Provides comprehensive logging functionality with different log levels,
 * structured output, and development/production optimizations.
 *
 * Features:
 * - Multiple log levels (debug, info, warn, error)
 * - Structured logging with metadata
 * - Child logger creation for component-specific logging
 * - Environment-aware output formatting
 * - Automatic timestamp and request correlation
 *
 * @author IoT Dashboard Team
 * @version 1.0.0
 */

export class Logger {
	/**
	 * Create a new logger instance
	 * @param {string} component - Component name for log prefixing
	 * @param {Object} options - Logger configuration options
	 */
	constructor(component = 'App', options = {}) {
		this.component = component;
		this.options = {
			level: options.level || process.env.LOG_LEVEL || 'info',
			enableColors: options.enableColors !== false && process.env.NODE_ENV !== 'production',
			enableTimestamp: options.enableTimestamp !== false,
			enableStackTrace: options.enableStackTrace !== false,
			maxMetadataLength: options.maxMetadataLength || 1000,
			...options
		};

		// Define log levels with numeric values for comparison
		this.levels = {
			debug: 0,
			info: 1,
			warn: 2,
			error: 3
		};

		// Define colors for console output
		this.colors = {
			debug: '\x1b[36m', // Cyan
			info: '\x1b[32m',  // Green
			warn: '\x1b[33m',  // Yellow
			error: '\x1b[31m', // Red
			reset: '\x1b[0m'   // Reset
		};

		// Define emoji prefixes for better visual identification
		this.emojis = {
			debug: '🔍',
			info: 'ℹ️',
			warn: '⚠️',
			error: '❌'
		};
	}

	/**
	 * Create a child logger with a specific component name
	 * @param {string} childComponent - Child component name
	 * @returns {Logger} New logger instance
	 */
	child(childComponent) {
		return new Logger(`${this.component}:${childComponent}`, this.options);
	}

	/**
	 * Check if a log level should be output
	 * @param {string} level - Log level to check
	 * @returns {boolean} Whether the level should be logged
	 */
	shouldLog(level) {
		const currentLevel = this.levels[this.options.level] || 1;
		const messageLevel = this.levels[level] || 1;
		return messageLevel >= currentLevel;
	}

	/**
	 * Format log message with timestamp, component, and metadata
	 * @param {string} level - Log level
	 * @param {string} message - Log message
	 * @param {Object} metadata - Additional metadata
	 * @returns {string} Formatted log message
	 */
	formatMessage(level, message, metadata = {}) {
		const timestamp = this.options.enableTimestamp ?
			new Date().toISOString() : null;

		const emoji = this.emojis[level] || '';
		const color = this.options.enableColors ? this.colors[level] : '';
		const resetColor = this.options.enableColors ? this.colors.reset : '';

		// Build the base message
		let formattedMessage = '';

		if (timestamp) {
			formattedMessage += `[${timestamp}] `;
		}

		formattedMessage += `${color}${emoji} ${level.toUpperCase()}${resetColor} `;
		formattedMessage += `[${this.component}] `;
		formattedMessage += message;

		// Add metadata if present
		if (metadata && Object.keys(metadata).length > 0) {
			const metadataStr = this.formatMetadata(metadata);
			if (metadataStr) {
				formattedMessage += ` ${metadataStr}`;
			}
		}

		return formattedMessage;
	}

	/**
	 * Format metadata object for logging
	 * @param {Object} metadata - Metadata object
	 * @returns {string} Formatted metadata string
	 */
	formatMetadata(metadata) {
		try {
			// Handle circular references and limit depth
			const sanitized = this.sanitizeMetadata(metadata);
			let metadataStr = JSON.stringify(sanitized, null, 0);

			// Truncate if too long
			if (metadataStr.length > this.options.maxMetadataLength) {
				metadataStr = metadataStr.substring(0, this.options.maxMetadataLength) + '...}';
			}

			return metadataStr;
		} catch (error) {
			return `{metadata_error: "${error.message}"}`;
		}
	}

	/**
	 * Sanitize metadata to prevent circular references and limit depth
	 * @param {any} obj - Object to sanitize
	 * @param {number} depth - Current depth
	 * @param {Set} seen - Set of seen objects
	 * @returns {any} Sanitized object
	 */
	sanitizeMetadata(obj, depth = 0, seen = new Set()) {
		// Limit recursion depth
		if (depth > 5) {
			return '[Max Depth Reached]';
		}

		// Handle primitives
		if (obj === null || typeof obj !== 'object') {
			return obj;
		}

		// Handle circular references
		if (seen.has(obj)) {
			return '[Circular Reference]';
		}

		seen.add(obj);

		// Handle arrays
		if (Array.isArray(obj)) {
			return obj.slice(0, 10).map(item =>
				this.sanitizeMetadata(item, depth + 1, new Set(seen))
			);
		}

		// Handle dates
		if (obj instanceof Date) {
			return obj.toISOString();
		}

		// Handle errors
		if (obj instanceof Error) {
			return {
				name: obj.name,
				message: obj.message,
				stack: this.options.enableStackTrace ? obj.stack : undefined
			};
		}

		// Handle regular objects
		const sanitized = {};
		const keys = Object.keys(obj).slice(0, 20); // Limit number of keys

		for (const key of keys) {
			try {
				sanitized[key] = this.sanitizeMetadata(obj[key], depth + 1, new Set(seen));
			} catch (error) {
				sanitized[key] = `[Error: ${error.message}]`;
			}
		}

		return sanitized;
	}

	/**
	 * Output log message to console
	 * @param {string} level - Log level
	 * @param {string} message - Log message
	 * @param {Object} metadata - Additional metadata
	 */
	output(level, message, metadata) {
		if (!this.shouldLog(level)) {
			return;
		}

		const formattedMessage = this.formatMessage(level, message, metadata);

		// Use appropriate console method
		switch (level) {
			case 'debug':
				console.debug(formattedMessage);
				break;
			case 'warn':
				console.warn(formattedMessage);
				break;
			case 'error':
				console.error(formattedMessage);
				break;
			default:
				console.log(formattedMessage);
		}
	}

	/**
	 * Log debug message
	 * @param {string} message - Log message
	 * @param {Object} metadata - Additional metadata
	 */
	debug(message, metadata = {}) {
		this.output('debug', message, metadata);
	}

	/**
	 * Log info message
	 * @param {string} message - Log message
	 * @param {Object} metadata - Additional metadata
	 */
	info(message, metadata = {}) {
		this.output('info', message, metadata);
	}

	/**
	 * Log warning message
	 * @param {string} message - Log message
	 * @param {Object} metadata - Additional metadata
	 */
	warn(message, metadata = {}) {
		this.output('warn', message, metadata);
	}

	/**
	 * Log error message
	 * @param {string} message - Log message
	 * @param {Object} metadata - Additional metadata
	 */
	error(message, metadata = {}) {
		this.output('error', message, metadata);
	}

	/**
	 * Log with custom level
	 * @param {string} level - Log level
	 * @param {string} message - Log message
	 * @param {Object} metadata - Additional metadata
	 */
	log(level, message, metadata = {}) {
		this.output(level, message, metadata);
	}

	/**
	 * Create a timer for performance logging
	 * @param {string} label - Timer label
	 * @returns {Object} Timer object with end() method
	 */
	timer(label) {
		const startTime = Date.now();

		return {
			end: (metadata = {}) => {
				const duration = Date.now() - startTime;
				this.info(`⏱️ ${label} completed`, {
					...metadata,
					duration: `${duration}ms`
				});
				return duration;
			}
		};
	}

	/**
	 * Log an HTTP request
	 * @param {Object} req - Express request object
	 * @param {Object} res - Express response object
	 * @param {number} duration - Request duration in milliseconds
	 */
	logRequest(req, res, duration) {
		const level = res.statusCode >= 400 ? 'warn' : 'info';
		const emoji = res.statusCode >= 500 ? '💥' : res.statusCode >= 400 ? '⚠️' : '✅';

		this[level](`${emoji} ${req.method} ${req.path}`, {
			requestId: req.requestId,
			statusCode: res.statusCode,
			duration: `${duration}ms`,
			userAgent: req.get('User-Agent'),
			ip: req.ip,
			contentLength: res.get('content-length')
		});
	}

	/**
	 * Get current configuration
	 * @returns {Object} Logger configuration
	 */
	getConfig() {
		return {
			component: this.component,
			level: this.options.level,
			enableColors: this.options.enableColors,
			enableTimestamp: this.options.enableTimestamp
		};
	}

	/**
	 * Update logger configuration
	 * @param {Object} newOptions - New configuration options
	 */
	updateConfig(newOptions) {
		this.options = { ...this.options, ...newOptions };
	}
}

// Create and export default logger instance
export const logger = new Logger('IoTDashboard');

// Export log levels for external use
export const LOG_LEVELS = {
	DEBUG: 'debug',
	INFO: 'info',
	WARN: 'warn',
	ERROR: 'error'
};
