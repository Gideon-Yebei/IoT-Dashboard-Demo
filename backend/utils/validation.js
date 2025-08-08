/**
 * Validation Helper Utility
 *
 * Provides comprehensive input validation, sanitization, and data transformation
 * utilities for the IoT Dashboard backend application.
 *
 * Features:
 * - Schema-based validation
 * - Data type conversion and sanitization
 * - Custom validation rules
 * - Detailed validation error reporting
 * - Performance-optimized validation
 *
 * @author IoT Dashboard Team
 * @version 1.0.0
 */

import { Logger } from './logger.js';

export class ValidationHelper {
	/**
	 * Create a new validation helper instance
	 * @param {Object} options - Configuration options
	 */
	constructor(options = {}) {
		this.logger = options.logger || new Logger('ValidationHelper');
		this.options = {
			strictMode: options.strictMode !== false,
			allowUnknownFields: options.allowUnknownFields || false,
			convertTypes: options.convertTypes !== false,
			maxStringLength: options.maxStringLength || 10000,
			maxArrayLength: options.maxArrayLength || 1000,
			maxObjectDepth: options.maxObjectDepth || 10,
			...options
		};

		// Define common validation patterns
		this.patterns = {
			email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
			uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
			deviceId: /^[A-Z0-9_]{3,20}$/,
			ipAddress: /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
			timestamp: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/,
			alphanumeric: /^[a-zA-Z0-9]+$/,
			slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/
		};

		// Define common validation schemas
		this.schemas = {
			deviceData: {
				deviceId: { type: 'string', required: true, pattern: 'deviceId' },
				deviceName: { type: 'string', required: true, minLength: 1, maxLength: 100 },
				timestamp: { type: 'string', required: true, pattern: 'timestamp' },
				status: { type: 'string', required: true, enum: ['online', 'offline'] },
				batteryLevel: { type: 'number', required: true, min: 0, max: 100 },
				measurements: { type: 'object', required: true },
				location: {
					type: 'object',
					required: true,
					properties: {
						name: { type: 'string', required: true },
						coordinates: {
							type: 'object',
							required: true,
							properties: {
								lat: { type: 'number', required: true, min: -90, max: 90 },
								lng: { type: 'number', required: true, min: -180, max: 180 }
							}
						}
					}
				}
			},
			alert: {
				id: { type: 'string', required: true, pattern: 'uuid' },
				deviceId: { type: 'string', required: true, pattern: 'deviceId' },
				severity: { type: 'string', required: true, enum: ['critical', 'warning', 'error', 'info'] },
				message: { type: 'string', required: true, minLength: 1, maxLength: 500 },
				timestamp: { type: 'string', required: true, pattern: 'timestamp' },
				status: { type: 'string', required: true, enum: ['active', 'acknowledged', 'resolved'] }
			},
			queryParams: {
				limit: { type: 'number', min: 1, max: 10000, default: 50 },
				offset: { type: 'number', min: 0, default: 0 },
				hours: { type: 'number', min: 1, max: 168, default: 24 },
				active: { type: 'boolean', default: true }
			}
		};
	}

