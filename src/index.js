// GurtBot - Minecraft AI Bot
// Main entry point

const { createBot } = require('mineflayer');
const pathfinder = require('mineflayer-pathfinder').pathfinder;
const movements = require('mineflayer-pathfinder').movements;
const fs = require('fs');
const path = require('path');

// Import subsystems
const EventHandler = require('./src/bot/events');
const Memory = require('./src/bot/memory');
const PhaseManager = require('./src/phases/phaseManager');
const TaskManager = require('./src/tasks/taskManager');
const Brain = require('./src/cognitive/brain');
const Perception = require('./src/cognitive/perception');

// Configuration
const CONFIG = {
  host: 'localhost',
  port: 25565,
  username: 'GurtBot',
  hideErrors: false,
  checkTimeoutInterval: 30000,
};

class GurtBot {
  constructor() {
    this.bot = null;
    this.config = CONFIG;
    this.memory = null;
    this.eventHandler = null;
    this.phaseManager = null;
    this.taskManager = null;
    this.brain = null;
    this.perception = null;
    this.isConnected = false;
    this.tickInterval = null;
  }

  async start() {
    console.log('[GurtBot] Starting up...');
    console.log('[GurtBot] Version: 1.0.0');
    console.log('[GurtBot] Connecting to Minecraft server...');

    // Create bot instance
    this.bot = createBot(this.config);
    this.bot.loadPlugin(pathfinder);

    // Initialize subsystems
    this.memory = new Memory(this.bot);
    this.perception = new Perception(this.bot);
    this.brain = new Brain(this.bot, this.perception, this.memory);
    this.phaseManager = new PhaseManager(this.bot, this.brain, this.memory);
    this.taskManager = new TaskManager(this.bot, this.phaseManager);
    this.eventHandler = new EventHandler(this.bot, this);

    // Set up event handlers
    this.eventHandler.registerEvents();

    // Handle spawn
    this.bot.once('spawn', () => {
      console.log('[GurtBot] Spawned in world!');
      this.isConnected = true;

      // Set up pathfinder movements
      const movements = new (require('mineflayer-pathfinder').movements)(this.bot);
      this.bot.pathfinder.setMovements(movements);

      // Start main loop
      this.startCognitiveLoop();

      // Announce presence
      this.bot.chat('GurtBot online. Powered by OpenClaw AI.');
    });

    // Handle disconnect
    this.bot.on('end', (reason) => {
      console.log('[GurtBot] Disconnected:', reason);
      this.isConnected = false;
      this.stopCognitiveLoop();
      this.reconnect();
    });

    // Handle errors
    this.bot.on('error', (err) => {
      console.error('[GurtBot] Error:', err.message);
    });
  }

  startCognitiveLoop() {
    // Main cognitive tick - runs every 500ms
    this.tickInterval = setInterval(() => {
      if (this.isConnected && this.bot && this.bot.player) {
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
      // Update world perception
      await this.perception.update();

      // Run brain decision making
      await this.brain.think();

      // Update current phase behavior
      await this.phaseManager.tick();

      // Process any active tasks
      await this.taskManager.tick();

      // Update memory with new info
      await this.memory.updateTick();
    } catch (error) {
      // Don't let errors crash the bot
    }
  }

  reconnect() {
    console.log('[GurtBot] Attempting to reconnect in 5 seconds...');
    setTimeout(() => {
      this.start();
    }, 5000);
  }

  // API for sending messages to chat
  say(message) {
    if (this.bot && this.isConnected) {
      this.bot.chat(message);
    }
  }

  // Get bot status
  getStatus() {
    return {
      connected: this.isConnected,
      position: this.bot ? this.bot.entity.position : null,
      health: this.bot ? this.bot.health : 0,
      food: this.bot ? this.bot.food : 0,
      currentPhase: this.phaseManager ? this.phaseManager.currentPhase : null,
      activeTasks: this.taskManager ? this.taskManager.getActiveTasks().length : 0,
    };
  }

  // Assign a task to the bot
  assignTask(task) {
    console.log('[GurtBot] New task assigned:', task.type);
    this.taskManager.addTask(task);
  }

  // Emergency stop
  stop() {
    console.log('[GurtBot] Shutting down...');
    this.stopCognitiveLoop();
    if (this.bot) {
      this.bot.quit();
    }
  }
}

// Start the bot
const gurtBot = new GurtBot();
gurtBot.start();

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n[GurtBot] Received SIGINT, shutting down gracefully...');
  gurtBot.stop();
  process.exit(0);
});

module.exports = { GurtBot };