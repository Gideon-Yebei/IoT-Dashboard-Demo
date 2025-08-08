/**
 * Error Handler Utility
 *
 * Provides centralized error handling, categorization, and recovery mechanisms
 * for the IoT Dashboard backend application.
 *
 * Features:
 * - Error categorization and severity assessment
 * - Automatic error recovery strategies
 * - Error tracking and analytics
 * - Integration with monitoring systems
 * - Context-aware error messages
 *
 * @author IoT Dashboard Team
 * @version 1.0.0
 */

import { Logger } from './logger.js';

export class ErrorHandler {
	/**
	 * Create a new error handler instance
	 * @param {Object} options - Configuration options
	 */
	constructor(options = {}) {
		this.logger = options.logger || new Logger('ErrorHandler');
		this.options = {
			enableRecovery: options.enableRecovery !== false,
			enableNotifications: options.enableNotifications || false,
			maxRetries: options.maxRetries || 3,
			retryDelay: options.retryDelay || 1000,
			...options
		};

		// Error statistics
		this.stats = {
			total: 0,
			byCategory: {},
			bySeverity: {},
			byComponent: {},
			lastReset: new Date().toISOString()
		};

		// Error categories with their handling strategies
		this.errorCategories = {
			VALIDATION_ERROR: {
				severity: 'low',
				recoverable: false,
				retryable: false,
				statusCode: 400
			},
			AUTHENTICATION_ERROR: {
				severity: 'medium',
				recoverable: false,
				retryable: false,
				statusCode: 401
			},
			AUTHORIZATION_ERROR: {
				severity: 'medium',
				recoverable: false,
				retryable: false,
				statusCode: 403
			},
			NOT_FOUND_ERROR: {
				severity: 'low',
				recoverable: false,
				retryable: false,
				statusCode: 404
			},
			RATE_LIMIT_ERROR: {
				severity: 'medium',
				recoverable: true,
				retryable: true,
				statusCode: 429
			},
			DATABASE_ERROR: {
				severity: 'high',
				recoverable: true,
				retryable: true,
				statusCode: 503
			},
			NETWORK_ERROR: {
				severity: 'medium',
				recoverable: true,
				retryable: true,
				statusCode: 503
			},
			SENSOR_ERROR: {
				severity: 'medium',
				recoverable: true,
				retryable: true,
				statusCode: 503
			},
			PROCESSING_ERROR: {
				severity: 'medium',
				recoverable: true,
				retryable: true,
				statusCode: 500
			},
			SYSTEM_ERROR: {
				severity: 'critical',
				recoverable: false,
				retryable: false,
				statusCode: 500
			},
			UNKNOWN_ERROR: {
				severity: 'high',
				recoverable: false,
				retryable: false,
				statusCode: 500
			}
		};
	}

	/**
	 * Handle an error with appropriate categorization and response
	 * @param {Error|string} error - Error object or message
	 * @param {Object} context - Additional context information
	 * @returns {Object} Error handling result
	 */
	handle(error, context = {}) {
		try {
			// Normalize error object
			const normalizedError = this.normalizeError(error);

			// Categorize the error
			const category = this.categorizeError(normalizedError, context);

			// Get error details
			const errorDetails = this.buildErrorDetails(normalizedError, category, context);

			// Update statistics
			this.updateStats(category, errorDetails.severity, context.component);

			// Log the error
			this.logError(errorDetails);

			// Attempt recovery if applicable
			let recoveryResult = null;
			if (this.options.enableRecovery && this.errorCategories[category]?.recoverable) {
				recoveryResult = this.attemptRecovery(errorDetails, context);
			}

			// Send notifications if configured
			if (this.options.enableNotifications) {
				this.sendNotification(errorDetails);
			}

			return {
				category,
				severity: errorDetails.severity,
				statusCode: errorDetails.statusCode,
				message: errorDetails.userMessage,
				errorId: errorDetails.errorId,
				timestamp: errorDetails.timestamp,
				recoverable: this.errorCategories[category]?.recoverable || false,
				recoveryResult,
				context: errorDetails.context
			};

		} catch (handlingError) {
			// Fallback error handling if the error handler itself fails
			this.logger.error('🚨 Error handler failure', {
				originalError: error?.message || error,
				handlingError: handlingError.message,
				stack: handlingError.stack
			});

			return {
				category: 'SYSTEM_ERROR',
				severity: 'critical',
				statusCode: 500,
				message: 'An unexpected error occurred',
				errorId: this.generateErrorId(),
				timestamp: new Date().toISOString(),
				recoverable: false
			};
		}
	}

