/**
 * Test script to verify unified wallet flow
 * 
 * This script tests that both chat interface and agent API use the same Smart Wallet Primary approach
 * 
 * Usage: npx tsx scripts/test-unified-wallet-flow.ts
 */

// Load environment variables from .env file
import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Test wallet address - using a proper Ethereum address format
const TEST_USER_WALLET = "0x" + "4".repeat(40); // Valid Ethereum address format

async function testUnifiedWalletFlow() {
  console.log(`
================================================================================
🔄 Testing Unified Wallet Flow (Smart Wallet Primary)
================================================================================
`);

  try {
    // Clean up any existing test data first
    await cleanupTestData();

    console.log(`Step 1: Testing Chat Interface Flow (/api/agent-wallet)`);
    
    // 1. Test the chat interface flow (what usePrivyWallet calls)
    console.log(`Making POST request to /api/agent-wallet...`);
    const chatResponse = await fetch('http://localhost:3000/api/agent-wallet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userWalletAddress: TEST_USER_WALLET })
    });
    
    const chatData = await chatResponse.json();
    console.log(`✅ Chat interface response:`, chatData);
    
    // 2. Test the GET endpoint (check existing wallet)
    console.log(`\nStep 2: Testing GET request to /api/agent-wallet...`);
    const getResponse = await fetch(`http://localhost:3000/api/agent-wallet?userWalletAddress=${encodeURIComponent(TEST_USER_WALLET)}`);
    const getData = await getResponse.json();
    console.log(`✅ GET response:`, getData);
    
    // 3. Test the agent API flow (what agent chat calls)
    console.log(`\nStep 3: Testing Agent API Flow (/api/agent)`);
    const agentResponse = await fetch('http://localhost:3000/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        userMessage: "show my wallet details",
        userWalletAddress: TEST_USER_WALLET 
      })
    });
    
    const agentData = await agentResponse.json();
    console.log(`✅ Agent API response:`, agentData.response?.substring(0, 200) + "...");
    
    // 4. Analysis
    console.log(`\n🔍 Analysis:`);
    
    const chatWalletAddress = chatData.smartWalletAddress || chatData.agentWalletAddress;
    const getWalletAddress = getData.smartWalletAddress || getData.agentWalletAddress;
    
    console.log(`- Chat Interface Smart Wallet: ${chatWalletAddress}`);
    console.log(`- GET Endpoint Smart Wallet: ${getWalletAddress}`);
    
    // Extract wallet address from agent response
    const walletAddressMatch = agentData.response?.match(/0x[a-fA-F0-9]{40}/);
    const agentWalletAddress = walletAddressMatch ? walletAddressMatch[0] : null;
    console.log(`- Agent API Smart Wallet: ${agentWalletAddress}`);
    
    // Check consistency
    if (chatWalletAddress && getWalletAddress && agentWalletAddress) {
      if (chatWalletAddress === getWalletAddress && getWalletAddress === agentWalletAddress) {
        console.log(`✅ SUCCESS: All three endpoints show the same wallet address!`);
        console.log(`✅ Unified Smart Wallet Address: ${chatWalletAddress}`);
      } else {
        console.log(`❌ INCONSISTENCY DETECTED:`);
        console.log(`   Chat: ${chatWalletAddress}`);
        console.log(`   GET:  ${getWalletAddress}`);
        console.log(`   Agent: ${agentWalletAddress}`);
      }
    } else {
      console.log(`⚠️  Some endpoints returned null/undefined addresses:`);
      console.log(`   Chat: ${chatWalletAddress || 'NULL'}`);
      console.log(`   GET:  ${getWalletAddress || 'NULL'}`);
      console.log(`   Agent: ${agentWalletAddress || 'NULL'}`);
    }
    
    // 5. Database verification
    console.log(`\nStep 4: Database Verification`);
    const dbMapping = await prisma.agentWalletMap.findUnique({
      where: { userWalletAddress: TEST_USER_WALLET }
    });
    
    if (dbMapping) {
      const dbWallet = await prisma.agentWallet.findUnique({
        where: { agent_id: dbMapping.agent_id }
      });
      
      console.log(`✅ Database Smart Wallet: ${dbWallet?.smartWalletAddress || 'Not deployed yet'}`);
      console.log(`✅ Database Signer: ${dbWallet?.walletPublicKey}`);
    } else {
      console.log(`❌ No database mapping found`);
    }
    
    console.log(`\n🎉 Unified wallet flow test completed!`);
    
  } catch (error) {
    console.error(`❌ Test failed:`, error);
    throw error;
  } finally {
    // Clean up test data
    await cleanupTestData();
  }
}

async function cleanupTestData() {
  try {
    // Delete the test user wallet mapping and agent wallet
    await prisma.agentWalletMap.deleteMany({
      where: { userWalletAddress: TEST_USER_WALLET }
    });
    
    // Find and delete any agent wallets that might be orphaned
    const orphanedWallets = await prisma.agentWallet.findMany({
      where: {
        NOT: {
          agent_id: {
            in: (await prisma.agentWalletMap.findMany()).map(m => m.agent_id)
          }
        }
      }
    });
    
    if (orphanedWallets.length > 0) {
      await prisma.agentWallet.deleteMany({
        where: {
          agent_id: {
            in: orphanedWallets.map(w => w.agent_id)
          }
        }
      });
    }
    
    console.log(`🧹 Cleaned up test data for ${TEST_USER_WALLET}`);
  } catch (error) {
    // Ignore cleanup errors
    console.log(`Note: Cleanup had some issues (this is normal):`, error);
  }
}

// Check environment variables
function checkEnvironmentVariables() {
  const required = [
    'DATABASE_URL',
    'CDP_API_KEY_ID', 
    'CDP_API_KEY_SECRET',
    'OPENAI_API_KEY'
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
  
  console.log(`✅ All required environment variables are present`);
}

// Main execution
async function main() {
  console.log(`
🔄 Unified Wallet Flow Test

This test verifies that both chat interface and agent API use the same Smart Wallet Primary approach:
1. Chat Interface (/api/agent-wallet) - called by usePrivyWallet hook
2. Agent API (/api/agent) - called by chat interface for agent responses
3. Both should create and use the SAME smart wallet address

================================================================================
`);

  checkEnvironmentVariables();
  await testUnifiedWalletFlow();
  
  console.log(`
================================================================================
🎉 Unified wallet flow test completed!

If successful, all three endpoints should show the same smart wallet address,
proving that the chat interface and agent API are now unified under the 
Smart Wallet Primary approach.
================================================================================
`);
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Test failed:', error);
      process.exit(1);
    });
}