/**
 * CopilotKit Cloudflare Bridge
 * The first production-ready integration between CopilotKit and Cloudflare Workers AI
 * 
 * @author Audrey Klammer
 * @version 1.0.0
 * @license MIT
 */

import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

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

// AI provider configurations
const AI_PROVIDERS = {
  cloudflare: (config: CopilotCloudflareConfig) => ({
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${config.accountId}/ai/v1`,
    apiKey: config.apiToken,
    defaultModel: config.model || '@cf/meta/llama-3.1-8b-instruct',
  }),
  cloudflareGateway: (config: CopilotCloudflareConfig) => ({
    baseURL: `https://gateway.ai.cloudflare.com/v1/${config.accountId}/${config.gatewayId}/workers-ai/v1`,
    apiKey: config.apiToken,
    defaultModel: config.model || '@cf/meta/llama-3.3-70b-instruct',
  }),
} as const;

// Model name mapping from OpenAI to Cloudflare
const MODEL_MAPPING: Record<string, string> = {
  'gpt-3.5-turbo': '@cf/meta/llama-3.1-8b-instruct',
  'gpt-4': '@cf/meta/llama-3.1-70b-instruct',
  'gpt-4-turbo': '@cf/meta/llama-3.3-70b-instruct',
  'gpt-4o': '@cf/meta/llama-3.3-70b-instruct',
  'gpt-4o-mini': '@cf/meta/llama-3.1-8b-instruct',
};

/**
 * Creates a Next.js API route handler for CopilotKit + Cloudflare integration
 */
export function createCopilotCloudflareHandler(config: CopilotCloudflareConfig) {
  const provider = config.useGateway && config.gatewayId 
    ? AI_PROVIDERS.cloudflareGateway(config)
    : AI_PROVIDERS.cloudflare(config);

  return async function POST(req: NextRequest): Promise<NextResponse> {
    try {
      const body: any = await req.json();
      
      if (config.debug) {
        console.log('[CopilotKit-Cloudflare] Request type:', body.operationName || 'REST');
      }

      // Handle modern CopilotKit (1.9.x) direct chat format
      if (body.messages && Array.isArray(body.messages)) {
        return handleDirectChat(body, provider, config);
      }
      
      // Handle modern CopilotKit GraphQL mutations
      if (body.operationName === 'generateCopilotResponse' && body.query && body.variables?.data) {
        return handleGraphQLMutation(body, provider, config);
      }
      
      // Handle legacy GraphQL queries
      if (body.query) {
        return handleLegacyGraphQL(body, provider, config);
      }
      
      // Handle REST API calls (fallback)
      return handleRestAPI(body, provider, config);
      
    } catch (error: any) {
      console.error('[CopilotKit-Cloudflare] Error:', error);
      
      if (error?.message?.includes('query')) {
        return NextResponse.json({
          errors: [{
            message: error?.message || 'Internal server error',
            extensions: { code: 'INTERNAL_SERVER_ERROR' }
          }]
        }, { status: 500 });
      }
      
      return NextResponse.json(
        { error: error?.message || 'Internal server error' },
        { status: 500 }
      );
    }
  };
}

async function handleDirectChat(body: any, provider: any, config: CopilotCloudflareConfig) {
  const client = createOpenAIClient(provider);
  let model = body.model || provider.defaultModel;
  
  if (MODEL_MAPPING[model]) {
    model = MODEL_MAPPING[model];
  }
  
  const completion = await client.chat.completions.create({
    model,
    messages: body.messages,
    temperature: config.temperature || 0.7,
    max_tokens: config.maxTokens || 1000,
    stream: body.stream || false,
  });
  
  return NextResponse.json(completion);
}

