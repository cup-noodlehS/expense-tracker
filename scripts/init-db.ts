// Database initialization script
// Run with: npx tsx scripts/init-db.ts

import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment variables from .env.local
config({ path: resolve(__dirname, '../.env.local') });

async function main() {
  console.log('Initializing database...\n');

  try {
    // Import after env vars are loaded
    const { initializeIndexes } = await import('../src/lib/db/models/index.js');

    // Create indexes
    await initializeIndexes();

    console.log('\n✓ Database initialized successfully!');
    console.log('\nNext steps:');
    console.log('1. Start the development server: npm run dev');
    console.log('2. Visit http://localhost:3000');
    console.log('3. Register your first user (they will be a regular user)');
    console.log('4. To make a user an admin, update their document in MongoDB:');
    console.log('   db.users.updateOne({ username: "youruser" }, { $set: { isAdmin: true } })');

    process.exit(0);
  } catch (error) {
    console.error('\n✗ Error initializing database:', error);
    process.exit(1);
  }
}

main();