	/**
	 * Validate data against a schema
	 * @param {any} data - Data to validate
	 * @param {Object|string} schema - Validation schema or schema name
	 * @param {Object} options - Validation options
	 * @returns {Object} Validation result
	 */
	validate(data, schema, options = {}) {
		const startTime = Date.now();

		try {
			// Resolve schema if it's a string reference
			const resolvedSchema = typeof schema === 'string' ? this.schemas[schema] : schema;

			if (!resolvedSchema) {
				throw new Error(`Schema '${schema}' not found`);
			}

			// Initialize validation context
			const context = {
				path: options.path || '',
				depth: options.depth || 0,
				strictMode: options.strictMode ?? this.options.strictMode,
				allowUnknownFields: options.allowUnknownFields ?? this.options.allowUnknownFields,
				convertTypes: options.convertTypes ?? this.options.convertTypes
			};

			// Perform validation
			const result = this.validateValue(data, resolvedSchema, context);

			const validationTime = Date.now() - startTime;

			// Log slow validations
			if (validationTime > 10) {
				this.logger.debug('⏱️ Slow validation detected', {
					schema: typeof schema === 'string' ? schema : 'custom',
					validationTime: `${validationTime}ms`,
					dataSize: this.getDataSize(data)
				});
			}

			return {
				isValid: result.errors.length === 0,
				data: result.data,
				errors: result.errors,
				warnings: result.warnings,
				metadata: {
					validationTime,
					dataSize: this.getDataSize(data),
					schemaType: typeof schema === 'string' ? schema : 'custom'
				}
			};

		} catch (error) {
			this.logger.error('❌ Validation failed', {
				error: error.message,
				schema: typeof schema === 'string' ? schema : 'custom',
				dataType: typeof data
			});

			return {
				isValid: false,
				data: null,
				errors: [{
					path: '',
					message: `Validation error: ${error.message}`,
					code: 'VALIDATION_FAILED'
				}],
				warnings: [],
				metadata: {
					validationTime: Date.now() - startTime,
					error: true
				}
			};
		}
	}

	/**
	 * Validate a single value against a field schema
	 * @param {any} value - Value to validate
	 * @param {Object} fieldSchema - Field validation schema
	 * @param {Object} context - Validation context
	 * @returns {Object} Validation result
	 */
	validateValue(value, fieldSchema, context) {
		const result = {
			data: value,
			errors: [],
			warnings: []
		};

		// Check depth limit
		if (context.depth > this.options.maxObjectDepth) {
			result.errors.push({
				path: context.path,
				message: `Maximum object depth exceeded (${this.options.maxObjectDepth})`,
				code: 'MAX_DEPTH_EXCEEDED'
			});
			return result;
		}

		// Handle required validation
		if (fieldSchema.required && (value === undefined || value === null)) {
			result.errors.push({
				path: context.path,
				message: 'Field is required',
				code: 'REQUIRED_FIELD_MISSING'
			});
			return result;
		}

		// Handle optional fields with defaults
		if ((value === undefined || value === null) && fieldSchema.default !== undefined) {
			result.data = fieldSchema.default;
			value = fieldSchema.default;
		}

		// Skip validation for null/undefined optional fields
		if (value === undefined || value === null) {
			return result;
		}

		// Type conversion (if enabled)
		if (context.convertTypes) {
			const conversionResult = this.convertType(value, fieldSchema.type);
			if (conversionResult.converted) {
				result.data = conversionResult.value;
				value = conversionResult.value;
			} else if (conversionResult.error) {
				result.errors.push({
					path: context.path,
					message: conversionResult.error,
					code: 'TYPE_CONVERSION_FAILED'
				});
				return result;
			}
		}

		// Type validation
		const typeValidation = this.validateType(value, fieldSchema.type);
		if (!typeValidation.valid) {
			result.errors.push({
				path: context.path,
				message: typeValidation.message,
				code: 'INVALID_TYPE'
			});
			return result;
		}

		// Specific type validations
		switch (fieldSchema.type) {
			case 'string':
				this.validateString(value, fieldSchema, context, result);
				break;
			case 'number':
				this.validateNumber(value, fieldSchema, context, result);
				break;
			case 'array':
				this.validateArray(value, fieldSchema, context, result);
				break;
			case 'object':
				this.validateObject(value, fieldSchema, context, result);
				break;
			case 'boolean':
				// Boolean validation is handled by type validation
				break;
		}

		// Enum validation
		if (fieldSchema.enum && !fieldSchema.enum.includes(value)) {
			result.errors.push({
				path: context.path,
				message: `Value must be one of: ${fieldSchema.enum.join(', ')}`,
				code: 'INVALID_ENUM_VALUE'
			});
		}

		// Custom validation function
		if (fieldSchema.validate && typeof fieldSchema.validate === 'function') {
			try {
				const customResult = fieldSchema.validate(value, context);
				if (customResult !== true) {
					result.errors.push({
						path: context.path,
						message: customResult || 'Custom validation failed',
						code: 'CUSTOM_VALIDATION_FAILED'
					});
				}
			} catch (error) {
				result.errors.push({
					path: context.path,
					message: `Custom validation error: ${error.message}`,
					code: 'CUSTOM_VALIDATION_ERROR'
				});
			}
		}

		return result;
	}