async function handleGraphQLMutation(body: any, provider: any, config: CopilotCloudflareConfig) {
  const data = body.variables.data;
  const messages = data.messages || [];
  
  // Extract conversation messages
  const conversationMessages = messages
    .filter((msg: any) => 
      msg.textMessage && 
      msg.textMessage.content && 
      msg.textMessage.content.trim().length > 0 &&
      msg.textMessage.role !== 'system'
    )
    .map((msg: any) => ({
      role: msg.textMessage.role,
      content: msg.textMessage.content.trim()
    }));
  
  if (conversationMessages.length === 0) {
    return NextResponse.json({
      data: {
        generateCopilotResponse: {
          threadId: data.threadId || 'default-thread',
          runId: 'default-run',
          messages: [{
            __typename: 'TextMessageOutput',
            id: `msg-${Date.now()}`,
            createdAt: new Date().toISOString(),
            content: ["Hello! I'm powered by Cloudflare AI. How can I help you today?"],
            role: 'assistant',
            status: { code: 'SUCCESS', __typename: 'SuccessMessageStatus' }
          }]
        }
      }
    });
  }

  const client = createOpenAIClient(provider);
  let model = provider.defaultModel;
  
  if (MODEL_MAPPING[model]) {
    model = MODEL_MAPPING[model];
  }
  
  const completion = await client.chat.completions.create({
    model,
    messages: conversationMessages,
    temperature: config.temperature || 0.7,
    max_tokens: config.maxTokens || 1000,
    stream: false,
  });
  
  const assistantMessage = completion.choices[0]?.message?.content || "I couldn't generate a response.";
  
  return NextResponse.json({
    data: {
      generateCopilotResponse: {
        threadId: data.threadId || 'default-thread',
        runId: `run-${Date.now()}`,
        extensions: {},
        status: { code: 'SUCCESS', __typename: 'BaseResponseStatus' },
        messages: [{
          __typename: 'TextMessageOutput',
          id: `msg-${Date.now()}`,
          createdAt: new Date().toISOString(),
          content: [assistantMessage],
          role: 'assistant',
          parentMessageId: null,
          status: { code: 'SUCCESS', __typename: 'SuccessMessageStatus' }
        }],
        metaEvents: []
      }
    }
  });
}

async function handleLegacyGraphQL(body: any, provider: any, config: CopilotCloudflareConfig) {
  const messages = body.variables?.messages || [];
  
  if (messages.length === 0) {
    return NextResponse.json({
      data: {
        copilotResponse: {
          message: "Hello! I'm powered by Cloudflare AI. How can I help you today?",
        }
      }
    });
  }
  
  const client = createOpenAIClient(provider);
  let model = body.variables?.model || provider.defaultModel;
  
  if (MODEL_MAPPING[model]) {
    model = MODEL_MAPPING[model];
  }
  
  const completion = await client.chat.completions.create({
    model,
    messages,
    temperature: config.temperature || 0.7,
    max_tokens: config.maxTokens || 1000,
    stream: false,
  });
  
  return NextResponse.json({
    data: {
      copilotResponse: {
        message: completion.choices[0]?.message?.content || "I couldn't generate a response.",
      }
    }
  });
}

async function handleRestAPI(body: any, provider: any, config: CopilotCloudflareConfig) {
  const messages = body.messages || [];
  
  if (!messages || messages.length === 0) {
    return NextResponse.json({
      id: 'init-' + Date.now(),
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: provider.defaultModel,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: "Hello! I'm powered by Cloudflare AI. How can I help you today?"
        },
        finish_reason: 'stop'
      }],
    });
  }
  
  let model = body.model || provider.defaultModel;
  if (MODEL_MAPPING[model]) {
    model = MODEL_MAPPING[model];
  }
  
  const client = createOpenAIClient(provider);
  const completion = await client.chat.completions.create({
    model,
    messages,
    temperature: config.temperature || 0.7,
    max_tokens: config.maxTokens || 1000,
    stream: false,
  });
  
  return NextResponse.json(completion);
}

function createOpenAIClient(provider: any) {
  return new OpenAI({
    apiKey: provider.apiKey,
    baseURL: provider.baseURL,
    defaultHeaders: {
      'Authorization': `Bearer ${provider.apiKey}`,
    },
  });
}

// Health check and OPTIONS handlers
export function createCopilotCloudflareOptions() {
  return function OPTIONS(req: NextRequest) {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  };
}

export function createCopilotCloudflareHealthCheck(config: CopilotCloudflareConfig) {
  return function GET(req: NextRequest) {
    const provider = config.useGateway && config.gatewayId 
      ? AI_PROVIDERS.cloudflareGateway(config)
      : AI_PROVIDERS.cloudflare(config);
      
    return NextResponse.json({
      status: 'ok',
      message: 'CopilotKit-Cloudflare Bridge API',
      baseURL: provider.baseURL,
      model: provider.defaultModel,
      gateway: config.useGateway || false,
      timestamp: new Date().toISOString(),
      documentation: 'The first production-ready integration between CopilotKit and Cloudflare Workers AI',
    });
  };
}

// Types are already exported above

// Default export
export default createCopilotCloudflareHandler;