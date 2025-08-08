#!/usr/bin/env node

/**
 * Risk Profiling Agent Script
 * 
 * This script implements a risk profiling system that:
 * 1. Guides users through a 5-question risk tolerance questionnaire
 * 2. Calculates a 0-10 risk score based on responses
 * 3. Maps the risk score to an aggressiveness factor for DeFi allocations
 * 4. Returns a complete risk profile JSON
 * 
 * Usage:
 * 1. Set up your environment variables in a .env file
 * 2. Run: node test/risk-profiling-agent.js
 */

require('dotenv').config();

const {
  AgentKit,
  defillamaActionProvider,
  SmartWalletProvider,
  walletActionProvider,
} = require("@coinbase/agentkit");

const { getLangChainTools } = require("@coinbase/agentkit-langchain");
const { generatePrivateKey, privateKeyToAccount } = require("viem/accounts");
const fetch = require('node-fetch');

/**
 * Risk Profiling Questionnaire Configuration
 */
const RISK_QUESTIONNAIRE = {
  questions: [
    {
      id: 1,
      question: "If your portfolio suddenly dropped 20% in one week, what would you do?",
      options: [
        { value: "A", text: "Panic-sell everything", points: 1 },
        { value: "B", text: "Hold and wait", points: 3 },
        { value: "C", text: "Buy more at the dip", points: 5 }
      ]
    },
    {
      id: 2,
      question: "What % of your total investable assets are you comfortable exposing to DeFi lending?",
      options: [
        { value: "A", text: "10% or less", points: 1 },
        { value: "B", text: "10–30%", points: 3 },
        { value: "C", text: "30% or more", points: 5 }
      ]
    },
    {
      id: 3,
      question: "Over a 12-month horizon, your primary goal is…",
      options: [
        { value: "A", text: "Preserve capital", points: 1 },
        { value: "B", text: "Moderate growth", points: 3 },
        { value: "C", text: "High growth (accept volatility)", points: 5 }
      ]
    },
    {
      id: 4,
      question: "When a new DeFi protocol offers 15% APY but has only 6 months of live history, you…",
      options: [
        { value: "A", text: "Avoid it", points: 1 },
        { value: "B", text: "Test small allocation (e.g. 5%)", points: 3 },
        { value: "C", text: "Jump in (up to your full budget)", points: 5 }
      ]
    },
    {
      id: 5,
      question: "If one of your positions is liquidated with a 10% penalty, you'd feel…",
      options: [
        { value: "A", text: "Devastated", points: 1 },
        { value: "B", text: "A bit annoyed", points: 3 },
        { value: "C", text: "\"That's the game\" – move on", points: 5 }
      ]
    }
  ],
  riskCategories: [
    { min: 0, max: 3, category: "Ultra-Conservative", aggressiveness: 0.7, description: "Prefer stability; scale down allocations by 30%" },
    { min: 3, max: 6, category: "Moderate", aggressiveness: 1.0, description: "Neutral stance; use full budget" },
    { min: 6, max: 10, category: "Aggressive", aggressiveness: 1.3, description: "Chase yields; boost allocations by 30%" }
  ]
};

/**
 * Prepares the AgentKit and WalletProvider for testing
 */
async function prepareAgentkitAndWalletProvider() {
  console.log("[TEST] Preparing AgentKit and WalletProvider...");

  // 1. Verify required environment variables
  console.log("[TEST] Step 1: Checking environment variables...");
  if (!process.env.CDP_API_KEY_ID || !process.env.CDP_API_KEY_SECRET) {
    console.error("[TEST ERROR] Missing CDP API credentials");
    throw new Error(
      "CDP_API_KEY_ID and CDP_API_KEY_SECRET must be set in your environment variables."
    );
  }
  console.log("[TEST] ✅ Environment variables verified");

  // 2. Set up the private key
  console.log("[TEST] Step 2: Setting up private key...");
  const privateKey = process.env.PRIVATE_KEY || generatePrivateKey();
  if (!process.env.PRIVATE_KEY) {
    console.log(
      `[TEST WALLET] Generated a new private key. For persistent wallet, set this in your .env file: PRIVATE_KEY=${privateKey}`
    );
  }
  console.log("[TEST] ✅ Private key setup complete");

  try {
    console.log("[TEST] Step 3: Creating signer...");
    const signer = privateKeyToAccount(privateKey);
    console.log(`[TEST WALLET] Signer created for address: ${signer.address}`);

    // 3. Configure and initialize the SmartWalletProvider
    console.log("[TEST] Step 4: Configuring SmartWalletProvider...");
    const smartWalletAddress = process.env.SMART_WALLET_ADDRESS;
    console.log(
      `[TEST NETWORK] Using network: ${
        process.env.NETWORK_ID || "base-sepolia"
      }`
    );
    if (smartWalletAddress) {
      console.log(
        `[TEST WALLET] Using existing smart wallet address: ${smartWalletAddress}`
      );
    }

    console.log("[TEST] Step 4a: Calling SmartWalletProvider.configureWithWallet...");
    const walletProvider = await SmartWalletProvider.configureWithWallet({
      networkId: process.env.NETWORK_ID || "base-sepolia",
      signer,
      smartWalletAddress,
      paymasterUrl: undefined,
    });
    console.log(
      `[TEST WALLET] Smart wallet address: ${walletProvider.getAddress()}`
    );
    console.log("[TEST] ✅ SmartWalletProvider configured successfully");

    // 4. Initialize AgentKit with action providers
    console.log("[TEST] Step 5: Initializing action providers...");
    
    console.log("[TEST] Step 5a: Creating walletActionProvider...");
    const walletProviderAction = walletActionProvider();
    console.log("[TEST] ✅ walletActionProvider created");
    
    console.log("[TEST] Step 5b: Creating defillamaActionProvider...");
    const defillamaProvider = defillamaActionProvider();
    console.log("[TEST] ✅ defillamaActionProvider created");

    console.log("[TEST] Step 6: Initializing AgentKit...");
    console.log("[TEST] Step 6a: Calling AgentKit.from...");
    
    const actionProviders = [
      walletProviderAction,
      defillamaProvider,
    ];
    
    const agentkit = await AgentKit.from({
      walletProvider,
      actionProviders,
    });

    console.log("[TEST INIT] AgentKit initialized successfully with action providers.");

    return { agentkit, walletProvider };
  } catch (error) {
    console.error("[TEST ERROR] AgentKit Initialization Error:", error);
    console.error("[TEST ERROR] Error stack:", error.stack || "No stack trace");
    throw new Error(
      `Failed to initialize AgentKit: ${error.message || "Unknown error"}`
    );
  }
}

