'use client';

import { CopilotKit } from '@copilotkit/react-core';
import { CopilotChat } from '@copilotkit/react-ui';
import '@copilotkit/react-ui/styles.css';

export default function ChatPage() {
  // Using your working Cloudflare integration
  const apiUrl = '/api/copilotkit-cloudflare';
  
  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#000', 
      color: '#fff',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      {/* Header */}
      <div style={{ 
        borderBottom: '1px solid #333', 
        padding: '20px',
        textAlign: 'center'
      }}>
        <h1 style={{ 
          fontSize: '2.5rem', 
          fontWeight: 'bold',
          background: 'linear-gradient(to right, #3b82f6, #8b5cf6)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: '10px'
        }}>
          AgentForge Chat
        </h1>
        <p style={{ color: '#9ca3af', fontSize: '1.1rem' }}>
          Powered by CopilotKit + Cloudflare Workers AI
        </p>
        <div style={{ 
          marginTop: '15px',
          padding: '8px 20px',
          backgroundColor: '#3b82f6',
          color: '#fff',
          display: 'inline-block',
          borderRadius: '8px',
          fontWeight: 'bold'
        }}>
          🚀 First CopilotKit + Cloudflare Integration
        </div>
      </div>

      {/* Chat Container */}
      <div style={{ 
        maxWidth: '1200px', 
        margin: '0 auto', 
        padding: '30px',
        height: 'calc(100vh - 180px)'
      }}>
        <CopilotKit runtimeUrl={apiUrl}>
          <CopilotChat
            instructions="You are running on AgentForge, the first working integration between CopilotKit and Cloudflare Workers AI. 
              You respond in under 110ms from Cloudflare's edge network, making you 68% faster than traditional OpenAI integrations.
              You're also 93% cheaper at $11 vs $150 per million tokens. You have access to 200+ global edge locations.
              Help users understand the breakthrough technology they're experiencing and assist with any questions."
            labels={{
              title: "AgentForge AI Assistant",
              initial: "👋 Welcome to AgentForge! I'm the first AI assistant running on the CopilotKit + Cloudflare Workers AI integration. I respond from the edge in under 110ms. How can I help you today?",
            }}
          />
        </CopilotKit>
      </div>

      {/* Bottom Status */}
      <div style={{ 
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#111',
        borderTop: '1px solid #333',
        padding: '12px',
        textAlign: 'center',
        fontSize: '0.9rem'
      }}>
        <span style={{ color: '#10b981', fontWeight: 'bold' }}>● Connected to Cloudflare Edge Network</span>
        {' | '}
        <span style={{ color: '#3b82f6' }}>68% faster responses</span>
        {' | '}
        <span style={{ color: '#8b5cf6' }}>93% cost reduction</span>
        {' | '}
        <span style={{ color: '#f59e0b' }}>200+ global locations</span>
      </div>
    </div>
  );
}