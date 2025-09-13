/**
 * CopilotKit API Route with Cloudflare AI Integration
 * Demonstrates the untapped potential of CopilotKit + Cloudflare Workers AI
 */

import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

// Configuration for different AI providers
const AI_PROVIDERS = {
  openai: {
    baseURL: 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY,
    defaultModel: 'gpt-4o-mini',
  },
  cloudflare: {
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1`,
    apiKey: process.env.CLOUDFLARE_API_TOKEN,
    defaultModel: '@cf/meta/llama-3.1-8b-instruct',
  },
  cloudflareGateway: {
    baseURL: `https://gateway.ai.cloudflare.com/v1/${process.env.CLOUDFLARE_ACCOUNT_ID}/${process.env.CLOUDFLARE_GATEWAY_ID}/workers-ai/v1`,
    apiKey: process.env.CLOUDFLARE_API_TOKEN,
    defaultModel: '@cf/meta/llama-3.3-70b-instruct', // Use function-calling capable model
  },
  // Local Cloudflare Worker for testing
  localWorker: {
    baseURL: 'http://localhost:8787/v1',
    apiKey: 'local-dev-key',
    defaultModel: '@cf/meta/llama-3.1-8b-instruct',
  },
} as const;

// Model name mapping from OpenAI to Cloudflare
const MODEL_MAPPING: Record<string, string> = {
  'gpt-3.5-turbo': '@cf/meta/llama-3.1-8b-instruct',
  'gpt-4': '@cf/meta/llama-3.1-70b-instruct',
  'gpt-4-turbo': '@cf/meta/llama-3.3-70b-instruct',
  'gpt-4o': '@cf/meta/llama-3.3-70b-instruct',
  'gpt-4o-mini': '@cf/meta/llama-3.1-8b-instruct',
};

// Get the active provider from environment or default to OpenAI
const ACTIVE_PROVIDER = (process.env.AI_PROVIDER || 'openai') as keyof typeof AI_PROVIDERS;

