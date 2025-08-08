# Risk Profiling Agent

This folder contains a comprehensive risk profiling and DeFi allocation system that guides users through risk assessment and automatically computes optimal allocations across DeFi protocols.

## risk-profiling-agent.js 🎯 **Main Agent**

A complete risk profiling and allocation system that:

### **Core Features**

1. **📊 Risk Assessment Questionnaire**
   - 5-question risk tolerance assessment
   - Calculates 0-10 risk score based on responses
   - Maps risk score to aggressiveness factor for DeFi allocations

2. **💰 Real-time DeFi Data Integration**
   - **Compound Finance**: Fetches real-time TVL and protocol data via AgentKit + DeFiLlama
   - **Morpho Vaults**: Fetches vault data via GraphQL API (Base chain)
   - **Risk-based filtering**: Filters vaults based on user's risk profile

3. **🏆 Top 3 Vault Selection**
   - Filters vaults by risk profile criteria (TVL, whitelist, chain, APY)
   - Sorts by TVL and selects top 3 vaults
   - Ensures highest quality, most liquid vaults

4. **📈 Advanced Metrics Computation**
   - **APY**: Total yield including rewards
   - **Utilization**: Borrowed vs supplied ratio
   - **TVL Momentum**: Growth rate over time
   - **Collateral Cushion**: Safety margin calculations
   - **Concentration Risk**: Token diversification analysis
   - **Chain Diversification**: HHI across chains

5. **🎯 Risk-Based Allocation**
   - **Conservative** (0.7x): Established protocols, high TVL, low APY
   - **Moderate** (1.0x): Balanced approach, mix of protocols
   - **Aggressive** (1.3x): Higher yields, experimental protocols

### **Risk Categories**

| Category | Risk Score | Aggressiveness | Description |
|----------|------------|----------------|-------------|
| **Ultra-Conservative** | 0-3 | 0.7x | Prefer stability; scale down allocations by 30% |
| **Moderate** | 3-6 | 1.0x | Neutral stance; use full budget |
| **Aggressive** | 6-10 | 1.3x | Chase yields; boost allocations by 30% |

### **Prerequisites**

1. **Environment Variables**: Create a `.env` file in the project root with:
   ```env
   CDP_API_KEY_ID=your_cdp_api_key_id
   CDP_API_KEY_SECRET=your_cdp_api_key_secret
   PRIVATE_KEY=your_private_key (optional, will generate if not provided)
   NETWORK_ID=base-sepolia (optional, defaults to base-sepolia)
   SMART_WALLET_ADDRESS=your_smart_wallet_address (optional)
   ```

2. **Dependencies**: Make sure all project dependencies are installed:
   ```bash
   npm install
   # or
   bun install
   ```

### **Usage**

#### Option 1: Using npm script (recommended)
```bash
npm run test:risk-profiling
```

#### Option 2: Direct execution
```bash
node test/risk-profiling-agent.js
```

#### Option 3: Using bun
```bash
bun run test/risk-profiling-agent.js
```

### **Questionnaire Flow**

The agent guides users through 5 risk assessment questions:

1. **Portfolio Drop Response**: How would you react to a 20% portfolio drop?
2. **DeFi Exposure Comfort**: What % of assets are you comfortable exposing to DeFi?
3. **Investment Horizon**: What's your primary 12-month goal?
4. **New Protocol Risk**: How do you approach new protocols with high APY?
5. **Liquidation Tolerance**: How would you feel about a 10% liquidation penalty?

### **Example Output**

```
🔧 Risk Profiling Agent Test Script
===================================
🧪 Simulating Risk Profiling Process...
📝 Simulating questionnaire responses...
Question 1: User answered "B"
Agent Response: Question 1 of 5:
If your portfolio suddenly dropped 20% in one week, what would you do?
Please respond with A, B, or C:
A. Panic-sell everything
B. Hold and wait
C. Buy more at the dip
Your answer will help determine your risk tolerance for DeFi investments.
Question 2: User answered "B"
Question 3: User answered "C"
Question 4: User answered "A"
Question 5: User answered "C"
🎉 Risk profiling complete!
📊 Your Risk Assessment:
• Risk Score: 6.0/10
• Category: Aggressive
• Aggressiveness Factor: 1.3
• Strategy: Chase yields; boost allocations by 30%
💡 Recommendations:
• Allocation Strategy: Aggressive
• Max DeFi Exposure: 40-50%
• Protocol Selection: Include experimental protocols
• Risk Management: Concentrated positions acceptable
💰 DeFi Allocation Strategy (Budget: $50,000):
• Compound Finance: $15,234.56 (30.5%)
• Morpho USDC Vault (base): $12,456.78 (24.9%)
• Morpho WETH Vault (base): $8,901.23 (17.8%)
📈 Summary:
• Total Allocated: $36,592.57
• Budget Utilization: 73.2%
Your risk profile and allocation strategy have been saved and are ready for implementation!
```