	/**
	 * Validate data type
	 * @param {any} value - Value to check
	 * @param {string} expectedType - Expected type
	 * @returns {Object} Type validation result
	 */
	validateType(value, expectedType) {
		const actualType = this.getType(value);

		if (actualType === expectedType) {
			return { valid: true };
		}

		return {
			valid: false,
			message: `Expected ${expectedType}, got ${actualType}`
		};
	}

	/**
	 * Get the type of a value
	 * @param {any} value - Value to check
	 * @returns {string} Type name
	 */
	getType(value) {
		if (value === null) return 'null';
		if (Array.isArray(value)) return 'array';
		if (value instanceof Date) return 'date';
		return typeof value;
	}

	/**
	 * Convert value to specified type
	 * @param {any} value - Value to convert
	 * @param {string} targetType - Target type
	 * @returns {Object} Conversion result
	 */
	convertType(value, targetType) {
		try {
			switch (targetType) {
				case 'string':
					if (typeof value === 'string') return { converted: false, value };
					return { converted: true, value: String(value) };

				case 'number':
					if (typeof value === 'number') return { converted: false, value };
					if (typeof value === 'string' && !isNaN(value) && value.trim() !== '') {
						return { converted: true, value: Number(value) };
					}
					return { converted: false, error: 'Cannot convert to number' };

				case 'boolean':
					if (typeof value === 'boolean') return { converted: false, value };
					if (typeof value === 'string') {
						const lower = value.toLowerCase();
						if (['true', '1', 'yes', 'on'].includes(lower)) {
							return { converted: true, value: true };
						}
						if (['false', '0', 'no', 'off'].includes(lower)) {
							return { converted: true, value: false };
						}
					}
					return { converted: false, error: 'Cannot convert to boolean' };

				case 'array':
					if (Array.isArray(value)) return { converted: false, value };
					return { converted: false, error: 'Cannot convert to array' };

				case 'object':
					if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
						return { converted: false, value };
					}
					return { converted: false, error: 'Cannot convert to object' };

				default:
					return { converted: false, value };
			}
		} catch (error) {
			return { converted: false, error: `Type conversion failed: ${error.message}` };
		}
	}

	/**
	 * Validate string value
	 * @param {string} value - String value
	 * @param {Object} schema - Field schema
	 * @param {Object} context - Validation context
	 * @param {Object} result - Result object to update
	 */
	validateString(value, schema, context, result) {
		// Length validation
		if (schema.minLength !== undefined && value.length < schema.minLength) {
			result.errors.push({
				path: context.path,
				message: `String length must be at least ${schema.minLength}`,
				code: 'STRING_TOO_SHORT'
			});
		}

		if (schema.maxLength !== undefined && value.length > schema.maxLength) {
			result.errors.push({
				path: context.path,
				message: `String length must not exceed ${schema.maxLength}`,
				code: 'STRING_TOO_LONG'
			});
		}

		// Pattern validation
		if (schema.pattern) {
			const pattern = typeof schema.pattern === 'string' ?
				this.patterns[schema.pattern] : schema.pattern;

			if (pattern && !pattern.test(value)) {
				result.errors.push({
					path: context.path,
					message: `String does not match required pattern`,
					code: 'PATTERN_MISMATCH'
				});
			}
		}

		// Check for potentially dangerous content
		if (this.containsSuspiciousContent(value)) {
			result.warnings.push({
				path: context.path,
				message: 'String contains potentially suspicious content',
				code: 'SUSPICIOUS_CONTENT'
			});
		}
	}

	/**
	 * Validate number value
	 * @param {number} value - Number value
	 * @param {Object} schema - Field schema
	 * @param {Object} context - Validation context
	 * @param {Object} result - Result object to update
	 */
	validateNumber(value, schema, context, result) {
		// Check for valid number
		if (!isFinite(value)) {
			result.errors.push({
				path: context.path,
				message: 'Number must be finite',
				code: 'INVALID_NUMBER'
			});
			return;
		}

		// Range validation
		if (schema.min !== undefined && value < schema.min) {
			result.errors.push({
				path: context.path,
				message: `Number must be at least ${schema.min}`,
				code: 'NUMBER_TOO_SMALL'
			});
		}

		if (schema.max !== undefined && value > schema.max) {
			result.errors.push({
				path: context.path,
				message: `Number must not exceed ${schema.max}`,
				code: 'NUMBER_TOO_LARGE'
			});
		}

		// Integer validation
		if (schema.integer && !Number.isInteger(value)) {
			result.errors.push({
				path: context.path,
				message: 'Number must be an integer',
				code: 'NOT_INTEGER'
			});
		}

		// Precision validation
		if (schema.precision !== undefined) {
			const decimal = value.toString().split('.')[1];
			if (decimal && decimal.length > schema.precision) {
				result.warnings.push({
					path: context.path,
					message: `Number precision exceeds ${schema.precision} decimal places`,
					code: 'PRECISION_EXCEEDED'
				});
			}
		}
	}

	/**
	 * Validate array value
	 * @param {Array} value - Array value
	 * @param {Object} schema - Field schema
	 * @param {Object} context - Validation context
	 * @param {Object} result - Result object to update
	 */
	validateArray(value, schema, context, result) {
		// Length validation
		if (schema.minItems !== undefined && value.length < schema.minItems) {
			result.errors.push({
				path: context.path,
				message: `Array must contain at least ${schema.minItems} items`,
				code: 'ARRAY_TOO_SHORT'
			});
		}

		if (schema.maxItems !== undefined && value.length > schema.maxItems) {
			result.errors.push({
				path: context.path,
				message: `Array must not contain more than ${schema.maxItems} items`,
				code: 'ARRAY_TOO_LONG'
			});
		}

		// Check array length limit
		if (value.length > this.options.maxArrayLength) {
			result.errors.push({
				path: context.path,
				message: `Array length exceeds maximum allowed (${this.options.maxArrayLength})`,
				code: 'ARRAY_SIZE_LIMIT_EXCEEDED'
			});
			return;
		}

		// Validate array items
		if (schema.items) {
			const validatedItems = [];

			value.forEach((item, index) => {
				const itemContext = {
					...context,
					path: `${context.path}[${index}]`,
					depth: context.depth + 1
				};

				const itemResult = this.validateValue(item, schema.items, itemContext);

				validatedItems.push(itemResult.data);
				result.errors.push(...itemResult.errors);
				result.warnings.push(...itemResult.warnings);
			});

			result.data = validatedItems;
		}

		// Unique items validation
		if (schema.uniqueItems) {
			const seen = new Set();
			const duplicates = [];

			value.forEach((item, index) => {
				const key = JSON.stringify(item);
				if (seen.has(key)) {
					duplicates.push(index);
				} else {
					seen.add(key);
				}
			});

			if (duplicates.length > 0) {
				result.errors.push({
					path: context.path,
					message: `Array contains duplicate items at indices: ${duplicates.join(', ')}`,
					code: 'DUPLICATE_ITEMS'
				});
			}
		}
	}

	/**
	 * Validate object value
	 * @param {Object} value - Object value
	 * @param {Object} schema - Field schema
	 * @param {Object} context - Validation context
	 * @param {Object} result - Result object to update
	 */
	validateObject(value, schema, context, result) {
		const validatedObject = {};
		const processedKeys = new Set();

		// Validate defined properties
		if (schema.properties) {
			for (const [key, propSchema] of Object.entries(schema.properties)) {
				processedKeys.add(key);

				const propContext = {
					...context,
					path: context.path ? `${context.path}.${key}` : key,
					depth: context.depth + 1
				};

				const propResult = this.validateValue(value[key], propSchema, propContext);

				validatedObject[key] = propResult.data;
				result.errors.push(...propResult.errors);
				result.warnings.push(...propResult.warnings);
			}
		}

		// Handle additional properties
		for (const key of Object.keys(value)) {
			if (!processedKeys.has(key)) {
				if (context.allowUnknownFields) {
					validatedObject[key] = value[key];
					result.warnings.push({
						path: context.path ? `${context.path}.${key}` : key,
						message: 'Unknown field found',
						code: 'UNKNOWN_FIELD'
					});
				} else if (context.strictMode) {
					result.errors.push({
						path: context.path ? `${context.path}.${key}` : key,
						message: 'Unknown field not allowed',
						code: 'UNKNOWN_FIELD_NOT_ALLOWED'
					});
				} else {
					validatedObject[key] = value[key];
				}
			}
		}

		result.data = validatedObject;
	}

	/**
	 * Check if string contains suspicious content
	 * @param {string} value - String to check
	 * @returns {boolean} Whether string contains suspicious content
	 */
	containsSuspiciousContent(value) {
		const suspiciousPatterns = [
			/<script/i,
			/javascript:/i,
			/on\w+\s*=/i,
			/eval\s*\(/i,
			/document\./i,
			/window\./i
		];

		return suspiciousPatterns.some(pattern => pattern.test(value));
	}

	/**
	 * Get approximate size of data in bytes
	 * @param {any} data - Data to measure
	 * @returns {number} Approximate size in bytes
	 */
	getDataSize(data) {
		try {
			return JSON.stringify(data).length;
		} catch (error) {
			return 0;
		}
	}

	/**
	 * Sanitize string value
	 * @param {string} value - String to sanitize
	 * @param {Object} options - Sanitization options
	 * @returns {string} Sanitized string
	 */
	sanitizeString(value, options = {}) {
		if (typeof value !== 'string') {
			return value;
		}

		let sanitized = value;

		// Trim whitespace
		if (options.trim !== false) {
			sanitized = sanitized.trim();
		}

		// Remove control characters
		if (options.removeControlChars !== false) {
			sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '');
		}

		// Escape HTML entities
		if (options.escapeHtml) {
			sanitized = sanitized
				.replace(/&/g, '&amp;')
				.replace(/</g, '&lt;')
				.replace(/>/g, '&gt;')
				.replace(/"/g, '&quot;')
				.replace(/'/g, '&#x27;');
		}

		// Limit length
		if (options.maxLength && sanitized.length > options.maxLength) {
			sanitized = sanitized.substring(0, options.maxLength);
		}

		return sanitized;
	}

	/**
	 * Create a custom validation schema
	 * @param {string} name - Schema name
	 * @param {Object} schema - Schema definition
	 */
	addSchema(name, schema) {
		this.schemas[name] = schema;
		this.logger.debug('📝 Custom schema added', { schemaName: name });
	}

	/**
	 * Get available schemas
	 * @returns {Array} List of available schema names
	 */
	getAvailableSchemas() {
		return Object.keys(this.schemas);
	}

	/**
	 * Create an Express middleware for request validation
	 * @param {Object|string} schema - Validation schema
	 * @param {string} target - Target to validate ('body', 'query', 'params')
	 * @returns {Function} Express middleware function
	 */
	createExpressMiddleware(schema, target = 'body') {
		return (req, res, next) => {
			const data = req[target];
			const result = this.validate(data, schema);

			if (!result.isValid) {
				return res.status(400).json({
					error: 'Validation failed',
					details: result.errors,
					warnings: result.warnings
				});
			}

			// Replace the original data with validated/sanitized data
			req[target] = result.data;

			// Add validation metadata to request
			req.validationResult = result;

			next();
		};
	}
}

// Create and export default validation helper instance
export const validationHelper = new ValidationHelper();

// Export validation patterns for external use
export const VALIDATION_PATTERNS = {
	EMAIL: 'email',
	UUID: 'uuid',
	DEVICE_ID: 'deviceId',
	IP_ADDRESS: 'ipAddress',
	TIMESTAMP: 'timestamp',
	ALPHANUMERIC: 'alphanumeric',
	SLUG: 'slug'
};
