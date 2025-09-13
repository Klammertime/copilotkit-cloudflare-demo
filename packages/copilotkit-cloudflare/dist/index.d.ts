/**
 * CopilotKit Cloudflare Bridge
 * The first production-ready integration between CopilotKit and Cloudflare Workers AI
 *
 * @author Audrey Klammer
 * @version 1.0.0
 * @license MIT
 */
import { NextRequest, NextResponse } from 'next/server';
export interface CopilotCloudflareConfig {
    /** Cloudflare API token */
    apiToken: string;
    /** Cloudflare account ID */
    accountId: string;
    /** AI model to use (defaults to Llama 3.1 8B) */
    model?: string;
    /** Use Cloudflare AI Gateway for caching and observability */
    useGateway?: boolean;
    /** AI Gateway ID (required if useGateway is true) */
    gatewayId?: string;
    /** Temperature for AI responses (0-1) */
    temperature?: number;
    /** Maximum tokens in response */
    maxTokens?: number;
    /** Enable debug logging */
    debug?: boolean;
}
/**
 * Creates a Next.js API route handler for CopilotKit + Cloudflare integration
 */
export declare function createCopilotCloudflareHandler(config: CopilotCloudflareConfig): (req: NextRequest) => Promise<NextResponse>;
export declare function createCopilotCloudflareOptions(): (req: NextRequest) => Response;
export declare function createCopilotCloudflareHealthCheck(config: CopilotCloudflareConfig): (req: NextRequest) => NextResponse<{
    status: string;
    message: string;
    baseURL: string;
    model: string;
    gateway: boolean;
    timestamp: string;
    documentation: string;
}>;
export default createCopilotCloudflareHandler;
