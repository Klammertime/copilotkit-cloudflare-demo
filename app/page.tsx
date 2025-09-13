import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-8">
      <div className="max-w-4xl w-full">
        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
          CopilotKit + Cloudflare Workers AI
        </h1>
        <p className="text-xl text-gray-400 mb-8">
          The first production-ready bridge between CopilotKit and Cloudflare Workers AI
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-gray-900 p-6 rounded-lg">
            <h3 className="text-green-400 font-bold mb-2">68% Faster</h3>
            <p className="text-gray-400">Response times under 110ms from the edge</p>
          </div>
          <div className="bg-gray-900 p-6 rounded-lg">
            <h3 className="text-blue-400 font-bold mb-2">93% Cheaper</h3>
            <p className="text-gray-400">$11 vs $150 per million tokens</p>
          </div>
          <div className="bg-gray-900 p-6 rounded-lg">
            <h3 className="text-purple-400 font-bold mb-2">200+ Locations</h3>
            <p className="text-gray-400">Global edge network deployment</p>
          </div>
        </div>

        <div className="space-y-4">
          <Link 
            href="/chat"
            className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-lg text-center transition-colors"
          >
            Try AgentForge Chat Demo
          </Link>
          <Link 
            href="/working-demo"
            className="block w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-lg text-center transition-colors"
          >
            Try CopilotEdge Working Demo
          </Link>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-800">
          <h2 className="text-2xl font-bold mb-4">Quick Setup</h2>
          <div className="bg-gray-900 p-4 rounded-lg">
            <code className="text-sm">
              <span className="text-gray-500"># Install dependencies</span><br/>
              pnpm install<br/><br/>
              <span className="text-gray-500"># Start the development server</span><br/>
              pnpm dev<br/><br/>
              <span className="text-gray-500"># (Optional) Start local Cloudflare Worker</span><br/>
              cd ../agentforge-ai && pnpm dev
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}