/**
 * Calculates risk score from questionnaire responses
 */
function calculateRiskScore(responses) {
  let totalPoints = 0;
  const responseDetails = [];

  responses.forEach((response, index) => {
    const question = RISK_QUESTIONNAIRE.questions[index];
    const selectedOption = question.options.find(opt => opt.value === response);
    
    if (selectedOption) {
      totalPoints += selectedOption.points;
      responseDetails.push({
        questionId: question.id,
        question: question.question,
        selectedAnswer: selectedOption.text,
        points: selectedOption.points
      });
    }
  });

  // Calculate risk score: (RawPoints - 5) / 20 * 10
  const rawPoints = totalPoints;
  const riskScore = ((rawPoints - 5) / 20) * 10;
  const normalizedRiskScore = Math.max(0, Math.min(10, riskScore)); // Clamp between 0-10

  // Determine risk category
  const category = RISK_QUESTIONNAIRE.riskCategories.find(cat => 
    normalizedRiskScore >= cat.min && normalizedRiskScore <= cat.max
  );

  return {
    rawPoints,
    riskScore: normalizedRiskScore,
    category: category?.category || "Unknown",
    aggressiveness: category?.aggressiveness || 1.0,
    description: category?.description || "Unknown risk profile",
    responseDetails
  };
}

/**
 * Creates a complete risk profile JSON
 */
function createRiskProfile(riskAssessment, userInfo = {}) {
  const timestamp = new Date().toISOString();
  
  return {
    profileId: `risk_profile_${Date.now()}`,
    timestamp: timestamp,
    userInfo: {
      walletAddress: userInfo.walletAddress || "unknown",
      chainId: userInfo.chainId || "unknown",
      ...userInfo
    },
    riskAssessment: {
      rawPoints: riskAssessment.rawPoints,
      riskScore: riskAssessment.riskScore,
      category: riskAssessment.category,
      aggressiveness: riskAssessment.aggressiveness,
      description: riskAssessment.description
    },
    questionnaire: {
      totalQuestions: RISK_QUESTIONNAIRE.questions.length,
      responses: riskAssessment.responseDetails,
      questions: RISK_QUESTIONNAIRE.questions.map(q => ({
        id: q.id,
        question: q.question,
        options: q.options
      }))
    },
    recommendations: {
      allocationStrategy: riskAssessment.aggressiveness === 0.7 ? "Conservative" : 
                        riskAssessment.aggressiveness === 1.0 ? "Moderate" : "Aggressive",
      maxDeFiExposure: riskAssessment.aggressiveness === 0.7 ? "10-15%" :
                      riskAssessment.aggressiveness === 1.0 ? "20-30%" : "40-50%",
      protocolSelection: riskAssessment.aggressiveness === 0.7 ? "Established protocols only" :
                        riskAssessment.aggressiveness === 1.0 ? "Mix of established and emerging" :
                        "Include experimental protocols",
      riskManagement: riskAssessment.aggressiveness === 0.7 ? "High diversification, low leverage" :
                     riskAssessment.aggressiveness === 1.0 ? "Moderate diversification" :
                     "Concentrated positions acceptable"
    },
    metadata: {
      version: "1.0",
      calculationMethod: "5-question risk tolerance questionnaire",
      scoreRange: "0-10",
      aggressivenessRange: "0.7-1.3"
    }
  };
}

/**
 * Fetch Compound Finance data using AgentKit with LangChain tools
 */
