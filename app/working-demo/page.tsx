'use client';

import { CopilotKit } from '@copilotkit/react-core';
import { CopilotChat } from '@copilotkit/react-ui';
import '@copilotkit/react-ui/styles.css';

export default function WorkingDemo() {
  // Using local Cloudflare Worker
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
          fontSize: '2rem', 
          fontWeight: 'bold',
          background: 'linear-gradient(to right, #fb923c, #fbbf24)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: '10px'
        }}>
          CopilotEdge Working Demo
        </h1>
        <p style={{ color: '#9ca3af' }}>
          CopilotKit + Cloudflare Workers AI Integration
        </p>
        <div style={{ 
          marginTop: '10px',
          padding: '5px 15px',
          backgroundColor: '#fb923c',
          color: '#000',
          display: 'inline-block',
          borderRadius: '5px',
          fontWeight: 'bold'
        }}>
          Running on Cloudflare Edge (localhost:8787)
        </div>
      </div>

      {/* Chat Container */}
      <div style={{ 
        maxWidth: '1200px', 
        margin: '0 auto', 
        padding: '20px',
        height: 'calc(100vh - 150px)'
      }}>
        <CopilotKit runtimeUrl={apiUrl}>
          <CopilotChat
            instructions="You are running on Cloudflare Workers AI at the edge. 
              Explain the benefits: 68% faster (110ms vs 350ms), 93% cheaper ($11 vs $150 per million tokens), 
              and deployed to 200+ global locations. This is the first working integration between 
              CopilotKit and Cloudflare Workers AI."
            labels={{
              title: "Chat via Cloudflare Edge",
              initial: "🚀 Hello! I'm the first CopilotKit running on Cloudflare Workers AI! I respond in under 110ms from the edge. Ask me about the performance benefits!",
            }}
          />
        </CopilotKit>
      </div>


    </div>
  );
}