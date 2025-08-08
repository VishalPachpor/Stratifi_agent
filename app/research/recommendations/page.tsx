'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useResearchStore, Protocol } from '@/lib/stores/research-store';
import { GlassPanel } from '@/components/ui/glass-panel';
import { DashboardCard } from '@/components/ui/dashboard-card';
import { Recommendation } from '@/lib/types/research';
import { mockRecommendations } from '@/lib/data';

export default function RecommendationsPage() {
  const { protocols } = useResearchStore();
  const [loading, setLoading] = useState(true);

  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'all' | Recommendation['type']>('all');

  useEffect(() => {
    setRecommendations(mockRecommendations);
    setLoading(false);
  }, []);

  // Filter recommendations by type
  const filteredRecommendations = selectedCategory === 'all'
    ? recommendations
    : recommendations.filter(rec => rec.type === selectedCategory);

  return (
    <div className="container mx-auto p-4 space-y-6">
              <h1 className="text-3xl font-normal mb-6 text-gradient-primary">Protocol Recommendations</h1>

      {/* Recommendation filters */}
      <div className="flex flex-wrap gap-2">
        <button
          className={`px-4 py-2 rounded-full transition-colors ${selectedCategory === 'all'
            ? 'bg-primary-500 text-white'
            : 'bg-white/5 hover:bg-white/10'
            }`}
          onClick={() => setSelectedCategory('all')}
        >
          All
        </button>
        <button
          className={`px-4 py-2 rounded-full transition-colors ${selectedCategory === 'diversification'
            ? 'bg-primary-500 text-white'
            : 'bg-white/5 hover:bg-white/10'
            }`}
          onClick={() => setSelectedCategory('diversification')}
        >
          Diversification
        </button>
        <button
          className={`px-4 py-2 rounded-full transition-colors ${selectedCategory === 'yield'
            ? 'bg-primary-500 text-white'
            : 'bg-white/5 hover:bg-white/10'
            }`}
          onClick={() => setSelectedCategory('yield')}
        >
          Yield
        </button>
        <button
          className={`px-4 py-2 rounded-full transition-colors ${selectedCategory === 'risk'
            ? 'bg-primary-500 text-white'
            : 'bg-white/5 hover:bg-white/10'
            }`}
          onClick={() => setSelectedCategory('risk')}
        >
          Risk
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <DashboardCard key={i} title="" loading={true} className="h-64" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredRecommendations.map(rec => (
            <RecommendationCard key={rec.id} recommendation={rec} />
          ))}
        </div>
      )}
    </div>
  );
}

function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  const [expanded, setExpanded] = useState(false);

  const getImpactColor = (impact: Recommendation['impact']) => {
    switch (impact) {
      case 'high': return 'bg-red-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <DashboardCard
      title={recommendation.title}
      accent="secondary"
      action={
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 text-xs rounded-full text-white ${getImpactColor(recommendation.impact)}`}>
            {recommendation.impact}
          </span>
        </div>
      }
    >
      <div className="p-1">
        <p className="text-sm text-white/80 mb-4">{recommendation.description}</p>

        <div className="space-y-3">
          {recommendation.protocols.map((protocol: Protocol) => (
            <GlassPanel key={protocol.id} className="p-3">
              <div className="flex items-center">
                {protocol.logoUrl && (
                  <Image
                    src={protocol.logoUrl}
                    alt={`${protocol.name} logo`}
                    width={40}
                    height={40}
                    className="rounded-full"
                  />
                )}
                <div>
                  <div className="font-medium">{protocol.name}</div>
                  <div className="flex items-center space-x-2 text-xs text-white/60">
                    <span>{protocol.category}</span>
                    <span>•</span>
                    <span>{protocol.chainName}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-2">
                <div>
                  <div className="text-xs text-white/60">APY</div>
                  <div className="font-medium text-success">{(protocol.apy || 0).toFixed(1)}%</div>
                </div>
                <div>
                  <div className="text-xs text-white/60">Risk Score</div>
                  <div className="font-medium">{(protocol.riskScore || 0).toFixed(1)}/10</div>
                </div>
                <div>
                  <div className="text-xs text-white/60">TVL</div>
                  <div className="font-medium">${((protocol.tvl || 0) / 1e9).toFixed(1)}B</div>
                </div>
              </div>

              <div className="mt-3 flex justify-between">
                <button className="text-xs px-3 py-1 bg-primary-500/20 rounded hover:bg-primary-500/30 transition-colors">
                  View Details
                </button>
                <button className="text-xs px-3 py-1 bg-secondary-500/20 rounded hover:bg-secondary-500/30 transition-colors">
                  Add to Portfolio
                </button>
              </div>
            </GlassPanel>
          ))}
        </div>

        {/* Reasoning & Analysis (Expandable) */}
        <div className="mt-4">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center text-sm text-white/60 hover:text-white/80"
          >
            <span className="mr-2">{expanded ? '−' : '+'}</span>
            <span>Analysis & Reasoning</span>
          </button>

          {expanded && (
            <div className="mt-4 p-4 bg-white/5 rounded-lg">
              <p className="text-sm">{recommendation.reasoning}</p>

              {recommendation.type === 'diversification' && (
                <div className="mt-3 text-sm">
                  <h4 className="font-medium mb-1">Expected Benefits:</h4>
                  <ul className="list-disc pl-4 space-y-1 text-white/70">
                    <li>Reduced correlation between assets</li>
                    <li>Better protection against protocol-specific risks</li>
                    <li>More balanced exposure across DeFi categories</li>
                  </ul>
                </div>
              )}

              {recommendation.type === 'yield' && (
                <div className="mt-3 text-sm">
                  <h4 className="font-medium mb-1">Expected Benefits:</h4>
                  <ul className="list-disc pl-4 space-y-1 text-white/70">
                    <li>Potential APY increase of 2-5%</li>
                    <li>Access to auto-compounding strategies</li>
                    <li>Optimization of capital efficiency</li>
                  </ul>
                </div>
              )}

              {recommendation.type === 'risk' && (
                <div className="mt-3 text-sm">
                  <h4 className="font-medium mb-1">Expected Benefits:</h4>
                  <ul className="list-disc pl-4 space-y-1 text-white/70">
                    <li>Reduced smart contract vulnerability exposure</li>
                    <li>Increase in audited protocol allocation</li>
                    <li>Lower overall portfolio volatility</li>
                  </ul>
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <button className="px-4 py-2 bg-primary-500/30 rounded-full hover:bg-primary-500/40 transition-colors text-sm">
                  Implement Recommendation
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardCard>
  );
}