async function fetchCompoundData(agentkit) {
  try {
    console.log("🔍 Fetching Compound Finance data using AgentKit...");
    
    // Get LangChain tools from AgentKit
    const tools = await getLangChainTools(agentkit);
    
    // Find DeFiLlama protocol tools
    let findProtocolTool = null;
    let getProtocolTool = null;
    
    if (Array.isArray(tools)) {
      findProtocolTool = tools.find(tool => 
        (tool.name && tool.name.includes("find_protocol")) ||
        (tool.schema?.name && tool.schema.name.includes("find_protocol"))
      );
      getProtocolTool = tools.find(tool => 
        (tool.name && tool.name.includes("get_protocol")) ||
        (tool.schema?.name && tool.schema.name.includes("get_protocol"))
      );
    } else if (typeof tools === 'object') {
      findProtocolTool = tools.find_protocol || tools.DefiLlamaActionProvider_find_protocol;
      getProtocolTool = tools.get_protocol || tools.DefiLlamaActionProvider_get_protocol;
    }

    if (!findProtocolTool || !getProtocolTool) {
      console.error("❌ DeFiLlama protocol tools not found!");
      throw new Error("DeFiLlama protocol tools not available");
    }

    console.log("✅ DeFiLlama protocol tools found");

    // Step 1: Find Compound protocol
    console.log("📊 Step 1: Finding Compound protocol...");
    let findResult;
    
    if (typeof findProtocolTool.invoke === 'function') {
      findResult = await findProtocolTool.invoke({ query: "compound" });
    } else if (typeof findProtocolTool.call === 'function') {
      findResult = await findProtocolTool.call({ query: "compound" });
    } else if (typeof findProtocolTool.run === 'function') {
      findResult = await findProtocolTool.run({ query: "compound" });
    } else if (typeof findProtocolTool === 'function') {
      findResult = await findProtocolTool({ query: "compound" });
    } else {
      throw new Error("No valid method found to call find_protocol tool");
    }
    
    findResult = JSON.parse(findResult);
    console.log("✅ Found Compound protocol");

    // Step 2: Get detailed protocol information
    if (findResult && findResult.length > 0) {
      const firstResult = findResult[0];
      const protocolId = firstResult["parentProtocolSlug"];
      
      console.log("📊 Step 2: Getting detailed Compound protocol info...");
      let getResult;
      
      if (typeof getProtocolTool.invoke === 'function') {
        getResult = await getProtocolTool.invoke({ protocolId: protocolId });
      } else if (typeof getProtocolTool.call === 'function') {
        getResult = await getProtocolTool.call({ protocol: protocolId });
      } else if (typeof getProtocolTool.run === 'function') {
        getResult = await getProtocolTool.run({ protocol: protocolId });
      } else if (typeof getProtocolTool === 'function') {
        getResult = await getProtocolTool({ protocol: protocolId });
      } else {
        throw new Error("No valid method found to call get_protocol tool");
      }
      
      console.log("✅ Successfully fetched Compound data via AgentKit");
      
      // Transform Compound data into protocol format using actual DeFiLlama data
      const compoundData = JSON.parse(getResult);
      
      // Extract actual TVL data
      const tvlData = compoundData.tvl || [];
      const currentTvl = tvlData.length > 0 ? tvlData[0].totalLiquidityUSD : 0;
      const previousTvl = tvlData.length > 1 ? tvlData[1].totalLiquidityUSD : currentTvl * 0.99;
      
      // Use actual chain TVL data from DeFiLlama
      const actualChainTvls = compoundData.currentChainTvls || {};
      
      // Use actual tokens data from DeFiLlama
      const actualTokensInUsd = compoundData.tokensInUsd || [];
      
      return {
        id: "compound-finance",
        name: "Compound Finance",
        protocol: "compound",
        vaultName: null, // Compound is not a vault
        vaultAddress: null, // Compound is not a vault
        supplyApy: 3.2, // Base lending rate
        rewardApy: 1.5, // COMP token rewards
        tvl: [
          { totalLiquidityUSD: currentTvl },
          { totalLiquidityUSD: previousTvl }
        ],
        currentChainTvls: actualChainTvls,
        tokensInUsd: actualTokensInUsd,
        collaterals: [],
        manualSecurity: 5,
        manualGovernance: 4
      };
    } else {
      throw new Error("No Compound protocol found");
    }
    
  } catch (error) {
    console.error("❌ Error fetching Compound data:", error.message);
    throw error;
  }
}



/**
 * Fetch Morpho Vaults via GraphQL
 */
