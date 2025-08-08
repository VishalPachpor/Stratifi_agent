/**
 * Test script to simulate the exact API call that the chat interface makes
 * 
 * This script tests the /api/agent endpoint with the same request format
 * that the chat interface uses to identify where the API errors are occurring.
 * 
 * Required environment variables:
 * - DATABASE_URL: Connection string for the Prisma database
 * - CDP_API_KEY_ID: Coinbase Developer Platform API key ID
 * - CDP_API_KEY_SECRET: Coinbase Developer Platform API key secret
 * - OPENAI_API_KEY: OpenAI API key for text generation
 * - NETWORK_ID: Optional, defaults to base-sepolia
 * 
 * Usage: npx tsx scripts/test-agent-api-call.ts
 */

// Load environment variables from .env file
import dotenv from 'dotenv';
dotenv.config();

import { AgentWalletService } from "../lib/services/agent-wallet-service";
import { prisma } from "../lib/prisma";

// Test wallet address - using a proper Ethereum address format
const TEST_USER_WALLET = "0x" + "1".repeat(40); // Valid Ethereum address format

// Helper to print test section headers
const printSection = (title: string) => {
  console.log("\n" + "=".repeat(80));
  console.log(`🧪 ${title}`);
  console.log("=".repeat(80) + "\n");
};

// Check required environment variables
function checkEnvironmentVariables(): boolean {
  const required = ['DATABASE_URL', 'CDP_API_KEY_ID', 'CDP_API_KEY_SECRET', 'OPENAI_API_KEY'];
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
 * Simulate the exact API call that the chat interface makes
 */
async function testAgentApiCall() {
  try {
    // First check if all required environment variables are present
    if (!checkEnvironmentVariables()) {
      return;
    }
    printSection("Starting Agent API Call Test");
    
    // 1. Test database connection
    printSection("Testing Database Connection");
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log("✅ Database connection successful");
    } catch (error) {
      console.error("❌ Database connection failed:", error);
      return;
    }
    
    // 2. Create a test agent wallet
    printSection("Creating Test Agent Wallet");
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
    
    // 3. Simulate the exact API call that the chat interface makes
    printSection("Testing Agent API Call");
    try {
      console.log(`Making API call to /api/agent with user wallet: ${TEST_USER_WALLET}`);
      
      // Simulate the exact request that the chat interface makes
      const requestBody = {
        userMessage: "Hello, can you help me with my portfolio?",
        userWalletAddress: TEST_USER_WALLET
      };
      
      console.log("Request body:", JSON.stringify(requestBody, null, 2));
      
      // Import the POST function directly to test it
      const { POST } = await import("../app/api/agent/route");
      
      // Create a mock request object
      const mockRequest = {
        json: async () => requestBody
      } as Request;
      
      console.log("Calling POST function...");
      const response = await POST(mockRequest);
      
      console.log("✅ API call completed successfully");
      console.log("Response status:", response.status);
      
      const responseData = await response.json();
      console.log("Response data:", JSON.stringify(responseData, null, 2));
      
      if (responseData.error) {
        console.error("❌ API returned an error:", responseData.error);
        return;
      }
      
      if (responseData.response) {
        console.log("✅ API returned a successful response");
        console.log("Response preview:", responseData.response.substring(0, 100) + "...");
      }
      
    } catch (error) {
      console.error("❌ Failed to make API call:", error);
      console.error("Error details:", error instanceof Error ? error.message : error);
      return;
    }
    
    // 4. Test cleanup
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
    console.log("🎉 API call test completed successfully!");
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
🧪 Agent API Call Test Instructions:

1. Make sure you have the following in your .env file:
   - DATABASE_URL=your_prisma_db_url
   - CDP_API_KEY_ID=your_coinbase_api_key_id
   - CDP_API_KEY_SECRET=your_coinbase_api_key_secret
   - OPENAI_API_KEY=your_openai_api_key
   - NETWORK_ID=base-sepolia (or another network ID)

2. Run the test with: npx tsx scripts/test-agent-api-call.ts

3. The test will simulate the exact API call that the chat interface makes:
   - Database connection
   - Agent wallet creation
   - Direct API call to /api/agent
   - Response validation

4. This will help identify if the issue is in the API logic or the web interface
  `);
}

// Print the instructions first
printInstructions();

// Run the test
testAgentApiCall()
  .then(() => {
    console.log('\n✅ Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Test failed with error:", error);
    process.exit(1);
  }); 