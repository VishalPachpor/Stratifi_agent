import { MarketInsight, Recommendation } from "./types/research";

export const mockRecommendations: Recommendation[] = [
    {
        id: '1',
        type: 'diversification',
        title: 'Improve Portfolio Diversification',
        description: 'Add exposure to DEX protocols to diversify beyond lending',
        protocols: [],
        impact: 'high',
        reasoning: 'Your portfolio is heavily concentrated in lending protocols. Adding DEX exposure can reduce correlation risk and potentially enhance returns.'
    },
    {
        id: '2',
        type: 'yield',
        title: 'Optimize for Higher Yield',
        description: 'Consider these yield-focused protocols for higher returns',
        protocols: [],
        impact: 'medium',
        reasoning: 'Current yield-generating assets are underperforming compared to market benchmarks. These alternatives offer 2-5% higher APY with similar risk profiles.'
    },
    {
        id: '3',
        type: 'risk',
        title: 'Reduce Portfolio Risk',
        description: 'Replace high-risk exposures with these safer alternatives',
        protocols: [],
        impact: 'high',
        reasoning: 'Several holdings have elevated risk profiles that could be replaced with protocols offering similar functionality but higher security guarantees and audit coverage.'
    },
    {
        id: '4',
        type: 'trending',
        title: 'Trending Opportunities',
        description: 'Popular protocols with increasing TVL and user adoption',
        protocols: [],
        impact: 'low',
        reasoning: 'These protocols have shown consistent growth in TVL and user activity over the past 30 days, indicating potential for continued growth.'
    },
    {
        id: '5',
        type: 'crosschain',
        title: 'Cross-Chain Diversification',
        description: 'Expand to these additional chains for broader exposure',
        protocols: [],
        impact: 'medium',
        reasoning: 'Your portfolio is concentrated on Ethereum. Adding exposure to alternative L1/L2 chains can provide access to unique yield opportunities and reduce gas cost overhead.'
    }
];


export const mockMarketData = {
    tvlData: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        data: [120, 132, 101, 134, 90, 150],
    },
    apyTrends: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
            { name: 'Lending', data: [4.2, 4.5, 4.3, 4.1, 4.0, 3.8] },
            { name: 'DEX', data: [5.1, 5.5, 6.3, 6.5, 6.7, 6.2] },
            { name: 'Yield', data: [9.5, 12.5, 11.3, 10.5, 11.8, 15.3] },
        ],
    },
    riskMatrix: {
        categories: ['Lending', 'DEX', 'Yield', 'Bridge'],
        risk: [8.2, 8.7, 7.4, 6.8],
        reward: [3.9, 5.5, 12.4, 1.5],
    },
}

export const marketInsights: MarketInsight[] = [
    {
        id: 1,
        title: 'Yield protocols showing strong APY growth',
        category: 'Yield',
        analysis: 'Average APY in yield protocols has increased by 5.2% over the past month, suggesting renewed interest in these platforms.',
        date: new Date().toISOString(),
        confidence: 85,
    },
    {
        id: 2,
        title: 'TVL decline in lending markets',
        category: 'Lending',
        analysis: 'Lending protocols have experienced a 3.8% decline in TVL over the past two weeks, potentially indicating a shift toward higher yield opportunities.',
        date: new Date().toISOString(),
        confidence: 72,
    },
    {
        id: 3,
        title: 'Cross-chain bridge activity increasing',
        category: 'Bridge',
        analysis: 'Cross-chain bridges have seen a 12% increase in transaction volume, suggesting growing interest in multi-chain strategies.',
        date: new Date().toISOString(),
        confidence: 91,
    },
];

export const mockPortfolios = [
    {
        id: '1',
        userId: 'user1',
        name: 'Main Portfolio',
        description: 'My primary investment portfolio',
        isActive: true,
        assets: [
            { id: 'asset1', portfolioId: '1', name: 'Ethereum', symbol: 'ETH', type: 'cryptocurrency', amount: 5.3, currentPrice: 3200, chainId: 1 },
            { id: 'asset2', portfolioId: '1', name: 'USD Coin', symbol: 'USDC', type: 'stablecoin', amount: 10000, currentPrice: 1, chainId: 1 },
            { id: 'asset3', portfolioId: '1', name: 'Aave', symbol: 'AAVE', type: 'defi_token', amount: 25, currentPrice: 120, chainId: 1 }
        ],
        strategies: [
            { id: 'strategy1', portfolioId: '1', name: 'DeFi Yield', description: 'Maximize yield through DeFi protocols', targetAllocation: 60, riskLevel: 'moderate', isActive: true },
            { id: 'strategy2', portfolioId: '1', name: 'Stablecoin Reserve', description: 'Stable value reserve assets', targetAllocation: 40, riskLevel: 'low', isActive: true }
        ],
        performanceMetrics: [],  
        createdAt: new Date(Date.now() - 90 * 86400000),
        updatedAt: new Date()
    },
    {
        id: '2',
        userId: 'user1',
        name: 'High Risk Portfolio',
        description: 'Higher risk investments for potential growth',
        isActive: true,
        assets: [
            { id: 'asset4', portfolioId: '2', name: 'Solana', symbol: 'SOL', type: 'cryptocurrency', amount: 100, currentPrice: 85, chainId: 1 },
            { id: 'asset5', portfolioId: '2', name: 'Uniswap', symbol: 'UNI', type: 'defi_token', amount: 200, currentPrice: 8, chainId: 1 }
        ],
        strategies: [
            { id: 'strategy3', portfolioId: '2', name: 'High Growth', description: 'Focus on high growth potential assets', targetAllocation: 100, riskLevel: 'high', isActive: true }
        ],
        performanceMetrics: [],
        createdAt: new Date(Date.now() - 45 * 86400000),
        updatedAt: new Date()
    }
];
