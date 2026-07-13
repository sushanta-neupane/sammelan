import {
	OpenAPIRegistry,
	OpenApiGeneratorV3,
} from "@asteasolutions/zod-to-openapi";
import { authRegistry } from "@/api/auth/auth.route";
import { collaboratorRegistry } from "@/api/collaborator/collaborator.route";
import { eventRegistry } from "@/api/event/event.route";
import { questionRegistry } from "@/api/event-registration/question.route";
import { registrationRegistry } from "@/api/event-registration/registration.route";
import { healthCheckRegistry } from "@/api/healthCheck/healthCheckRouter";
import { paymentRegistry } from "@/api/payment/payment.route";
import { ticketRegistry } from "@/api/ticket/ticket.route";
import { wishlistRegistry } from "@/api/wishlist/wishlist.route";

export type OpenAPIDocument = ReturnType<
	OpenApiGeneratorV3["generateDocument"]
>;

export function generateOpenAPIDocument(): OpenAPIDocument {
	const registry = new OpenAPIRegistry([
		healthCheckRegistry,
		authRegistry,
		eventRegistry,
		registrationRegistry,
		questionRegistry,
		ticketRegistry,
		wishlistRegistry,
		collaboratorRegistry,
		paymentRegistry,
	]);

	// Register the bearer token security scheme on the merged registry so
	// Swagger UI renders the global 🔒 Authorize button.
	registry.registerComponent("securitySchemes", "bearerAuth", {
		type: "http",
		scheme: "bearer",
		bearerFormat: "JWT",
		description: "Enter your JWT token (without 'Bearer ' prefix)",
	});

	const generator = new OpenApiGeneratorV3(registry.definitions);

	return generator.generateDocument({
		openapi: "3.0.0",
		info: {
			version: "1.0.0",
			title: "Sammelan API",
		},
		externalDocs: {
			description: "View the raw OpenAPI Specification in JSON format",
			url: "/swagger.json",
		},
		// Apply bearer auth globally; public endpoints override with security: []
		security: [{ bearerAuth: [] }],
	});
}