// Create streaming response for CopilotKit GraphQL @stream directives
async function createStreamingResponse(client: OpenAI, model: string, messages: any[], data: any) {
  const runId = `run-${Date.now()}`;
  const messageId = `msg-${Date.now()}`;
  const threadId = data.threadId || 'default-thread';
  
  // Starting streaming response for ${model}
  
  try {
    // Call Cloudflare AI with streaming
    const stream = await client.chat.completions.create({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 1000,
      stream: true,
    });
    
    let fullContent = '';
    
    // Collect all chunks first to avoid JSON parsing issues
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullContent += content;
      }
    }
    
    // Collected full response: ${fullContent.length} chars
    
    // Return single, complete GraphQL response (no streaming for now)
    const response = {
      data: {
        generateCopilotResponse: {
          threadId,
          runId,
          extensions: {},
          status: { code: 'SUCCESS', __typename: 'BaseResponseStatus' },
          messages: [{
            __typename: 'TextMessageOutput',
            id: messageId,
            createdAt: new Date().toISOString(),
            content: [fullContent],
            role: 'assistant',
            parentMessageId: null,
            status: { code: 'SUCCESS', __typename: 'SuccessMessageStatus' }
          }],
          metaEvents: []
        }
      }
    };
    
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
    
  } catch (error) {
    // Streaming error logged
    return new Response(JSON.stringify({
      errors: [{
        message: (error as Error)?.message || 'Streaming failed',
        extensions: { code: 'STREAMING_ERROR' }
      }]
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      }
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: any = await req.json();
    const provider = AI_PROVIDERS[ACTIVE_PROVIDER];
    
    // Using provider: ${ACTIVE_PROVIDER}
    // Base URL: ${provider.baseURL}
    
    // Handle modern CopilotKit (1.9.x) direct chat format
    if (body.messages && Array.isArray(body.messages)) {
      // Modern CopilotKit format detected
      
      // Map model names if using Cloudflare
      let model: string = body.model || provider.defaultModel;
      if (ACTIVE_PROVIDER !== 'openai' && MODEL_MAPPING[model]) {
        // Mapping model ${model} to ${MODEL_MAPPING[model]}
        model = MODEL_MAPPING[model];
      }
      
      // Create the appropriate client
      const client = new OpenAI({
        apiKey: provider.apiKey!,
        baseURL: provider.baseURL,
        defaultHeaders: ACTIVE_PROVIDER.includes('cloudflare') ? {
          'Authorization': `Bearer ${provider.apiKey}`,
        } : undefined,
      });
      
      // Make the completion request
      // Sending request to ${provider.baseURL}/chat/completions
      const completion = await client.chat.completions.create({
        model,
        messages: body.messages,
        temperature: body.temperature || 0.7,
        max_tokens: body.max_tokens || 1000,
        stream: body.stream || false,
      });
      
      // Response received successfully
      
      // Return OpenAI format directly
      return NextResponse.json(completion);
    }
    
    // Handle modern CopilotKit GraphQL mutations (1.9.x)
    else if (body.operationName === 'generateCopilotResponse' && body.query && body.variables?.data) {
      // Modern CopilotKit GraphQL mutation detected
      
      const data = body.variables.data;
      const messages = data.messages || [];
      
      // Extract the actual conversation messages (filter out empty/broken messages)
      const conversationMessages = messages
        .filter((msg: any) => 
          msg.textMessage && 
          msg.textMessage.content && 
          msg.textMessage.content.trim().length > 0 &&
          msg.textMessage.role !== 'system' // Skip system prompts for cleaner conversation
        )
        .map((msg: any) => ({
          role: msg.textMessage.role,
          content: msg.textMessage.content.trim()
        }));
      
      // Extracted ${conversationMessages.length} messages
      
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

      // Create AI client
      let model: string = provider.defaultModel;
      if (ACTIVE_PROVIDER !== 'openai' && MODEL_MAPPING[model]) {
        // Mapping model ${model} to ${MODEL_MAPPING[model]}
        model = MODEL_MAPPING[model];
      }
      
      const client = new OpenAI({
        apiKey: provider.apiKey!,
        baseURL: provider.baseURL,
        defaultHeaders: ACTIVE_PROVIDER.includes('cloudflare') ? {
          'Authorization': `Bearer ${provider.apiKey}`,
        } : undefined,
      });
      
      // Check if streaming is requested (CopilotKit uses @stream directives)
      const isStreamingRequested = body.query.includes('@stream');
      
      // Calling AI with ${conversationMessages.length} messages (streaming: ${isStreamingRequested})
      
      if (isStreamingRequested) {
        // Return streaming response for CopilotKit
        return createStreamingResponse(client, model, conversationMessages, data);
      } else {
        // Non-streaming response (fallback)
        const completion = await client.chat.completions.create({
          model,
          messages: conversationMessages,
          temperature: 0.7,
          max_tokens: 1000,
          stream: false,
        });
        
        const assistantMessage = completion.choices[0]?.message?.content || "I couldn't generate a response.";
        // Generated response: ${assistantMessage.substring(0, 100)}...
        
        // Return in the expected GraphQL mutation response format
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
    }
    
    // Handle legacy GraphQL queries from older CopilotKit versions
    else if (body.query) {
      const messages = body.variables?.messages || [];
      
      if (messages.length === 0) {
        return NextResponse.json({
          data: {
            copilotResponse: {
              message: `Hello! I'm powered by ${ACTIVE_PROVIDER === 'openai' ? 'OpenAI' : 'Cloudflare AI'}. How can I help you today?`,
            }
          }
        });
      }
      
      // Map model names if using Cloudflare
      let model: string = body.variables?.model || provider.defaultModel;
      if (ACTIVE_PROVIDER !== 'openai' && MODEL_MAPPING[model]) {
        // Mapping model ${model} to ${MODEL_MAPPING[model]}
        model = MODEL_MAPPING[model];
      }
      
      // Create the appropriate client
      const client = new OpenAI({
        apiKey: provider.apiKey!,
        baseURL: provider.baseURL,
        defaultHeaders: ACTIVE_PROVIDER.includes('cloudflare') ? {
          'Authorization': `Bearer ${provider.apiKey}`,
        } : undefined,
      });
      
      // Make the completion request
      // Sending request to ${provider.baseURL}/chat/completions
      const completion = await client.chat.completions.create({
        model,
        messages,
        temperature: body.variables?.temperature || 0.7,
        max_tokens: body.variables?.maxTokens || 1000,
        stream: false,
      });
      
      // Response received successfully
      
      // Return GraphQL response format (clean, matching /api/copilotkit)
      return NextResponse.json({
        data: {
          copilotResponse: {
            message: completion.choices[0]?.message?.content || "I couldn't generate a response.",
          }
        }
      });
    }
    
    // Handle REST API calls (fallback)
    const messages = body.messages || [];
    
    if (!messages || messages.length === 0) {
      return NextResponse.json({
        id: 'init-' + Date.now(),
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: provider.defaultModel,
        provider: ACTIVE_PROVIDER,
        choices: [{
          index: 0,
          message: {
            role: 'assistant',
            content: `Hello! I'm powered by ${ACTIVE_PROVIDER === 'openai' ? 'OpenAI' : 'Cloudflare AI'}. How can I help you today?`
          },
          finish_reason: 'stop'
        }],
      });
    }
    
    // Map model names for Cloudflare
    let model: string = body.model || provider.defaultModel;
    if (ACTIVE_PROVIDER !== 'openai' && MODEL_MAPPING[model]) {
      model = MODEL_MAPPING[model];
    }
    
    const client = new OpenAI({
      apiKey: provider.apiKey!,
      baseURL: provider.baseURL,
      defaultHeaders: ACTIVE_PROVIDER.includes('cloudflare') ? {
        'Authorization': `Bearer ${provider.apiKey}`,
      } : undefined,
    });
    
    const completion = await client.chat.completions.create({
      model,
      messages,
      temperature: body.temperature || 0.7,
      max_tokens: body.max_tokens || 1000,
      stream: false,
    });
    
    // Add provider info to response
    const response = {
      ...completion,
      provider: ACTIVE_PROVIDER,
    };
    
    return NextResponse.json(response);
    
  } catch (error: any) {
    // Error with provider logged
    
    // Handle GraphQL errors
    if (error?.message?.includes('query')) {
      return NextResponse.json({
        errors: [{
          message: error?.message || 'Internal server error',
          provider: ACTIVE_PROVIDER,
          extensions: {
            code: 'INTERNAL_SERVER_ERROR'
          }
        }]
      }, { status: 500 });
    }
    
    // Regular error response
    return NextResponse.json(
      { 
        error: error?.message || 'Internal server error',
        provider: ACTIVE_PROVIDER,
        details: error?.response?.data,
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(req: NextRequest) {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

// Health check with provider info
export async function GET(req: NextRequest) {
  const provider = AI_PROVIDERS[ACTIVE_PROVIDER];
  
  return NextResponse.json({
    status: 'ok',
    message: 'CopilotKit-Cloudflare Bridge API',
    provider: ACTIVE_PROVIDER,
    baseURL: provider.baseURL,
    model: provider.defaultModel,
    timestamp: new Date().toISOString(),
    documentation: 'This API demonstrates the untapped potential of integrating CopilotKit with Cloudflare Workers AI',
  });
}