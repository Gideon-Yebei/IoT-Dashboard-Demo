<template>
	<v-dialog v-model="dialog" max-width="600px" scrollable @update:model-value="handleDialogChange">
		<v-card>
			<v-card-title class="d-flex align-center justify-space-between">
				<div class="d-flex align-center">
					<v-icon class="mr-3" size="24">mdi-plus-circle</v-icon>
					<span>Add New Device</span>
				</div>
				<v-btn icon variant="text" @click="closeDialog">
					<v-icon>mdi-close</v-icon>
				</v-btn>
			</v-card-title>

			<v-card-text>
				<v-stepper v-model="currentStep" :items="steps" hide-actions>
					<template #item.1>
						<v-card flat>
							<v-card-title class="text-h6">Device Information</v-card-title>
							<v-card-text>
								<v-form ref="basicInfoForm" v-model="basicInfoValid">
									<v-row>
										<v-col cols="12">
											<v-text-field v-model="deviceForm.name" label="Device Name *" prepend-icon="mdi-tag"
												variant="outlined" :rules="[rules.required]" hint="Enter a unique name for your device"
												persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-text-field v-model="deviceForm.deviceId" label="Device ID *" prepend-icon="mdi-identifier"
												variant="outlined" :rules="[rules.required, rules.deviceId]"
												hint="Unique identifier for the device (e.g., MAC address)" persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-select v-model="deviceForm.type" label="Device Type *" prepend-icon="mdi-devices"
												variant="outlined" :items="deviceTypes" :rules="[rules.required]"
												hint="Select the type of sensor device" persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-textarea v-model="deviceForm.description" label="Description" prepend-icon="mdi-text"
												variant="outlined" rows="3" hint="Optional description of the device and its purpose"
												persistent-hint />
										</v-col>
									</v-row>
								</v-form>
							</v-card-text>
						</v-card>
					</template>

					<template #item.2>
						<v-card flat>
							<v-card-title class="text-h6">Location Settings</v-card-title>
							<v-card-text>
								<v-form ref="locationForm" v-model="locationValid">
									<v-row>
										<v-col cols="12">
											<v-text-field v-model="deviceForm.location.name" label="Location Name *"
												prepend-icon="mdi-map-marker" variant="outlined" :rules="[rules.required]"
												hint="e.g., Office Building A - Floor 2" persistent-hint />
										</v-col>

										<v-col cols="12" md="6">
											<v-text-field v-model="deviceForm.location.coordinates.lat" label="Latitude"
												prepend-icon="mdi-crosshairs-gps" variant="outlined" type="number" step="any"
												:rules="[rules.latitude]" hint="GPS latitude coordinate" persistent-hint />
										</v-col>

										<v-col cols="12" md="6">
											<v-text-field v-model="deviceForm.location.coordinates.lng" label="Longitude"
												prepend-icon="mdi-crosshairs-gps" variant="outlined" type="number" step="any"
												:rules="[rules.longitude]" hint="GPS longitude coordinate" persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-btn variant="outlined" prepend-icon="mdi-crosshairs-gps" @click="getCurrentLocation"
												:loading="gettingLocation">
												Get Current Location
											</v-btn>
										</v-col>

										<v-col cols="12">
											<v-text-field v-model="deviceForm.location.altitude" label="Altitude (m)"
												prepend-icon="mdi-elevation-rise" variant="outlined" type="number"
												hint="Elevation above sea level in meters" persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-text-field v-model="deviceForm.location.zone" label="Zone/Area" prepend-icon="mdi-home-group"
												variant="outlined" hint="Building zone, room number, or area designation" persistent-hint />
										</v-col>
									</v-row>
								</v-form>
							</v-card-text>
						</v-card>
					</template>

					<template #item.3>
						<v-card flat>
							<v-card-title class="text-h6">Configuration</v-card-title>
							<v-card-text>
								<v-form ref="configForm" v-model="configValid">
									<v-row>
										<v-col cols="12" md="6">
											<v-text-field v-model="deviceForm.config.measurementInterval"
												label="Measurement Interval (seconds) *" prepend-icon="mdi-timer" variant="outlined"
												type="number" min="10" max="3600" :rules="[rules.required, rules.interval]"
												hint="How often the device takes measurements" persistent-hint />
										</v-col>

										<v-col cols="12" md="6">
											<v-text-field v-model="deviceForm.config.reportingInterval" label="Reporting Interval (seconds) *"
												prepend-icon="mdi-upload" variant="outlined" type="number" min="60" max="86400"
												:rules="[rules.required, rules.reportingInterval]" hint="How often the device sends data"
												persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-switch v-model="deviceForm.config.lowPowerMode" label="Enable Low Power Mode"
												prepend-icon="mdi-battery" color="primary"
												hint="Extends battery life but may reduce measurement frequency" persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-switch v-model="deviceForm.config.autoCalibration" label="Enable Auto Calibration"
												prepend-icon="mdi-auto-fix" color="primary"
												hint="Automatically calibrate sensors based on environmental conditions" persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-select v-model="deviceForm.config.dataRetention" label="Data Retention Period"
												prepend-icon="mdi-database" variant="outlined" :items="retentionPeriods"
												hint="How long to keep measurement data on the device" persistent-hint />
										</v-col>

										<v-col cols="12">
											<v-combobox v-model="deviceForm.config.tags" label="Tags" prepend-icon="mdi-tag-multiple"
												variant="outlined" multiple chips hint="Add tags to categorize and organize devices"
												persistent-hint />
										</v-col>
									</v-row>
								</v-form>
							</v-card-text>
						</v-card>
					</template>

					<template #item.4>
						<v-card flat>
							<v-card-title class="text-h6">Review & Confirm</v-card-title>
							<v-card-text>
								<v-alert type="info" variant="tonal" class="mb-4">
									<div class="text-subtitle2 mb-2">Review Device Configuration</div>
									<div class="text-body-2">
										Please review all the settings below before adding the device to your network.
									</div>
								</v-alert>

								<v-row>
									<v-col cols="12" md="6">
										<v-card variant="outlined">
											<v-card-title class="text-subtitle1">Device Info</v-card-title>
											<v-card-text>
												<div class="review-item">
													<strong>Name:</strong> {{ deviceForm.name }}
												</div>
												<div class="review-item">
													<strong>ID:</strong> {{ deviceForm.deviceId }}
												</div>
												<div class="review-item">
													<strong>Type:</strong> {{ deviceForm.type }}
												</div>
												<div v-if="deviceForm.description" class="review-item">
													<strong>Description:</strong> {{ deviceForm.description }}
												</div>
											</v-card-text>
										</v-card>
									</v-col>

									<v-col cols="12" md="6">
										<v-card variant="outlined">
											<v-card-title class="text-subtitle1">Location</v-card-title>
											<v-card-text>
												<div class="review-item">
													<strong>Name:</strong> {{ deviceForm.location.name }}
												</div>
												<div v-if="deviceForm.location.coordinates.lat" class="review-item">
													<strong>Coordinates:</strong>
													{{ deviceForm.location.coordinates.lat }}, {{ deviceForm.location.coordinates.lng }}
												</div>
												<div v-if="deviceForm.location.altitude" class="review-item">
													<strong>Altitude:</strong> {{ deviceForm.location.altitude }}m
												</div>
												<div v-if="deviceForm.location.zone" class="review-item">
													<strong>Zone:</strong> {{ deviceForm.location.zone }}
												</div>
											</v-card-text>
										</v-card>
									</v-col>

									<v-col cols="12">
										<v-card variant="outlined">
											<v-card-title class="text-subtitle1">Configuration</v-card-title>
											<v-card-text>
												<v-row>
													<v-col cols="6">
														<div class="review-item">
															<strong>Measurement Interval:</strong> {{ deviceForm.config.measurementInterval }}s
														</div>
														<div class="review-item">
															<strong>Reporting Interval:</strong> {{ deviceForm.config.reportingInterval }}s
														</div>
													</v-col>
													<v-col cols="6">
														<div class="review-item">
															<strong>Low Power Mode:</strong>
															{{ deviceForm.config.lowPowerMode ? 'Enabled' : 'Disabled' }}
														</div>
														<div class="review-item">
															<strong>Auto Calibration:</strong>
															{{ deviceForm.config.autoCalibration ? 'Enabled' : 'Disabled' }}
														</div>
													</v-col>
												</v-row>
												<div class="review-item">
													<strong>Data Retention:</strong> {{ deviceForm.config.dataRetention }}
												</div>
												<div v-if="deviceForm.config.tags.length" class="review-item">
													<strong>Tags:</strong> {{ deviceForm.config.tags.join(', ') }}
												</div>
											</v-card-text>
										</v-card>
									</v-col>
								</v-row>
							</v-card-text>
						</v-card>
					</template>
				</v-stepper>
			</v-card-text>

			<v-card-actions class="px-6 pb-4">
				<v-btn v-if="currentStep > 1" variant="outlined" @click="previousStep">
					Previous
				</v-btn>

				<v-spacer />

				<v-btn variant="text" @click="closeDialog">
					Cancel
				</v-btn>

				<v-btn v-if="currentStep < 4" color="primary" variant="flat" @click="nextStep" :disabled="!canProceed">
					Next
				</v-btn>

				<v-btn v-else color="primary" variant="flat" @click="addDevice" :loading="submitting">
					Add Device
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script setup lang="ts">
	import { ref, computed, watch } from 'vue'

	interface Props {
		modelValue: boolean
	}

	const props = defineProps<Props>()

	const emit = defineEmits<{
		'update:modelValue': [value: boolean]
		'add-device': [device: any]
	}>()

	const dialog = computed({
		get: () => props.modelValue,
		set: (value) => emit('update:modelValue', value)
	})

	const currentStep = ref(1)
	const submitting = ref(false)
	const gettingLocation = ref(false)

	// Form validation states
	const basicInfoValid = ref(false)
	const locationValid = ref(false)
	const configValid = ref(false)

	// Form references
	const basicInfoForm = ref()
	const locationForm = ref()
	const configForm = ref()

	const steps = [
		{ title: 'Basic Info', value: 1 },
		{ title: 'Location', value: 2 },
		{ title: 'Configuration', value: 3 },
		{ title: 'Review', value: 4 }
	]

	const deviceTypes = [
		{ title: 'Air Quality Sensor', value: 'air_quality' },
		{ title: 'Weather Station', value: 'weather' },
		{ title: 'Environmental Monitor', value: 'environmental' },
		{ title: 'Pollution Detector', value: 'pollution' },
		{ title: 'Indoor Air Monitor', value: 'indoor_air' },
		{ title: 'Custom Sensor', value: 'custom' }
	]

	const retentionPeriods = [
		{ title: '7 Days', value: '7d' },
		{ title: '30 Days', value: '30d' },
		{ title: '90 Days', value: '90d' },
		{ title: '1 Year', value: '1y' },
		{ title: 'Unlimited', value: 'unlimited' }
	]

	const deviceForm = ref({
		name: '',
		deviceId: '',
		type: '',
		description: '',
		location: {
			name: '',
			coordinates: {
				lat: null as number | null,
				lng: null as number | null
			},
			altitude: null as number | null,
			zone: ''
		},
		config: {
			measurementInterval: 60,
			reportingInterval: 300,
			lowPowerMode: false,
			autoCalibration: true,
			dataRetention: '30d',
			tags: [] as string[]
		}
	})

	const rules = {
		required: (value: any) => !!value || 'This field is required',
		deviceId: (value: string) => {
			if (!value) return 'Device ID is required'
			if (value.length < 6) return 'Device ID must be at least 6 characters'
			return true
		},
		latitude: (value: number | null) => {
			if (value === null || value === undefined) return true
			if (value < -90 || value > 90) return 'Latitude must be between -90 and 90'
			return true
		},
		longitude: (value: number | null) => {
			if (value === null || value === undefined) return true
			if (value < -180 || value > 180) return 'Longitude must be between -180 and 180'
			return true
		},
		interval: (value: number) => {
			if (!value) return 'Interval is required'
			if (value < 10) return 'Minimum interval is 10 seconds'
			if (value > 3600) return 'Maximum interval is 3600 seconds'
			return true
		},
		reportingInterval: (value: number) => {
			if (!value) return 'Reporting interval is required'
			if (value < 60) return 'Minimum reporting interval is 60 seconds'
			if (value > 86400) return 'Maximum reporting interval is 86400 seconds'
			if (value < deviceForm.value.config.measurementInterval) {
				return 'Reporting interval must be >= measurement interval'
			}
			return true
		}
	}

	const canProceed = computed(() => {
		switch (currentStep.value) {
			case 1:
				return basicInfoValid.value
			case 2:
				return locationValid.value
			case 3:
				return configValid.value
			case 4:
				return true
			default:
				return false
		}
	})

	const nextStep = async () => {
		let formValid = false

		switch (currentStep.value) {
			case 1:
				formValid = await basicInfoForm.value?.validate()
				break
			case 2:
				formValid = await locationForm.value?.validate()
				break
			case 3:
				formValid = await configForm.value?.validate()
				break
		}

		if (formValid?.valid !== false) {
			currentStep.value++
		}
	}

	const previousStep = () => {
		if (currentStep.value > 1) {
			currentStep.value--
		}
	}

	const getCurrentLocation = () => {
		if (!navigator.geolocation) {
			alert('Geolocation is not supported by this browser')
			return
		}

		gettingLocation.value = true

		navigator.geolocation.getCurrentPosition(
			(position) => {
				deviceForm.value.location.coordinates.lat = position.coords.latitude
				deviceForm.value.location.coordinates.lng = position.coords.longitude
				gettingLocation.value = false
			},
			(error) => {
				console.error('Error getting location:', error)
				alert('Failed to get current location')
				gettingLocation.value = false
			}
		)
	}

	const addDevice = async () => {
		submitting.value = true

		try {
			// Create device object
			const newDevice = {
				id: deviceForm.value.deviceId,
				name: deviceForm.value.name,
				type: deviceForm.value.type,
				description: deviceForm.value.description,
				location: {
					name: deviceForm.value.location.name,
					coordinates: deviceForm.value.location.coordinates.lat ? {
						lat: deviceForm.value.location.coordinates.lat,
						lng: deviceForm.value.location.coordinates.lng
					} : undefined,
					altitude: deviceForm.value.location.altitude,
					zone: deviceForm.value.location.zone
				},
				configuration: deviceForm.value.config,
				status: 'offline',
				batteryLevel: 100,
				signalStrength: 0,
				createdAt: new Date().toISOString()
			}

			// Emit the new device
			emit('add-device', newDevice)

			// Close dialog and reset form
			closeDialog()
		} catch (error) {
			console.error('Failed to add device:', error)
			alert('Failed to add device. Please try again.')
		} finally {
			submitting.value = false
		}
	}

	const handleDialogChange = (value: boolean) => {
		if (!value) {
			resetForm()
		}
	}

	const closeDialog = () => {
		dialog.value = false
	}

	const resetForm = () => {
		currentStep.value = 1
		deviceForm.value = {
			name: '',
			deviceId: '',
			type: '',
			description: '',
			location: {
				name: '',
				coordinates: {
					lat: null,
					lng: null
				},
				altitude: null,
				zone: ''
			},
			config: {
				measurementInterval: 60,
				reportingInterval: 300,
				lowPowerMode: false,
				autoCalibration: true,
				dataRetention: '30d',
				tags: []
			}
		}

		// Reset form validations
		basicInfoForm.value?.resetValidation()
		locationForm.value?.resetValidation()
		configForm.value?.resetValidation()
	}
</script>

<style scoped>
	.review-item {
		margin-bottom: 8px;
		padding: 4px 0;
	}

	.review-item:last-child {
		margin-bottom: 0;
	}
</style>