	/**
	 * Normalize error input to a standard Error object
	 * @param {Error|string|any} error - Error input
	 * @returns {Error} Normalized error object
	 */
	normalizeError(error) {
		if (error instanceof Error) {
			return error;
		}

		if (typeof error === 'string') {
			return new Error(error);
		}

		if (error && typeof error === 'object') {
			const err = new Error(error.message || 'Unknown error');
			Object.assign(err, error);
			return err;
		}

		return new Error(`Unknown error: ${error}`);
	}

	/**
	 * Categorize an error based on its properties and context
	 * @param {Error} error - Error object
	 * @param {Object} context - Error context
	 * @returns {string} Error category
	 */
	categorizeError(error, context = {}) {
		// Check for explicit category in error or context
		if (error.category && this.errorCategories[error.category]) {
			return error.category;
		}

		if (context.category && this.errorCategories[context.category]) {
			return context.category;
		}

		// Categorize based on error properties
		if (error.code) {
			switch (error.code) {
				case 'ECONNREFUSED':
				case 'ENOTFOUND':
				case 'ETIMEDOUT':
					return 'NETWORK_ERROR';
				case 'EACCES':
				case 'EPERM':
					return 'AUTHORIZATION_ERROR';
				default:
					break;
			}
		}

		// Categorize based on HTTP status codes
		if (error.status || error.statusCode) {
			const status = error.status || error.statusCode;
			switch (Math.floor(status / 100)) {
				case 4:
					if (status === 401) return 'AUTHENTICATION_ERROR';
					if (status === 403) return 'AUTHORIZATION_ERROR';
					if (status === 404) return 'NOT_FOUND_ERROR';
					if (status === 429) return 'RATE_LIMIT_ERROR';
					return 'VALIDATION_ERROR';
				case 5:
					return 'SYSTEM_ERROR';
				default:
					break;
			}
		}

		// Categorize based on error message patterns
		const message = error.message.toLowerCase();

		if (message.includes('validation') || message.includes('invalid')) {
			return 'VALIDATION_ERROR';
		}

		if (message.includes('unauthorized') || message.includes('authentication')) {
			return 'AUTHENTICATION_ERROR';
		}

		if (message.includes('forbidden') || message.includes('permission')) {
			return 'AUTHORIZATION_ERROR';
		}

		if (message.includes('not found') || message.includes('does not exist')) {
			return 'NOT_FOUND_ERROR';
		}

		if (message.includes('database') || message.includes('connection')) {
			return 'DATABASE_ERROR';
		}

		if (message.includes('sensor') || message.includes('device')) {
			return 'SENSOR_ERROR';
		}

		if (message.includes('processing') || message.includes('calculation')) {
			return 'PROCESSING_ERROR';
		}

		// Check context for additional categorization clues
		if (context.component) {
			const component = context.component.toLowerCase();
			if (component.includes('sensor')) return 'SENSOR_ERROR';
			if (component.includes('database') || component.includes('storage')) return 'DATABASE_ERROR';
			if (component.includes('auth')) return 'AUTHENTICATION_ERROR';
		}

		return 'UNKNOWN_ERROR';
	}

