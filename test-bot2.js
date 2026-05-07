const { createBot } = require('mineflayer');
const bot = createBot({
  host: '127.0.0.1',
  port: 25565,
  username: 'GurtBot',
  hideErrors: false,
});

bot.on('spawn', () => {
  console.log('[Test] Bot spawned!');
  console.log('[Test] Health:', bot.health.toFixed(1));
  console.log('[Test] Pos:', bot.entity.position);
  setTimeout(() => {
    bot.quit();
    process.exit(0);
  }, 2000);
});

bot.on('error', (err) => {
  console.error('[Test] ERROR:', err.message);
});

bot.on('end', (reason) => {
  console.log('[Test] End:', reason);
  process.exit(0);
});

bot.on('login', () => {
  console.log('[Test] Login event');
});

console.log('[Test] Connecting...');
