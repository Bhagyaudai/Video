import { NextResponse } from "next/server";

export async function GET() {
  const doc = {
    openapi: "3.0.3",
    info: {
      title: "AI Music Video Studio API",
      version: "1.0.0",
      description:
        "REST API for uploading music, analyzing songs, generating storyboards, rendering scenes across multiple AI providers, and merging cinematic music videos with FFmpeg.",
    },
    servers: [
      {
        url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      },
    ],
    tags: [
      { name: "Health" },
      { name: "Projects" },
      { name: "Upload" },
      { name: "Characters" },
      { name: "Assets" },
      { name: "Payments" },
      { name: "Jobs" },
      { name: "Admin" },
    ],
    paths: {
      "/api/health": {
        get: {
          tags: ["Health"],
          summary: "Health check",
          responses: {
            "200": {
              description: "Healthy or degraded",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      status: { type: "string" },
                      checks: { type: "object" },
                      timestamp: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/projects": {
        get: {
          tags: ["Projects"],
          summary: "List projects",
          responses: { "200": { description: "OK" } },
        },
        post: {
          tags: ["Projects"],
          summary: "Create project",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateProject" },
              },
            },
          },
          responses: { "201": { description: "Created" } },
        },
      },
      "/api/projects/{id}": {
        get: {
          tags: ["Projects"],
          summary: "Get project",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "OK" } },
        },
        patch: {
          tags: ["Projects"],
          summary: "Update project",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "OK" } },
        },
        delete: {
          tags: ["Projects"],
          summary: "Delete project",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/upload": {
        post: {
          tags: ["Upload"],
          summary: "Upload asset (multipart/form-data)",
          responses: { "201": { description: "Uploaded" } },
        },
      },
      "/api/projects/{id}/analyze": {
        post: {
          tags: ["Projects"],
          summary: "Analyze project music into chapters",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "Queued" } },
        },
      },
      "/api/projects/{id}/story": {
        post: {
          tags: ["Projects"],
          summary: "Generate storyboard from music analysis",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "Queued" } },
        },
      },
      "/api/projects/{id}/generate": {
        post: {
          tags: ["Projects"],
          summary: "Start video generation pipeline",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/StartGeneration" },
              },
            },
          },
          responses: { "200": { description: "Queued" } },
        },
      },
      "/api/projects/{id}/merge": {
        post: {
          tags: ["Projects"],
          summary: "Merge completed scene clips with FFmpeg",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "Queued" } },
        },
      },
      "/api/projects/{id}/editor": {
        post: {
          tags: ["Projects"],
          summary: "Autosave, undo, redo, or snapshot editor state",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/projects/{id}/scenes/{sceneId}": {
        get: {
          tags: ["Projects"],
          summary: "Get scene",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "sceneId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "OK" } },
        },
        patch: {
          tags: ["Projects"],
          summary: "Update scene prompt/timing",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "sceneId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "OK" } },
        },
        post: {
          tags: ["Projects"],
          summary: "Regenerate, duplicate, or split scene",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "sceneId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "OK" } },
        },
        delete: {
          tags: ["Projects"],
          summary: "Delete scene",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "sceneId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/characters": {
        get: {
          tags: ["Characters"],
          summary: "List characters",
          responses: { "200": { description: "OK" } },
        },
        post: {
          tags: ["Characters"],
          summary: "Create character with consistency lock",
          requestBody: {
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateCharacter" },
              },
            },
          },
          responses: { "201": { description: "Created" } },
        },
      },
      "/api/assets": {
        get: {
          tags: ["Assets"],
          summary: "List assets",
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/payments": {
        get: {
          tags: ["Payments"],
          summary: "List credit packs",
          responses: { "200": { description: "OK" } },
        },
        post: {
          tags: ["Payments"],
          summary: "Create Stripe checkout or demo credit grant",
          requestBody: {
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Checkout" },
              },
            },
          },
          responses: { "200": { description: "Checkout session or demo grant" } },
        },
      },
      "/api/jobs": {
        get: {
          tags: ["Jobs"],
          summary: "List jobs",
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/admin/analytics": {
        get: {
          tags: ["Admin"],
          summary: "Admin analytics",
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/admin/users": {
        get: {
          tags: ["Admin"],
          summary: "List users",
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/admin/credits": {
        get: {
          tags: ["Admin"],
          summary: "Credit ledger",
          responses: { "200": { description: "OK" } },
        },
        post: {
          tags: ["Admin"],
          summary: "Grant or deduct credits",
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/admin/jobs": {
        get: {
          tags: ["Admin"],
          summary: "All jobs",
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/admin/providers": {
        get: {
          tags: ["Admin"],
          summary: "Provider status",
          responses: { "200": { description: "OK" } },
        },
        patch: {
          tags: ["Admin"],
          summary: "Update provider config",
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/admin/logs": {
        get: {
          tags: ["Admin"],
          summary: "System logs",
          responses: { "200": { description: "OK" } },
        },
      },
      "/api/webhooks/stripe": {
        post: {
          tags: ["Payments"],
          summary: "Stripe webhook",
          responses: { "200": { description: "Received" } },
        },
      },
      "/api/webhooks/provider": {
        post: {
          tags: ["Jobs"],
          summary: "AI provider webhook",
          responses: { "200": { description: "OK" } },
        },
      },
    },
    components: {
      schemas: {
        CreateProject: {
          type: "object",
          required: ["title"],
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            prompt: { type: "string" },
            lyrics: { type: "string" },
            aspectRatio: {
              type: "string",
              enum: ["16:9", "9:16", "1:1", "4:5"],
            },
            provider: {
              type: "string",
              enum: [
                "MOCK",
                "VEO",
                "RUNWAY",
                "KLING",
                "PIXVERSE",
                "HAILUO",
                "PIKA",
                "LTX",
                "WAN",
              ],
            },
          },
        },
        CreateCharacter: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            referenceUrls: { type: "array", items: { type: "string" } },
            faceDescription: { type: "string" },
            clothing: { type: "string" },
            hijab: { type: "string" },
            hairstyle: { type: "string" },
            accessories: { type: "string" },
            colors: { type: "string" },
            proportions: { type: "string" },
          },
        },
        StartGeneration: {
          type: "object",
          properties: {
            sceneIds: { type: "array", items: { type: "string" } },
            provider: { type: "string" },
          },
        },
        Checkout: {
          type: "object",
          required: ["packId"],
          properties: {
            packId: { type: "string", enum: ["starter", "pro", "studio"] },
          },
        },
      },
      securitySchemes: {
        cookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "better-auth.session_token",
        },
      },
    },
  };

  return NextResponse.json(doc);
}
