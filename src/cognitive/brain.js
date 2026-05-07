class Brain {
  constructor(bot, perception, memory, learning) {
    this.bot = bot;
    this.perception = perception;
    this.memory = memory;
    this.learning = learning;
    this.mood = 'neutral';
    this.lastAction = null;
    this.combatTarget = null;
  }

  think() {
    const action = this.learning?.decideAction?.() || this.learning?.shouldFlee?.() ? 'FLEE' : 'EXPLORE';
    
    // If should flee, override phase
    if (action === 'FLEE' || action === 'FLEE_TO_SAFETY') {
      this.bot.chat('Danger detected - fleeing!');
      this.phaseManager.setPhase('combat', { style: 'flee' });
      return;
    }
    
    // Low health = find food
    if (this.bot.health < 8) {
      const food = this.bot.inventory.items().find(i => 
        (i.name || '').includes('bread') || (i.name || '').includes('apple') || (i.name || '').includes('cooked')
      );
      if (food) {
        this.bot.equip(food, 'hand');
      }
    }
    
    // Normal exploration
    if (this.phaseManager.currentPhase === 'idle') {
      this.phaseManager.setPhase('explore');
    }
  }

  onPlayerJoin(entity) {
    console.log('[Brain] Player joined: ' + entity.username);
    this.memory.rememberPlayer?.(entity.username);
    
    if (entity.username !== this.bot.username) {
      this.bot.chat('Hello ' + entity.username + '! I am GurtBot v2!');
    }
  }

  onMobSpawn(entity) {
    if (this.learning?.isHostile?.(entity.name)) {
      console.log('[Brain] Hostile mob: ' + entity.name + ' at distance ' + this.bot.entity.position.distanceTo(entity.position).toFixed(1));
      
      if (this.bot.health < 8) {
        this.bot.chat('Danger ' + entity.name + ' nearby, low health!');
      }
    }
  }

  onLowHealth(health) {
    console.log('[Brain] Low health: ' + health.toFixed(1));
    if (health < 4) {
      this.bot.chat('Need health!');
    }
  }

  handleMention(username, message) {
    const msg = message.toLowerCase().replace('gurtbot', '').trim();
    
    if (msg.includes('status')) {
      const s = this.learning?.getStats?.() || {};
      this.bot.chat('Health: ' + this.bot.health?.toFixed(1) + ' | Deaths: ' + s.deaths + ' | Kills: ' + s.kills);
    } else if (msg.includes('kill')) {
      this.bot.chat('I died ' + (this.learning?.experience.totalDeaths || 0) + ' times and killed ' + (this.learning?.experience.totalKills || 0) + ' mobs');
    } else if (msg.includes('help')) {
      this.bot.chat('I learn from mistakes! Commands: !status, !stats, !learn');
    } else {
      this.bot.chat('I am learning from my mistakes. I have died ' + (this.learning?.experience.totalDeaths || 0) + ' times so far!');
    }
  }

  setPhaseManager(pm) {
    this.phaseManager = pm;
  }
}

module.exports = { Brain };
