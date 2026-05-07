// Simple test to verify mineflayer connects
const { createBot } = require('mineflayer');

const bot = createBot({
  host: 'localhost',
  port: 25565,
  username: 'GurtBot',
});

bot.on('spawn', () => {
  console.log('[Test] Bot spawned successfully!');
  console.log('[Test] Position:', bot.entity.position);
  bot.chat('GurtBot test connection successful!');
  
  setTimeout(() => {
    const pos = bot.entity.position;
    console.log('[Test] Position: x=' + pos.x.toFixed(1) + ' y=' + pos.y.toFixed(1) + ' z=' + pos.z.toFixed(1));
    console.log('[Test] Health: ' + bot.health.toFixed(1));
    console.log('[Test] Food: ' + bot.food);
    bot.quit();
    process.exit(0);
  }, 3000);
});

bot.on('error', (err) => {
  console.error('[Test] Error:', err.message);
  process.exit(1);
});

bot.on('end', (reason) => {
  console.log('[Test] Disconnected:', reason);
});
