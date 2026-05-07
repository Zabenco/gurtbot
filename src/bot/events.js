// Event Handler - Manages all Minecraft events

class EventHandler {
  constructor(bot, gurtBot) {
    this.bot = bot;
    this.gurtBot = gurtBot;
  }

  registerEvents() {
    // Chat messages
    this.bot.on('chat', (username, message) => {
      this.handleChat(username, message);
    });

    // Whisper messages
    this.bot.on('whisper', (username, message) => {
      this.handleWhisper(username, message);
    });

    // Entity spawn
    this.bot.on('entitySpawn', (entity) => {
      this.handleEntitySpawn(entity);
    });

    // Entity death
    this.bot.on('entityDead', (entity) => {
      this.handleEntityDeath(entity);
    });

    // Health changes
    this.bot.on('health', () => {
      this.handleHealthChange();
    });

    // Death
    this.bot.on('death', () => {
      this.handleDeath();
    });

    // Kicked
    this.bot.on('kicked', (reason) => {
      console.log('[EventHandler] Bot was kicked:', reason);
    });

    // Physical damage
    this.bot.on('physicsTick', () => {
      // Called every physics tick
    });

    // Block interaction
    this.bot.on('blockUpdate', (oldBlock, newBlock) => {
      // World changed
    });

    // Inventory changes
    this.bot.on('inventoryUpdate', () => {
      this.gurtBot.memory?.updateInventory();
    });

    // Window open
    this.bot.on('windowOpen', (window) => {
      // Handle window opening
    });

    // Window close
    this.bot.on('windowClose', (window) => {
      // Handle window closing
    });

    // Collect block start
    this.bot.on('collect', (entity) => {
      // Started collecting something
    });

    console.log('[EventHandler] All events registered');
  }

  handleChat(username, message) {
    // Don't respond to own messages
    if (username === this.bot.username) return;

    console.log(`[Chat] ${username}: ${message}`);

    // Log to memory
    this.gurtBot.memory?.addChatLog(username, message);

    // Check for commands or mentions
    if (message.toLowerCase().includes('gurtbot')) {
      this.handleMention(username, message);
    }
  }

  handleWhisper(username, message) {
    console.log(`[Whisper] ${username}: ${message}`);

    // Parse command
    if (message.startsWith('!')) {
      this.handleCommand(username, message.slice(1));
    } else {
      // Let brain handle the conversation
      this.gurtBot.brain?.handleConversation(username, message);
    }
  }

  handleMention(username, message) {
    // Someone mentioned the bot
    const context = {
      type: 'mention',
      username: username,
      message: message,
      time: Date.now()
    };

    this.gurtBot.brain?.react('player_mention', context);
  }

  handleCommand(username, command) {
    const parts = command.split(' ');
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    switch(cmd) {
      case 'status':
        this.gurtBot.say(`Health: ${this.bot.health.toFixed(1)}, Pos: ${JSON.stringify(this.bot.entity.position)}`);
        break;
      case 'come':
        this.gurtBot.phaseManager?.setPhase('explore');
        this.gurtBot.say('On my way!');
        break;
      case 'follow':
        this.gurtBot.phaseManager?.setPhase('follow', { target: username });
        break;
      case 'stop':
        this.gurtBot.phaseManager?.setPhase('idle');
        this.gurtBot.say('Stopping.');
        break;
      case 'fight':
        this.gurtBot.phaseManager?.setPhase('combat');
        this.gurtBot.say('Entering combat mode.');
        break;
      case 'build':
        const structure = args[0] || 'house';
        this.gurtBot.phaseManager?.setPhase('build', { structure });
        this.gurtBot.say(`Building ${structure}...`);
        break;
      case 'gather':
        const resource = args[0] || 'wood';
        this.gurtBot.phaseManager?.setPhase('gather', { resource });
        this.gurtBot.say(`Gathering ${resource}...`);
        break;
      case 'tasks':
        const tasks = this.gurtBot.taskManager?.getActiveTasks();
        this.gurtBot.say(`Active tasks: ${tasks?.length || 0}`);
        break;
      case 'inventory':
      case 'inv':
        this.gurtBot.say(this.gurtBot.memory?.getInventorySummary() || 'Inventory empty');
        break;
      case 'help':
        this.gurtBot.say('Commands: status, come, follow, stop, fight, build <type>, gather <resource>, tasks, inventory, help');
        break;
      default:
        this.gurtBot.say(`Unknown command: ${cmd}`);
    }
  }

  handleEntitySpawn(entity) {
    // Entity types: player, mob, animal, object
    if (entity.type === 'player') {
      console.log(`[Entity] Player joined: ${entity.username}`);
      this.gurtBot.brain?.react('player_join', { username: entity.username, entity });
    } else if (entity.type === 'mob') {
      console.log(`[Entity] Mob spawned: ${entity.name}`);
      this.gurtBot.brain?.react('mob_spawn', { name: entity.name, entity });
      // Check if dangerous
      if (this.isDangerous(entity)) {
        this.gurtBot.brain?.react('threat_detected', { type: 'dangerous_mob', entity });
      }
    } else if (entity.type === 'animal') {
      console.log(`[Entity] Animal spawned: ${entity.name}`);
      this.gurtBot.brain?.react('animal_nearby', { name: entity.name, entity });
    }
  }

  handleEntityDeath(entity) {
    console.log(`[Entity] ${entity.name || entity.type} died`);
    this.gurtBot.memory?.recordKill(entity);
  }

  handleHealthChange() {
    const health = this.bot.health;
    if (health < 4) {
      this.gurtBot.brain?.react('low_health', { health });
    }
  }

  handleDeath() {
    console.log('[EventHandler] Bot died!');
    this.gurtBot.brain?.react('death', {});
    this.gurtBot.say('I died... respawning...');
  }

  isDangerous(entity) {
    const dangerousMobs = [
      'zombie', 'skeleton', 'spider', 'creeper', 'enderman',
      'witch', 'phantom', 'drowned', 'husk', 'stray',
      'vindicator', 'ravager', 'warden'
    ];
    return dangerousMobs.some(mob => entity.name?.includes(mob));
  }
}

module.exports = { EventHandler };