	/**
	 * Build comprehensive error details object
	 * @param {Error} error - Error object
	 * @param {string} category - Error category
	 * @param {Object} context - Error context
	 * @returns {Object} Error details
	 */
	buildErrorDetails(error, category, context) {
		const categoryInfo = this.errorCategories[category] || this.errorCategories.UNKNOWN_ERROR;

		return {
			errorId: this.generateErrorId(),
			timestamp: new Date().toISOString(),
			category,
			severity: categoryInfo.severity,
			statusCode: error.status || error.statusCode || categoryInfo.statusCode,

			// Technical details
			name: error.name,
			message: error.message,
			stack: error.stack,
			code: error.code,

			// User-friendly message
			userMessage: this.generateUserMessage(error, category),

			// Context information
			context: {
				component: context.component,
				operation: context.operation,
				userId: context.userId,
				requestId: context.requestId,
				deviceId: context.deviceId,
				...context
			},

			// Recovery information
			recoverable: categoryInfo.recoverable,
			retryable: categoryInfo.retryable,
			maxRetries: this.options.maxRetries
		};
	}

	/**
	 * Generate a unique error ID for tracking
	 * @returns {string} Unique error identifier
	 */
	generateErrorId() {
		const timestamp = Date.now();
		const random = Math.random().toString(36).substr(2, 9);
		return `err_${timestamp}_${random}`;
	}

	/**
	 * Generate user-friendly error message
	 * @param {Error} error - Error object
	 * @param {string} category - Error category
	 * @returns {string} User-friendly message
	 */
	generateUserMessage(error, category) {
		const categoryMessages = {
			VALIDATION_ERROR: 'The provided data is invalid. Please check your input and try again.',
			AUTHENTICATION_ERROR: 'Authentication failed. Please check your credentials.',
			AUTHORIZATION_ERROR: 'You do not have permission to perform this action.',
			NOT_FOUND_ERROR: 'The requested resource was not found.',
			RATE_LIMIT_ERROR: 'Too many requests. Please wait a moment and try again.',
			DATABASE_ERROR: 'A database error occurred. Please try again later.',
			NETWORK_ERROR: 'A network error occurred. Please check your connection and try again.',
			SENSOR_ERROR: 'A sensor communication error occurred. Please try again later.',
			PROCESSING_ERROR: 'An error occurred while processing your request. Please try again.',
			SYSTEM_ERROR: 'A system error occurred. Please contact support if the problem persists.',
			UNKNOWN_ERROR: 'An unexpected error occurred. Please try again or contact support.'
		};

		return categoryMessages[category] || categoryMessages.UNKNOWN_ERROR;
	}

	/**
	 * Log error with appropriate level and details
	 * @param {Object} errorDetails - Error details object
	 */
	logError(errorDetails) {
		const logLevel = this.getLogLevel(errorDetails.severity);

		this.logger[logLevel](`🚨 ${errorDetails.category} occurred`, {
			errorId: errorDetails.errorId,
			category: errorDetails.category,
			severity: errorDetails.severity,
			message: errorDetails.message,
			context: errorDetails.context,
			stack: errorDetails.severity === 'critical' ? errorDetails.stack : undefined
		});
	}

	/**
	 * Get appropriate log level for error severity
	 * @param {string} severity - Error severity
	 * @returns {string} Log level
	 */
	getLogLevel(severity) {
		const severityToLogLevel = {
			low: 'info',
			medium: 'warn',
			high: 'error',
			critical: 'error'
		};

		return severityToLogLevel[severity] || 'error';
	}

	/**
	 * Attempt error recovery based on category and context
	 * @param {Object} errorDetails - Error details
	 * @param {Object} context - Error context
	 * @returns {Object} Recovery result
	 */
	attemptRecovery(errorDetails, context) {
		const recovery = {
			attempted: true,
			success: false,
			strategy: null,
			message: null,
			timestamp: new Date().toISOString()
		};

		try {
			switch (errorDetails.category) {
				case 'NETWORK_ERROR':
					recovery.strategy = 'retry_with_backoff';
					recovery.success = true;
					recovery.message = 'Will retry operation with exponential backoff';
					break;

				case 'RATE_LIMIT_ERROR':
					recovery.strategy = 'delay_and_retry';
					recovery.success = true;
					recovery.message = 'Will retry after rate limit window';
					break;

				case 'DATABASE_ERROR':
					recovery.strategy = 'connection_reset';
					recovery.success = true;
					recovery.message = 'Will attempt to reset database connection';
					break;

				case 'SENSOR_ERROR':
					recovery.strategy = 'sensor_reset';
					recovery.success = true;
					recovery.message = 'Will attempt to reset sensor connection';
					break;

				case 'PROCESSING_ERROR':
					recovery.strategy = 'fallback_processing';
					recovery.success = true;
					recovery.message = 'Will use fallback processing method';
					break;

				default:
					recovery.attempted = false;
					recovery.message = 'No recovery strategy available for this error type';
			}

		} catch (recoveryError) {
			recovery.success = false;
			recovery.message = `Recovery attempt failed: ${recoveryError.message}`;

			this.logger.error('❌ Error recovery failed', {
				originalErrorId: errorDetails.errorId,
				recoveryError: recoveryError.message
			});
		}

		return recovery;
	}