async function fetchMorphoVaults() {
  try {
    const GRAPHQL_URL = 'https://api.morpho.org/graphql';
    const query = `
      query {
        vaults(
          first: 100,
          where: { chainId_in: [8453] },
          orderBy: TotalAssetsUsd,
          orderDirection: Desc
        ) {
          items {
            address
            symbol
            name
            whitelisted
            asset {
              id
              address
              decimals
            }
            chain {
              id
              network
            }
            state {
              apy
              netApy
              netApyWithoutRewards
              dailyApy
              dailyNetApy
              weeklyApy
              weeklyNetApy
              monthlyApy
              monthlyNetApy
              rewards {
                asset {
                  address
                }
                supplyApr
                yearlySupplyTokens
              }
              allocation {
                supplyAssets
                supplyAssetsUsd
                market {
                  uniqueKey
                  state {
                    rewards {
                      asset {
                        address
                      }
                      supplyApr
                      borrowApr
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

    const res = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    
    if (!res.ok) {
      throw new Error(`GraphQL request failed: ${res.status}`);
    }
    
    const { data } = await res.json();
    console.log(`📊 Fetched ${data.vaults.items.length} Morpho vaults`);
    return data.vaults.items;
  } catch (error) {
    console.warn("⚠️ Failed to fetch Morpho vaults:", error.message);
    return [];
  }
}

/**
 * Filter vaults based on user risk profile
 */
function filterVaultsByRiskProfile(vaults, riskProfile) {
  const aggressiveness = riskProfile.riskAssessment.aggressiveness;
  
  console.log(`\n🔍 Filtering vaults based on risk profile (aggressiveness: ${aggressiveness})...`);
  
  let filteredCount = 0;
  const filteredVaults = vaults.filter(vault => {
    // Calculate total TVL from all allocations
    const allocations = vault.state?.allocation || [];
    const tvlUsd = allocations.reduce((total, alloc) => total + (alloc.supplyAssetsUsd || 0), 0);
    const isWhitelisted = vault.whitelisted || false;
    const chainNetwork = vault.chain?.network || 'unknown';
    const apy = vault.state?.apy || 0;
    const netApy = vault.state?.netApy || 0;
    const symbol = vault.symbol || 'UNKNOWN';
    
    // Base filters for all risk levels
    if (tvlUsd < 1000) {
      console.log(`   ❌ ${symbol}: TVL too low ($${tvlUsd.toLocaleString()})`);
      return false;
    }
    if (!isWhitelisted) {
      console.log(`   ❌ ${symbol}: Not whitelisted`);
      return false;
    }
    
    // Conservative filters (f ≤ 0.7)
    if (aggressiveness <= 0.7) {
      const establishedChains = ['ethereum', 'base', 'arbitrum', 'polygon'];
      if (!establishedChains.includes(chainNetwork.toLowerCase())) {
        console.log(`   ❌ ${symbol}: Chain ${chainNetwork} not established enough for conservative`);
        return false;
      }
      if (tvlUsd < 1000000) {
        console.log(`   ❌ ${symbol}: TVL $${tvlUsd.toLocaleString()} below $1M threshold for conservative`);
        return false;
      }
      if (apy > 20) {
        console.log(`   ❌ ${symbol}: APY ${apy.toFixed(2)}% too high for conservative`);
        return false;
      }
      if (netApy < 1) {
        console.log(`   ❌ ${symbol}: Net APY ${netApy.toFixed(2)}% too low for conservative`);
        return false;
      }
    }
    
    // Moderate filters (0.7 < f ≤ 1.0)
    else if (aggressiveness <= 1.0) {
      const moderateChains = ['ethereum', 'base', 'arbitrum', 'polygon', 'optimism'];
      if (!moderateChains.includes(chainNetwork.toLowerCase())) {
        console.log(`   ❌ ${symbol}: Chain ${chainNetwork} not suitable for moderate risk`);
        return false;
      }
      if (tvlUsd < 100000) {
        console.log(`   ❌ ${symbol}: TVL $${tvlUsd.toLocaleString()} below $100K threshold for moderate`);
        return false;
      }
      if (apy > 50) {
        console.log(`   ❌ ${symbol}: APY ${apy.toFixed(2)}% too high for moderate`);
        return false;
      }
    }
    
    // Aggressive filters (f > 1.0)
    else {
      if (tvlUsd < 10000) {
        console.log(`   ❌ ${symbol}: TVL $${tvlUsd.toLocaleString()} below $10K threshold for aggressive`);
        return false;
      }
      if (apy > 100) {
        console.log(`   ❌ ${symbol}: APY ${apy.toFixed(2)}% too high even for aggressive`);
        return false;
      }
    }
    
    console.log(`   ✅ ${symbol}: TVL $${tvlUsd.toLocaleString()}, APY ${apy.toFixed(2)}%, Chain ${chainNetwork}`);
    filteredCount++;
    return true;
  });
  
  console.log(`\n📊 Filtering Summary:`);
  console.log(`   - Total vaults: ${vaults.length}`);
  console.log(`   - Passed filters: ${filteredCount}`);
  console.log(`   - Filtered out: ${vaults.length - filteredCount}`);
  
  // Sort by TVL and take top 3 vaults
  const sortedVaults = filteredVaults.sort((a, b) => {
    const aTvl = (a.state?.allocation || []).reduce((total, alloc) => total + (alloc.supplyAssetsUsd || 0), 0);
    const bTvl = (b.state?.allocation || []).reduce((total, alloc) => total + (alloc.supplyAssetsUsd || 0), 0);
    return bTvl - aTvl; // Descending order
  });
  
  const top3Vaults = sortedVaults.slice(0, 3);
  
  console.log(`\n🏆 Top 3 Vaults by TVL:`);
  top3Vaults.forEach((vault, index) => {
    const tvlUsd = (vault.state?.allocation || []).reduce((total, alloc) => total + (alloc.supplyAssetsUsd || 0), 0);
    const apy = vault.state?.apy || 0;
    console.log(`   ${index + 1}. ${vault.symbol}: TVL $${tvlUsd.toLocaleString()}, APY ${(apy * 100).toFixed(2)}%`);
  });
  
  return top3Vaults;
}

/**
 * Transform vaults into protocol-like objects
 */
function morphoVaultsToProtocols(vaults) {
  return vaults.map(v => {
    // Use symbol, name, and chain.network for better labeling
    const symbol = v.symbol || (v.asset && v.asset.id) || (v.address ? v.address.slice(0, 6) + '...' : 'UNKNOWN');
    const name = v.name || `Morpho ${symbol} Vault`;
    const chain = v.chain && v.chain.network ? v.chain.network : 'unknown-chain';
    // Calculate APY components
    const netApy = v.state?.netApy || 0;
    const totalApy = v.state?.apy || 0;
    const rewardApy = totalApy - netApy;
    // Get TVL from allocation (sum all allocations)
    const allocations = v.state?.allocation || [];
    const tvlUsd = allocations.reduce((total, alloc) => total + (alloc.supplyAssetsUsd || 0), 0);
    return {
      id: `morpho-vault-${symbol}-${chain}`,
      name: `${name} (${chain})`,
      protocol: "morpho",
      vaultName: name,
      vaultAddress: v.address,
      supplyApy: netApy,                // net APY
      rewardApy: rewardApy,             // reward component
      tvl: [{ totalLiquidityUSD: tvlUsd }],
      currentChainTvls: { supplied: tvlUsd, borrowed: 0 },
      tokensInUsd: [{ tokens: { [symbol]: tvlUsd } }],
      collaterals: [], // add if available
      manualSecurity: 4, // Morpho is generally considered secure
      manualGovernance: 3
    };
  });
}

/**
 * Compute raw metric values for each protocol
 */
function computeRawMetrics(protocols) {
  return protocols.map(p => {
    // 1. Total APY
    const apy = (p.supplyApy || 0) + (p.rewardApy || 0);

    // 2. Utilization = totalBorrowed / totalSupplied
    const totalBorrowed = p.currentChainTvls?.borrowed || 0;
    const totalSupplied = p.tvl && p.tvl.length > 0
      ? p.tvl[0].totalLiquidityUSD
      : Object.values(p.currentChainTvls || {})
          .filter(v => typeof v === 'number')
          .reduce((sum, v) => sum + v, 0);
    const utilization = totalSupplied > 0 ? totalBorrowed / totalSupplied : 0;

    // 3. TVL momentum: (today - 7d ago) / 7d ago
    const tvlSeries = p.tvl || [];
    let tvlMomentum = 0;
    if (tvlSeries.length >= 2) {
      const today = tvlSeries[0].totalLiquidityUSD;
      const weekAgo = tvlSeries[tvlSeries.length - 1].totalLiquidityUSD;
      tvlMomentum = weekAgo > 0 ? (today - weekAgo) / weekAgo : 0;
    }

    // 4. Collateral cushion
    let collCushion = 0;
    if (p.collaterals && p.tokensInUsd && p.tvl && p.tvl[0]) {
      const tvlTotal = p.tvl[0].totalLiquidityUSD;
      collCushion = p.collaterals.reduce((sum, c) => {
        const w = (p.tokensInUsd[0].tokens[c.token] || 0) / tvlTotal;
        return sum + w * ((c.collateralFactor || 0) - (c.liquidationThreshold || 0));
      }, 0);
    }

    // 5. Concentration risk: top5 token % of TVL
    const tvlTotalMain = p.tvl && p.tvl[0] ? p.tvl[0].totalLiquidityUSD : 1;
    const tokensUsd = p.tokensInUsd && p.tokensInUsd[0] ? p.tokensInUsd[0].tokens : {};
    const sortedValues = Object.values(tokensUsd).sort((a, b) => b - a);
    const top5Sum = sortedValues.slice(0, 5).reduce((a, b) => a + b, 0);
    const concentration = top5Sum / tvlTotalMain;

    // 6. Chain diversification: HHI on chains excluding 'borrowed'
    const chainKeys = Object.keys(p.currentChainTvls || {}).filter(k => k !== 'borrowed');
    const chainTotals = chainKeys.map(k => p.currentChainTvls[k] || 0);
    const sumChains = chainTotals.reduce((a, b) => a + b, 0) || 1;
    const hhi = chainTotals.map(val => (val / sumChains) ** 2).reduce((a, b) => a + b, 0);

    return {
      id: p.id,
      name: p.name,
      protocol: p.protocol,
      vaultName: p.vaultName,
      vaultAddress: p.vaultAddress,
      raw: { apy, utilization, tvlMomentum, collCushion, concentration, hhi},
      manual: { security: p.manualSecurity || 3, governance: p.manualGovernance || 3 }
    };
  });
}

/**
 * Normalize raw metrics across protocols
 */
function normalizeMetrics(metricsArray) {
  const keys = ['apy','utilization','tvlMomentum','collCushion','concentration','hhi'];
  // include manual keys
  const manualKeys = ['security','governance'];
  const allKeys = [...keys, ...manualKeys];

  // compute min/max for each metric
  const stats = allKeys.reduce((acc, k) => {
    const vals = metricsArray.map(p => {
      if (keys.includes(k)) return p.raw[k] != null ? p.raw[k] : 0;
      return p.manual[k] != null ? p.manual[k] : 0;
    });
    acc[k] = { min: Math.min(...vals), max: Math.max(...vals) };
    return acc;
  }, {});

  // normalize
  return metricsArray.map(p => {
    const N = {};
    keys.forEach(k => {
      const v = p.raw[k] != null ? p.raw[k] : stats[k].min;
      const {min, max} = stats[k];
      if (max > min) {
        // invert for risk metrics
        if (['utilization','concentration','hhi'].includes(k)) {
          N[k] = 1 - (v - min) / (max - min);
        } else {
          N[k] = (v - min) / (max - min);
        }
      } else N[k] = 0.5;
    });
    manualKeys.forEach(k => {
      const v = p.manual[k];
      const {min, max} = stats[k];
      N[k] = max>min ? (v - min) / (max - min) : 0.5;
    });
    return { 
      id: p.id, 
      name: p.name, 
      N,
      protocolData: {
        protocol: p.protocol || "unknown",
        vaultName: p.vaultName || null,
        vaultAddress: p.vaultAddress || null
      }
    };
  });
}

/**
 * Compute allocation for each protocol
 */
function computeAllocation(normalized, weights, budget, factor) {
  // compute S_i scores
  const scores = normalized.map(p => {
    // sum over all N_k * w_k
    const S = Object.entries(weights).reduce((sum, [k, w]) => sum + (p.N[k] || 0) * w, 0);
    return { id: p.id, name: p.name, score: S };
  });

  const totalScore = scores.reduce((sum, p) => sum + p.score, 0) || 1;

  // allocation
  return scores.map(p => {
    // Find the original protocol data to get protocol info
    const originalProtocol = normalized.find(protocol => protocol.id === p.id);
    const protocolData = originalProtocol ? originalProtocol.protocolData : null;
    
    return {
      id: p.id,
      name: p.name,
      protocol: protocolData?.protocol || "unknown",
      vaultName: protocolData?.vaultName || null,
      vaultAddress: protocolData?.vaultAddress || null,
      allocation: budget * factor * (p.score / totalScore),
      percentage: (p.score / totalScore) * 100
    };
  });
}

/**
 * Compute metrics and allocation based on risk profile
 */
async function computeMetricsAndAllocation(riskProfile, budget = 50000, agentkit = null) {
  try {
    console.log("🚀 Starting Metrics and Allocation Computation...\n");

    // Parse risk profile
    let parsedRiskProfile;
    if (typeof riskProfile === 'string') {
      parsedRiskProfile = JSON.parse(riskProfile);
    } else {
      parsedRiskProfile = riskProfile;
    }

    console.log("📊 Risk Profile Analysis:");
    console.log(`   - Risk Score: ${parsedRiskProfile.riskAssessment.riskScore}/10`);
    console.log(`   - Category: ${parsedRiskProfile.riskAssessment.category}`);
    console.log(`   - Aggressiveness Factor: ${parsedRiskProfile.riskAssessment.aggressiveness}`);
    console.log(`   - Budget: $${budget.toLocaleString()}`);

    // Fetch Compound data using AgentKit if available
    console.log("\n🔍 Fetching Compound Finance data...");
    const compoundProtocol = await fetchCompoundData(agentkit);
    console.log(`   - Compound TVL: $${compoundProtocol.tvl[0].totalLiquidityUSD.toLocaleString()}`);

    // Fetch Morpho vaults
    console.log("\n🔍 Fetching Morpho Vaults...");
    const vaults = await fetchMorphoVaults();
    console.log(`   - Found ${vaults.length} total Morpho vaults`);
    
    // Filter vaults based on risk profile
    const filteredVaults = filterVaultsByRiskProfile(vaults, parsedRiskProfile);
    console.log(`   - Filtered to ${filteredVaults.length} vaults based on risk profile`);
    
    const morphoProtocols = morphoVaultsToProtocols(filteredVaults);
    console.log(`   - Transformed ${morphoProtocols.length} vaults to protocols`);

    // Combine all protocols
    const allProtocols = [
      compoundProtocol,
      ...morphoProtocols
    ];

    console.log(`\n📈 Computing metrics for ${allProtocols.length} protocols...`);
    
    // Debug: Check protocol data
    console.log("\n🔍 Debug: Protocol data check:");
    allProtocols.forEach((protocol, index) => {
      console.log(`   ${index + 1}. ${protocol.name}:`);
      console.log(`      - Protocol: ${protocol.protocol || 'undefined'}`);
      console.log(`      - Vault Name: ${protocol.vaultName || 'undefined'}`);
      console.log(`      - Vault Address: ${protocol.vaultAddress || 'undefined'}`);
    });

    // Compute raw and normalized metrics
    const rawMetrics = computeRawMetrics(allProtocols);
    const normalized = normalizeMetrics(rawMetrics);

    // Define weights based on risk profile
    let weights;
    if (parsedRiskProfile.riskAssessment.aggressiveness <= 0.7) {
      // Conservative weights
      weights = {
        apy: 0.25,
        utilization: 0.20,
        tvlMomentum: 0.15,
        collCushion: 0.15,
        concentration: 0.10,
        hhi: 0.10,
        security: 0.05,
        governance: 0.05
      };
    } else if (parsedRiskProfile.riskAssessment.aggressiveness <= 1.0) {
      // Moderate weights
      weights = {
        apy: 0.35,
        utilization: 0.15,
        tvlMomentum: 0.15,
        collCushion: 0.10,
        concentration: 0.10,
        hhi: 0.075,
        security: 0.05,
        governance: 0.05
      };
    } else {
      // Aggressive weights
      weights = {
        apy: 0.45,
        utilization: 0.10,
        tvlMomentum: 0.15,
        collCushion: 0.05,
        concentration: 0.10,
        hhi: 0.05,
        security: 0.05,
        governance: 0.05
      };
    }

    // Compute allocations
    const allocations = computeAllocation(
      normalized, 
      weights, 
      budget, 
      parsedRiskProfile.riskAssessment.aggressiveness
    );

    let totalAllocated = 0;
    allocations.forEach(a => {
      totalAllocated += a.allocation;
    });

    return {
      riskProfile: parsedRiskProfile,
      allocations,
      totalAllocated,
      budget,
      utilization: totalAllocated / budget
    };

  } catch (error) {
    console.error("❌ Error in computeMetricsAndAllocation:", error);
    throw error;
  }
}

/**
 * Main risk profiling function
 */
async function processAgentInteraction(
  agentkit,
  userWalletAddress,
  chain_id,
  messageHistory,
  safeWalletPrivateKey,
  safeWalletPublicKey,
  agent_scratchpad,
  risk_profile,
  other_user_info
) {
  try {
    console.log("🚀 Starting Risk Profiling Agent Interaction...\n");

    // Initialize default values
    let currentRiskProfile = risk_profile ? JSON.parse(risk_profile) : null;
    let updatedScratchpad = agent_scratchpad || "";
    let updated_risk_profile = risk_profile || "";
    let response = "";
    let isRiskProfilingComplete = false;

    // Check if risk profiling is already complete
    if (currentRiskProfile && currentRiskProfile.riskAssessment) {
      console.log("✅ Risk profile already exists:");
      console.log(`   - Risk Score: ${currentRiskProfile.riskAssessment.riskScore}/10`);
      console.log(`   - Category: ${currentRiskProfile.riskAssessment.category}`);
      console.log(`   - Aggressiveness: ${currentRiskProfile.riskAssessment.aggressiveness}`);
      
      response = `Your risk profile is already complete! You are classified as ${currentRiskProfile.riskAssessment.category} with a risk score of ${currentRiskProfile.riskAssessment.riskScore}/10. Your aggressiveness factor is ${currentRiskProfile.riskAssessment.aggressiveness}, which means ${currentRiskProfile.riskAssessment.description}.`;
      isRiskProfilingComplete = true;
    } else {
      // Start or continue risk profiling
      const lastMessage = messageHistory[messageHistory.length - 1];
      
      // Initialize or get current state
      let currentQuestionIndex = 0;
      let currentResponses = [];
      
      if (currentRiskProfile) {
        currentQuestionIndex = currentRiskProfile.currentQuestion || 0;
        currentResponses = currentRiskProfile.responses || [];
      }

      // Check if we have a user response in the last message
      if (lastMessage && lastMessage.content && ['A', 'B', 'C'].includes(lastMessage.content.toUpperCase())) {
        const userResponse = lastMessage.content.toUpperCase();
        currentResponses.push(userResponse);
        currentQuestionIndex++;
        
        console.log(`📝 User answered: ${userResponse} for question ${currentQuestionIndex}`);
      }

      if (currentQuestionIndex >= RISK_QUESTIONNAIRE.questions.length) {
        // All questions answered, calculate final risk profile
        console.log("✅ All questions answered, calculating risk profile...");
        const riskAssessment = calculateRiskScore(currentResponses);
        const completeRiskProfile = createRiskProfile(riskAssessment, {
          walletAddress: userWalletAddress,
          chainId: chain_id,
          ...other_user_info
        });

        updated_risk_profile = JSON.stringify(completeRiskProfile);
        updatedScratchpad = `Risk profiling completed. Final risk score: ${riskAssessment.riskScore}/10, Category: ${riskAssessment.category}, Aggressiveness: ${riskAssessment.aggressiveness}`;

        // Compute allocations based on the risk profile
        console.log("\n💰 Computing DeFi allocations...");
        const budget = 50000; // Default budget, could be user-provided
        const allocationResult = await computeMetricsAndAllocation(completeRiskProfile, budget, agentkit);
        
        // Format allocation results for response
        const allocationDetails = allocationResult.allocations.map(a => {
          let details = `• ${a.name}: $${a.allocation.toFixed(2)} (${a.percentage.toFixed(1)}%)`;
          
          // Add protocol information
          if (a.protocol) {
            details += ` [Protocol: ${a.protocol}`;
            
            // Add vault information for Morpho
            if (a.protocol === 'morpho' && a.vaultName && a.vaultAddress) {
              details += ` | Vault: ${a.vaultName} | Address: ${a.vaultAddress}`;
            }
            
            details += `]`;
          }
          
          return details;
        }).join('\n');

        response = `🎉 Risk profiling complete! 

📊 Your Risk Assessment:
• Risk Score: ${riskAssessment.riskScore}/10
• Category: ${riskAssessment.category}
• Aggressiveness Factor: ${riskAssessment.aggressiveness}
• Strategy: ${riskAssessment.description}

💡 Recommendations:
• Allocation Strategy: ${completeRiskProfile.recommendations.allocationStrategy}
• Max DeFi Exposure: ${completeRiskProfile.recommendations.maxDeFiExposure}
• Protocol Selection: ${completeRiskProfile.recommendations.protocolSelection}
• Risk Management: ${completeRiskProfile.recommendations.riskManagement}

💰 DeFi Allocation Strategy (Budget: $${budget.toLocaleString()}):
${allocationDetails}

📈 Summary:
• Total Allocated: $${allocationResult.totalAllocated.toFixed(2)}
• Budget Utilization: ${(allocationResult.utilization * 100).toFixed(1)}%

Your risk profile and allocation strategy have been saved and are ready for implementation!`;

        isRiskProfilingComplete = true;
      } else {
        // Ask next question
        const currentQuestion = RISK_QUESTIONNAIRE.questions[currentQuestionIndex];
        
        response = `Question ${currentQuestionIndex + 1} of ${RISK_QUESTIONNAIRE.questions.length}:

${currentQuestion.question}

Please respond with A, B, or C:

${currentQuestion.options.map(opt => `${opt.value}. ${opt.text}`).join('\n')}

Your answer will help determine your risk tolerance for DeFi investments.`;

        // Update the risk profile state to track progress
        const updatedRiskProfileState = {
          currentQuestion: currentQuestionIndex,
          responses: currentResponses,
          totalQuestions: RISK_QUESTIONNAIRE.questions.length
        };
        
        updated_risk_profile = JSON.stringify(updatedRiskProfileState);
        updatedScratchpad = `Asking question ${currentQuestionIndex + 1} of ${RISK_QUESTIONNAIRE.questions.length}. Waiting for user response.`;
      }
    }

    // Create wallet action for receiving funds (example)
    const walletAction = {
      action: "receiveFunds",
      toAddress: safeWalletPublicKey,
      chain_id: chain_id,
      amount: "0.01",
      tokenName: "ETH"
    };

    return {
      agent_response: response,
      walletAction: walletAction,
      agent_scratchpad: updatedScratchpad,
      risk_profile: updated_risk_profile,
      other_user_info: other_user_info,
      isRiskProfilingComplete: isRiskProfilingComplete
    };

  } catch (error) {
    console.error("❌ Error in processAgentInteraction:", error);
    throw error;
  }
}

/**
 * Simulates the risk profiling process
 */
async function simulateRiskProfiling() {
  try {
    console.log("🧪 Simulating Risk Profiling Process...\n");

    // Initialize AgentKit
    const { agentkit, walletProvider } = await prepareAgentkitAndWalletProvider();

    // Simulate user interaction
    const userWalletAddress = "0x1234567890123456789012345678901234567890";
    const chain_id = "base-sepolia";
    const safeWalletPrivateKey = "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890";
    const safeWalletPublicKey = "0x9876543210987654321098765432109876543210";
    let agent_scratchpad = "";
    let risk_profile = "";
    const other_user_info = { name: "Test User", email: "test@example.com" };

    // Simulate questionnaire responses
    const simulatedResponses = ["B", "B", "C", "A", "C"]; // Example: Moderate to Aggressive
    let messageHistory = [];

    console.log("📝 Simulating questionnaire responses...\n");

    for (let i = 0; i < simulatedResponses.length; i++) {
      // Add user's response to message history
      messageHistory.push({
        role: "user",
        content: simulatedResponses[i]
      });

      console.log(`Question ${i + 1}: User answered "${simulatedResponses[i]}"`);

      // Process the interaction
      const result = await processAgentInteraction(
        agentkit,
        userWalletAddress,
        chain_id,
        messageHistory,
        safeWalletPrivateKey,
        safeWalletPublicKey,
        agent_scratchpad,
        risk_profile,
        other_user_info
      );

      console.log(`Agent Response: ${result.agent_response}\n`);
      console.log(`Risk Profile Complete: ${result.isRiskProfilingComplete}\n`);

      // Update state for next iteration
      agent_scratchpad = result.agent_scratchpad;
      risk_profile = result.risk_profile;

      if (result.isRiskProfilingComplete) {
        console.log("🎉 Risk profiling simulation completed!");
        console.log("Final Risk Profile:");
        console.log(JSON.stringify(JSON.parse(result.risk_profile), null, 2));
        break;
      }
    }

  } catch (error) {
    console.error("❌ Error in simulateRiskProfiling:", error);
    throw error;
  }
}

/**
 * Main function to run the script
 */
async function main() {
  try {
    console.log("🔧 Risk Profiling Agent Test Script");
    console.log("===================================\n");

    // Check environment variables
    const requiredEnvVars = ['CDP_API_KEY_ID', 'CDP_API_KEY_SECRET'];
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      console.error("❌ Missing required environment variables:");
      missingVars.forEach(varName => console.error(`   - ${varName}`));
      console.log("\n💡 Please create a .env file with the required variables:");
      console.log("   CDP_API_KEY_ID=your_cdp_api_key_id");
      console.log("   CDP_API_KEY_SECRET=your_cdp_api_key_secret");
      console.log("   PRIVATE_KEY=your_private_key (optional, will generate if not provided)");
      console.log("   NETWORK_ID=base-sepolia (optional, defaults to base-sepolia)");
      console.log("   SMART_WALLET_ADDRESS=your_smart_wallet_address (optional)");
      process.exit(1);
    }

    // Run risk profiling simulation
    await simulateRiskProfiling();
    
    console.log("\n✨ Script completed successfully!");
    console.log("💡 The risk profiling system is ready for integration.");
    
  } catch (error) {
    console.error("💥 Script failed:", error);
    process.exit(1);
  }
}

// Run the script if this file is executed directly
if (require.main === module) {
  main();
}

module.exports = { 
  processAgentInteraction, 
  prepareAgentkitAndWalletProvider,
  calculateRiskScore,
  createRiskProfile,
  fetchCompoundData,
  fetchMorphoVaults,
  filterVaultsByRiskProfile,
  morphoVaultsToProtocols,
  computeRawMetrics,
  normalizeMetrics,
  computeAllocation,
  computeMetricsAndAllocation,
  RISK_QUESTIONNAIRE
}; 