### **Data Sources**

#### **Compound Finance (via AgentKit + DeFiLlama)**
- **Real-time TVL**: Fetched from DeFiLlama API
- **Protocol Data**: Name, chains, category, URL
- **Security Metrics**: Audit information and governance scores

#### **Morpho Vaults (via GraphQL)**
- **Base Chain Only**: Focused on Base network vaults
- **Vault Metrics**: APY, TVL, whitelist status, chain info
- **Risk Filtering**: Based on user's risk profile criteria

### **Risk-Based Filtering Criteria**

#### **Conservative (≤ 0.7x)**
- ✅ Established chains only (Ethereum, Base, Arbitrum, Polygon)
- ✅ Minimum TVL: $1,000,000
- ✅ Maximum APY: 20%
- ✅ Minimum Net APY: 1%

#### **Moderate (0.7x - 1.0x)**
- ✅ Moderate chains (adds Optimism)
- ✅ Minimum TVL: $100,000
- ✅ Maximum APY: 50%

#### **Aggressive (> 1.0x)**
- ✅ Any chain
- ✅ Minimum TVL: $10,000
- ✅ Maximum APY: 100%

### **Integration with AgentKit**

The risk profiling agent integrates seamlessly with AgentKit:

```javascript
const { processAgentInteraction } = require('./test/risk-profiling-agent.js');

// Initialize AgentKit
const { agentkit, walletProvider } = await prepareAgentkitAndWalletProvider();

// Process user interaction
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

// Get agent response with allocation strategy
console.log(result.agent_response);
```

### **Exported Functions**

```javascript
module.exports = { 
  processAgentInteraction,           // Main agent interaction function
  prepareAgentkitAndWalletProvider, // AgentKit initialization
  calculateRiskScore,               // Risk score calculation
  createRiskProfile,                // Risk profile creation
  fetchCompoundData,                // Compound Finance data fetching
  fetchMorphoVaults,               // Morpho vaults fetching
  filterVaultsByRiskProfile,       // Risk-based vault filtering
  morphoVaultsToProtocols,         // Vault to protocol transformation
  computeRawMetrics,               // Raw metrics computation
  normalizeMetrics,                // Metrics normalization
  computeAllocation,               // Allocation computation
  computeMetricsAndAllocation,     // Complete allocation workflow
  RISK_QUESTIONNAIRE              // Questionnaire configuration
};
```

### **Troubleshooting**

1. **Missing Environment Variables**: The script checks for required environment variables and provides helpful error messages.

2. **DeFiLlama API Issues**: If Compound data fetching fails, the script will throw an error (no fallback data).

3. **Morpho GraphQL Issues**: If Morpho vault fetching fails, the script will return an empty array and continue.

4. **AgentKit Initialization**: Detailed logging helps debug AgentKit setup issues.

### **Future Enhancements**

- **Additional Protocols**: Support for more DeFi protocols
- **Dynamic Budget**: User-provided budget instead of fixed $50,000
- **Portfolio Rebalancing**: Periodic rebalancing based on market conditions
- **Risk Monitoring**: Real-time risk monitoring and alerts
- **Multi-Chain Support**: Support for additional blockchain networks

### **Architecture**

```
User Input → Risk Assessment → Data Fetching → Filtering → Metrics → Allocation → Response
     ↓              ↓              ↓            ↓         ↓         ↓          ↓
Questionnaire → Risk Score → Compound/Morpho → Top 3 → Normalize → Weights → Strategy
```

The system provides a complete end-to-end solution for risk-based DeFi allocation, from initial risk assessment to final allocation strategy.