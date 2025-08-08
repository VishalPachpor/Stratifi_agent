/**
 * Test script to verify the full agent wallet flow
 * 
 * This script tests:
 * 1. Database connection
 * 2. Creating a test agent wallet
 * 3. Retrieving an existing agent wallet
 * 4. Initializing the wallet provider with the agent wallet
 * 5. Testing cleanup
 * 
 * Required environment variables:
 * - DATABASE_URL: Connection string for the Prisma database
 * - CDP_API_KEY_ID: Coinbase Developer Platform API key ID
 * - CDP_API_KEY_SECRET: Coinbase Developer Platform API key secret
 * - NETWORK_ID: Optional, defaults to base-sepolia
 * 
 * Usage: npx tsx scripts/test-agent-wallet-flow.ts
 */

// Load environment variables from .env file
import dotenv from 'dotenv';
dotenv.config();

import { AgentWalletService } from "../lib/services/agent-wallet-service";
import { prisma } from "../lib/prisma";
import { SmartWalletProvider } from "@coinbase/agentkit";
import { privateKeyToAccount } from "viem/accounts";
import { Address } from "viem";

// Test wallet address - using timestamp to ensure uniqueness
const TEST_USER_WALLET = "0xTestUserWallet" + Date.now().toString() as Address;

// Helper to print test section headers
const printSection = (title: string) => {
  console.log("\n" + "=".repeat(80));
  console.log(`🧪 ${title}`);
  console.log("=".repeat(80) + "\n");
};

// Check required environment variables
function checkEnvironmentVariables(): boolean {
  const required = ['DATABASE_URL', 'CDP_API_KEY_ID', 'CDP_API_KEY_SECRET'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach(key => console.error(`  - ${key}`));
    console.error('\nPlease create or update your .env file with these variables.');
    return false;
  }
  
  console.log('✅ All required environment variables are present');
  return true;
};

/**
 * Test the agent wallet flow
 */
async function testAgentWalletFlow() {
  try {
    // First check if all required environment variables are present
    if (!checkEnvironmentVariables()) {
      return;
    }
    printSection("Starting Agent Wallet Flow Test");
    
    // 1. Test database connection
    printSection("Testing Database Connection");
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log("✅ Database connection successful");
    } catch (error) {
      console.error("❌ Database connection failed:", error);
      return;
    }
    
    // 2. Test agent wallet creation
    printSection("Testing Agent Wallet Creation");
    let walletData;
    try {
      console.log(`Creating agent wallet for test user wallet: ${TEST_USER_WALLET}`);
      walletData = await AgentWalletService.getOrCreateAgentWallet(TEST_USER_WALLET);
      console.log("✅ Agent wallet created successfully");
      console.log("Agent wallet data:", {
        agentId: walletData.agentId,
        agentAddress: walletData.agentWalletAddress,
        privateKeyExists: !!walletData.privateKey
      });
    } catch (error) {
      console.error("❌ Failed to create agent wallet:", error);
      return;
    }
    
    // 3. Test agent wallet retrieval
    printSection("Testing Agent Wallet Retrieval");
    try {
      console.log(`Retrieving existing agent wallet for test user wallet: ${TEST_USER_WALLET}`);
      const existingWallet = await AgentWalletService.getOrCreateAgentWallet(TEST_USER_WALLET);
      console.log("✅ Existing agent wallet retrieved successfully");
      
      // Verify data consistency
      if (existingWallet.agentId === walletData.agentId && 
          existingWallet.agentWalletAddress === walletData.agentWalletAddress) {
        console.log("✅ Wallet data is consistent");
      } else {
        console.error("❌ Wallet data inconsistency detected:");
        console.error("Original:", { id: walletData.agentId, address: walletData.agentWalletAddress });
        console.error("Retrieved:", { id: existingWallet.agentId, address: existingWallet.agentWalletAddress });
      }
    } catch (error) {
      console.error("❌ Failed to retrieve agent wallet:", error);
    }
    
    // 4. Test wallet provider initialization
    printSection("Testing Wallet Provider Initialization");
    try {
      const { privateKey, agentWalletAddress } = walletData;
      console.log(`Agent wallet address: ${agentWalletAddress}`);
      console.log("Creating signer from private key");
      const signer = privateKeyToAccount(privateKey);
      
      console.log(`Initializing wallet provider with network ID: ${process.env.NETWORK_ID || "base-sepolia"}`);
      console.log(`CDP API Keys present: ${!!process.env.CDP_API_KEY_ID && !!process.env.CDP_API_KEY_SECRET}`);
      
      const walletProviderConfig = {
        networkId: process.env.NETWORK_ID || "base-sepolia",
        signer,
        smartWalletAddress: undefined,
        paymasterUrl: undefined,
      };
      
      console.log("Using wallet provider config:", JSON.stringify({
        ...walletProviderConfig,
        signer: '[HIDDEN]' // Don't log the actual signer for security
      }, null, 2));
      
      const walletProvider = await SmartWalletProvider.configureWithWallet(walletProviderConfig);
      
      console.log("✅ Wallet provider initialized successfully");
      console.log("Wallet provider address:", walletProvider.getAddress());
    } catch (error) {
      console.error("❌ Failed to initialize wallet provider:", error);
      console.error("Error details:", error instanceof Error ? error.message : error);
    }
    
    // 5. Test cleanup
    printSection("Cleaning Up Test Data");
    try {
      // Delete mapping first (due to foreign key constraint)
      await prisma.agentWalletMap.deleteMany({
        where: { userWalletAddress: TEST_USER_WALLET }
      });
      console.log("✅ Test user wallet mapping deleted");
      
      // Then delete the agent wallet
      await prisma.agentWallet.deleteMany({
        where: { agent_id: walletData.agentId }
      });
      console.log("✅ Test agent wallet deleted");
    } catch (error) {
      console.error("❌ Failed to clean up test data:", error);
    }
    
    printSection("Test Complete");
  } catch (error) {
    console.error("❌ Unexpected error during test:", error);
  } finally {
    // Close the Prisma client
    await prisma.$disconnect();
  }
}

// Print instructions
function printInstructions() {
  console.log(`
📋 Instructions:

1. Make sure you have the following in your .env file:
   - DATABASE_URL=your_prisma_db_url
   - CDP_API_KEY_ID=your_coinbase_api_key_id
   - CDP_API_KEY_SECRET=your_coinbase_api_key_secret
   - NETWORK_ID=base-sepolia (or another network ID)

2. Run the test with: npx tsx scripts/test-agent-wallet-flow.ts

3. The test will create a temporary wallet, verify storage/retrieval,
   and test wallet provider initialization
  `);
}

// Print the instructions first
printInstructions();

// Run the test
testAgentWalletFlow()
  .then(() => {
    console.log('\n✅ Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Test failed with error:", error);
    process.exit(1);
  });
