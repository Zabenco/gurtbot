// Brain - Main AI decision making

class Brain {
  constructor(bot, perception, memory) {
    this.bot = bot;
    this.perception = perception;
    this.memory = memory;
    this.mood = 'neutral';
    this.lastMoodChange = 0;
    this.triggers = {};
    this.goals = [];
    this.longTermGoals = [];
  }

  think() {
    // High-level decision making
    this.evaluateSituation();
    this.updateMood();
    this.checkTriggers();
    this.prioritizeGoals();
  }

  evaluateSituation() {
    const health = this.bot.health;
    const pos = this.bot.entity.position;
    const nearbyEntities = this.perception.getNearbyEntities();

    // Check for threats
    const threats = nearbyEntities.filter(e => e.type === 'mob' && this.isDangerous(e));
    if (threats.length > 0) {
      this.react('threat_detected', { threats });
      this.mood = 'alert';
      this.lastMoodChange = Date.now();
    }

    // Check for players
    const players = nearbyEntities.filter(e => e.type === 'player');
    if (players.length > 0) {
      this.react('players_nearby', { players });
    }

    // Health-based reactions
    if (health < 4) {
      this.react('low_health', { health });
      this.mood = 'scared';
      this.lastMoodChange = Date.now();
    } else if (health < 8) {
      this.mood = 'cautious';
    }

    // Night time check
    const time = this.bot.time?.timeOfDay;
    if (time !== undefined && (time < 12000 || time > 24000)) {
      this.react('night_time', { time });
    }
  }

  updateMood() {
    const now = Date.now();
    const timeSinceLastChange = now - this.lastMoodChange;

    // Mood fades back to neutral over time
    if (timeSinceLastChange > 30000 && this.mood !== 'neutral') {
      this.mood = 'neutral';
    }
  }

  checkTriggers(event, data) {
    // Check registered triggers
    if (event && this.triggers[event]) {
      this.triggers[event].forEach(callback => {
        try {
          callback(data);
        } catch (e) {
          console.log('[Brain] Trigger error:', e.message);
        }
      });
    }
  }

  react(event, data) {
    console.log(`[Brain] Reacting to: ${event}`, data);

    switch (event) {
      case 'threat_detected':
        this.handleThreat(data.threats);
        break;
      case 'player_mention':
        this.handlePlayerMention(data);
        break;
      case 'low_health':
        this.handleLowHealth(data);
        break;
      case 'inventory_almost_full':
        this.handleInventoryFull(data);
        break;
      case 'resource_found':
        this.handleResourceFound(data);
        break;
      case 'night_time':
        this.handleNightTime(data);
        break;
      case 'player_join':
        this.greetPlayer(data.username);
        break;
    }
  }

  trigger(event, data = {}) {
    this.react(event, data);
  }

  on(event, callback) {
    if (!this.triggers[event]) {
      this.triggers[event] = [];
    }
    this.triggers[event].push(callback);
  }

  handleThreat(threats) {
    if (threats.length === 0) return;

    const closest = threats.reduce((a, b) =>
      this.bot.entity.position.distanceTo(a.position) < this.bot.entity.position.distanceTo(b.position) ? a : b
    );

    console.log(`[Brain] Threat: ${closest.name} at ${this.bot.entity.position.distanceTo(closest.position).toFixed(1)} blocks`);

    // If very close, switch to combat
    const dist = this.bot.entity.position.distanceTo(closest.position);
    if (dist < 5) {
      this.trigger('switch_phase', { phase: 'combat', data: { target: closest } });
    } else {
      // Warn and maybe prepare to fight
      this.bot.chat(`Warning: ${closest.name} nearby!`);
    }
  }

  handlePlayerMention(data) {
    // Someone talked to the bot
    const response = this.generateResponse(data.message);
    this.bot.chat(response);
  }

  handleLowHealth(data) {
    console.log('[Brain] Health low, seeking safety');
    this.bot.chat('Ow! Need health...');
    // Move to safer location
    // Look for food
    const food = this.bot.inventory.items().find(i => i.name.includes('bread') || i.name.includes('apple') || i.name.includes('cooked'));
    if (food) {
      this.bot.equip(food, 'hand');
      // Eat automatically handled by mineflayer
    }
  }

  handleInventoryFull(data) {
    this.bot.chat('Inventory full! Finding storage...');
    // Look for chest
    // Or switch to building phase
    this.trigger('switch_phase', { phase: 'build' });
  }

  handleResourceFound(data) {
    console.log(`[Brain] Found resource: ${data.type}`);
    this.memory?.rememberLocation('resource', data.type, data.position);
  }

  handleNightTime(data) {
    const hour = Math.floor((data.time / 1000) % 24);
    if (hour > 20 || hour < 6) {
      this.bot.chat('Getting dark, should find shelter...');
    }
  }

  greetPlayer(username) {
    // Remember the player
    this.memory?.rememberPlayer(username);
    this.bot.chat(`Hello ${username}! I'm GurtBot.`);
  }

  generateResponse(message) {
    // Simple response generation
    const msg = message.toLowerCase().replace('gurtbot', '').trim();

    if (msg.includes('hello') || msg.includes('hi')) {
      return 'Hello! How can I help?';
    } else if (msg.includes('help')) {
      return 'I can fight, build, gather, and explore. Just give me a command!';
    } else if (msg.includes('status')) {
      const health = this.bot.health.toFixed(1);
      return `I'm doing fine. Health: ${health}`;
    } else if (msg.includes('come')) {
      return 'On my way!';
    }

    return 'Hmm...';
  }

  prioritizeGoals() {
    // Sort goals by priority
    this.goals.sort((a, b) => b.priority - a.priority);
  }

  addGoal(goal) {
    this.goals.push(goal);
    this.prioritizeGoals();
  }

  clearGoal(goal) {
    this.goals = this.goals.filter(g => g !== goal);
  }

  isDangerous(entity) {
    const dangerousMobs = [
      'zombie', 'skeleton', 'spider', 'creeper', 'enderman',
      'witch', 'phantom', 'drowned', 'husk', 'stray',
      'vindicator', 'ravager', 'warden', 'blaze', 'ghast'
    ];
    return dangerousMobs.some(mob => entity.name?.includes(mob));
  }

  getMood() {
    return this.mood;
  }

  setMood(mood) {
    this.mood = mood;
    this.lastMoodChange = Date.now();
  }
}

module.exports = { Brain };