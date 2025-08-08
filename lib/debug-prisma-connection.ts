import { PrismaClient } from '@prisma/client';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { Address, Hex } from 'viem';

// Create a standalone Prisma client instance for testing
const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

/**
 * Debug function to test Prisma database connectivity and agent wallet creation
 */
async function testPrismaConnection() {
  try {
    // 1. Test basic database connection
    console.log('Testing database connection...');
    await prisma.$connect();
    console.log('✅ Database connection successful!');

    // 2. Count existing agent wallets
    const walletCount = await prisma.agentWallet.count();
    console.log(`Current agent wallet count: ${walletCount}`);

    // 3. Count wallet mappings
    const mappingCount = await prisma.agentWalletMap.count();
    console.log(`Current agent wallet mapping count: ${mappingCount}`);

    // 4. Test creating a test agent wallet
    const testUserWalletAddress = '0xTestWalletAddress' + Date.now().toString();
    console.log(`Creating test agent wallet for ${testUserWalletAddress}...`);
    
    const newPrivateKey = generatePrivateKey();
    const account = privateKeyToAccount(newPrivateKey);
    const newAgentId = `test-${Date.now()}`;
    
    // 5. Create wallet and mapping
    await prisma.$transaction([
      prisma.agentWallet.create({
        data: {
          agent_id: newAgentId,
          walletPrivateKey: newPrivateKey,
          walletPublicKey: account.address
        }
      }),
      prisma.agentWalletMap.create({
        data: {
          agent_id: newAgentId,
          userWalletAddress: testUserWalletAddress
        }
      })
    ]);
    
    console.log('✅ Test agent wallet created successfully!');

    // 6. Verify wallet was created by fetching it
    const createdWallet = await prisma.agentWallet.findUnique({
      where: { agent_id: newAgentId }
    });
    
    if (createdWallet) {
      console.log('✅ Test agent wallet verified in database:');
      console.log({
        agentId: createdWallet.agent_id,
        agentAddress: createdWallet.walletPublicKey,
      });
    } else {
      console.log('❌ Failed to verify test wallet creation');
    }

    // 7. Clean up test data
    const deleteResult = await prisma.$transaction([
      prisma.agentWalletMap.delete({
        where: { agent_id: newAgentId }
      }),
      prisma.agentWallet.delete({
        where: { agent_id: newAgentId }
      })
    ]);
    
    console.log('✅ Test data cleaned up successfully');
    
    // 8. Check database URL (censored for security)
    const dbUrl = process.env.DATABASE_URL || '';
    if (dbUrl) {
      const censoredUrl = dbUrl.replace(/\/\/([^:]+):([^@]+)@/, '//[USERNAME]:[PASSWORD]@');
      console.log(`Database URL pattern: ${censoredUrl}`);
    } else {
      console.log('❌ DATABASE_URL environment variable is not set');
    }

    console.log('Database diagnostics complete!');
  } catch (error) {
    console.error('❌ Error during database diagnostics:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Only run if this script is executed directly
if (require.main === module) {
  testPrismaConnection()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { testPrismaConnection };
