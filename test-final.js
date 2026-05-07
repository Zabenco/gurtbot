const { createBot } = require('mineflayer');
const bot = createBot({
  host: '127.0.0.1',
  port: 25565,
  username: 'GurtBot',
});

bot.on('spawn', () => {
  console.log('[GurtBot] Spawned in world!');
  const pos = bot.entity.position;
  console.log('[GurtBot] Position: ' + pos.x + ', ' + pos.y + ', ' + pos.z);
  console.log('[GurtBot] Health: ' + bot.health);
  console.log('[GurtBot] Food: ' + bot.food);
  
  // Test chat
  bot.chat('Hello from GurtBot!');
  console.log('[GurtBot] Sent greeting');
  
  setTimeout(() => {
    console.log('[GurtBot] Test complete - disconnecting');
    bot.quit();
    process.exit(0);
  }, 5000);
});

bot.on('error', (err) => {
  console.error('[GurtBot] Error:', err.message);
  process.exit(1);
});

bot.on('end', (reason) => {
  console.log('[GurtBot] Disconnected:', reason);
});

console.log('[GurtBot] Connecting to server...');