	/**
	 * Send error notification (placeholder for integration with notification systems)
	 * @param {Object} errorDetails - Error details
	 */
	sendNotification(errorDetails) {
		// This would integrate with email, Slack, PagerDuty, etc.
		// For now, just log the notification attempt

		if (errorDetails.severity === 'critical' || errorDetails.severity === 'high') {
			this.logger.warn('📢 Critical error notification would be sent', {
				errorId: errorDetails.errorId,
				category: errorDetails.category,
				severity: errorDetails.severity,
				component: errorDetails.context?.component
			});
		}
	}

	/**
	 * Update error statistics
	 * @param {string} category - Error category
	 * @param {string} severity - Error severity
	 * @param {string} component - Component where error occurred
	 */
	updateStats(category, severity, component) {
		this.stats.total++;

		this.stats.byCategory[category] = (this.stats.byCategory[category] || 0) + 1;
		this.stats.bySeverity[severity] = (this.stats.bySeverity[severity] || 0) + 1;

		if (component) {
			this.stats.byComponent[component] = (this.stats.byComponent[component] || 0) + 1;
		}
	}

	/**
	 * Get error statistics
	 * @returns {Object} Error statistics
	 */
	getStats() {
		return {
			...this.stats,
			uptime: Math.floor((Date.now() - new Date(this.stats.lastReset).getTime()) / 1000)
		};
	}

	/**
	 * Reset error statistics
	 */
	resetStats() {
		this.stats = {
			total: 0,
			byCategory: {},
			bySeverity: {},
			byComponent: {},
			lastReset: new Date().toISOString()
		};

		this.logger.info('📊 Error statistics reset');
	}

	/**
	 * Create an Express error handling middleware
	 * @returns {Function} Express middleware function
	 */
	createExpressMiddleware() {
		return (error, req, res, next) => {
			const context = {
				component: 'ExpressApp',
				operation: `${req.method} ${req.path}`,
				requestId: req.requestId,
				userId: req.user?.id,
				userAgent: req.get('User-Agent'),
				ip: req.ip
			};

			const result = this.handle(error, context);

			res.status(result.statusCode).json({
				error: true,
				message: result.message,
				errorId: result.errorId,
				timestamp: result.timestamp,
				requestId: req.requestId
			});
		};
	}
}

// Create and export default error handler instance
export const errorHandler = new ErrorHandler();

// Export error categories for external use
export const ERROR_CATEGORIES = {
	VALIDATION_ERROR: 'VALIDATION_ERROR',
	AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
	AUTHORIZATION_ERROR: 'AUTHORIZATION_ERROR',
	NOT_FOUND_ERROR: 'NOT_FOUND_ERROR',
	RATE_LIMIT_ERROR: 'RATE_LIMIT_ERROR',
	DATABASE_ERROR: 'DATABASE_ERROR',
	NETWORK_ERROR: 'NETWORK_ERROR',
	SENSOR_ERROR: 'SENSOR_ERROR',
	PROCESSING_ERROR: 'PROCESSING_ERROR',
	SYSTEM_ERROR: 'SYSTEM_ERROR',
	UNKNOWN_ERROR: 'UNKNOWN_ERROR'
};
