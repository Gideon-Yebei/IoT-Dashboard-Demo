declare module 'leaflet-heatmap' {
	import * as L from 'leaflet'

	export interface HeatmapOverlayOptions {
		radius?: number
		maxOpacity?: number
		scaleRadius?: boolean
		useLocalExtrema?: boolean
		latField?: string
		lngField?: string
		valueField?: string
		gradient?: { [key: string]: string }
	}

	export class HeatmapOverlay extends L.Layer {
		constructor(options?: HeatmapOverlayOptions)
		setData(data: { max: number, data: Array<{ lat: number, lng: number, value: number }> }): void
		addData(data: Array<{ lat: number, lng: number, value: number }>): void
	}
}
