// Represents the full design or template JSON
export interface DesignTemplate {
	width: number;
	height: number;
	fonts: FontResource[];
	pages: DesignPage[];
}

// Represents a single page in the design
export interface DesignPage {
	id: string;
	children: DesignElement[];
}

// Represents any editable element on the page (text, image, shape, etc.)
export interface DesignElement {
	id: string;
	type: string; // e.g. "text", "image", "shape"
	name: string;
	opacity: number;
	visible: boolean;
	selectable: boolean;
	removable: boolean;
	alwaysOnTop: boolean;
	showInExport: boolean;

	x: number;
	y: number;
	width: number;
	height: number;
	rotation: number;

	draggable: boolean;
	resizable: boolean;
	contentEditable: boolean;
	styleEditable: boolean;

	// Visual effects
	animations: AnimationData[];
	blurEnabled: boolean;
	blurRadius: number;
	brightnessEnabled: boolean;
	brightness: number;
	sepiaEnabled: boolean;
	grayscaleEnabled: boolean;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	filters: Record<string, any>;
	shadowEnabled: boolean;
	shadowBlur: number;
	shadowOffsetX: number;
	shadowOffsetY: number;
	shadowColor: string;
	shadowOpacity: number;

	//Image-specific properties
	src?: string;

	// Text-specific properties
	text?: string;
	placeholder?: string;
	fontSize?: number;
	fontFamily?: string;
	fontStyle?: string;
	fontWeight?: string;
	textDecoration?: string;
	textTransform?: string;
	fill?: string;
	align?: string;
	verticalAlign?: string;
	strokeWidth?: number;
	stroke?: string;
	lineHeight?: number;
	letterSpacing?: number;

	// Background
	backgroundEnabled?: boolean;
	backgroundColor?: string;
	backgroundOpacity?: number;
	backgroundCornerRadius?: number;
	backgroundPadding?: number;

	// Curve text
	curveEnabled?: boolean;
	curvePower?: number;
}

// Represents font metadata
export interface FontResource {
	name?: string;
	url?: string;
	family?: string;
	weight?: string | number;
	style?: string;
}

// Represents animation info
export interface AnimationData {
	type?: string;
	duration?: number;
	delay?: number;
	easing?: string;
}
