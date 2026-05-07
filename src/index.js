const { createBot } = require('mineflayer');
const pathfinder = require('mineflayer-pathfinder').pathfinder;
const { EventHandler } = require('./bot/events');
const { Memory } = require('./bot/memory');
const { PhaseManager } = require('./phases/phaseManager');
const { TaskManager } = require('./tasks/taskManager');
const { Brain } = require('./cognitive/brain');
const { Perception } = require('./cognitive/perception');
const { Learning } = require('./cognitive/learning');

const CONFIG = {
  host: '127.0.0.1',
  port: 25565,
  username: 'GurtBot',
  hideErrors: false,
};

class GurtBot {
  constructor() {
    this.bot = null;
    this.isConnected = false;
    this.tickInterval = null;
  }

  async start() {
    console.log('[GurtBot] Starting...');
    console.log('[GurtBot] Version: 2.0 - Learning Edition');
    
    this.bot = createBot(CONFIG);
    this.bot.loadPlugin(pathfinder);
    
    this.memory = new Memory(this.bot);
    this.perception = new Perception(this.bot);
    this.learning = new Learning(this.bot, this.memory);
    this.brain = new Brain(this.bot, this.perception, this.memory, this.learning);
    this.phaseManager = new PhaseManager(this.bot, this.brain, this.memory, this.learning);
    this.taskManager = new TaskManager(this.bot, this.phaseManager);
    this.eventHandler = new EventHandler(this.bot, this);
    
    this.eventHandler.registerEvents();
    
    this.bot.once('spawn', () => {
      console.log('[GurtBot] Spawned!');
      this.isConnected = true;
      this.startCognitiveLoop();
      this.bot.chat('GurtBot v2 online. Learning from my mistakes.');
    });

    this.bot.on('end', (reason) => {
      console.log('[GurtBot] Disconnected:', reason);
      this.isConnected = false;
      this.stopCognitiveLoop();
      console.log('[GurtBot] Respawning in 5s...');
      setTimeout(() => this.start(), 5000);
    });

    this.bot.on('error', (err) => {
      console.error('[GurtBot] Error:', err.message);
    });
  }

  startCognitiveLoop() {
    this.tickInterval = setInterval(() => {
      if (this.isConnected) {
        this.cognitiveTick();
      }
    }, 500);
  }

  stopCognitiveLoop() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  async cognitiveTick() {
    try {
      await this.perception.update();
      await this.brain.think();
      await this.phaseManager.tick();
      await this.taskManager.tick();
      await this.memory.updateTick();
      this.learning.updatePosition?.();
    } catch (e) {
      // Silent fail
    }
  }

  getStatus() {
    const stats = this.learning.getStats?.() || {};
    return {
      connected: this.isConnected,
      health: this.bot.health?.toFixed(1) || '?',
      pos: this.bot.entity?.position,
      phase: this.phaseManager.currentPhase,
      ...stats
    };
  }
}

const gurtBot = new GurtBot();
gurtBot.start();

process.on('SIGINT', () => {
  console.log('\n[GurtBot] Shutting down...');
  gurtBot.stopCognitiveLoop();
  if (gurtBot.bot) gurtBot.bot.quit();
  process.exit(0);
});

module.exports = { GurtBot };
