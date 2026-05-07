class EventHandler {
  constructor(bot, gurtBot) {
    this.bot = bot;
    this.gurtBot = gurtBot;
  }

  registerEvents() {
    this.bot.on('chat', (username, msg) => this.handleChat(username, msg));
    this.bot.on('whisper', (username, msg) => this.handleWhisper(username, msg));
    this.bot.on('entitySpawn', (entity) => this.handleEntitySpawn(entity));
    this.bot.on('entityDead', (entity) => this.handleEntityDeath(entity));
    this.bot.on('death', () => this.handleDeath());
    this.bot.on('kicked', (r) => console.log('[Event] Kicked:', r));
    this.bot.on('physicTick', () => this.handlePhysics());
    console.log('[Events] Registered');
  }

  handleChat(username, msg) {
    if (username === this.bot.username) return;
    console.log('[Chat] ' + username + ': ' + msg);
    this.gurtBot.memory.rememberPlayer?.(username);
    
    if ((msg || '').toLowerCase().includes('gurtbot')) {
      this.gurtBot.brain?.handleMention(username, msg);
    }
  }

  handleWhisper(username, msg) {
    console.log('[Whisper] ' + username + ': ' + msg);
    if (msg?.startsWith('!')) {
      this.handleCommand(username, msg.slice(1));
    }
  }

  handleCommand(username, cmd) {
    const parts = cmd.split(' ');
    const action = parts[0]?.toLowerCase();
    const args = parts.slice(1);
    
    switch(action) {
      case 'status':
        const s = this.gurtBot.getStatus();
        this.bot.chat('Health: ' + s.health + ' | Phase: ' + s.phase + ' | Action: ' + (s.recommendedAction || 'none') + ' | Deaths: ' + (s.deaths || 0) + ' | Kills: ' + (s.kills || 0));
        break;
      case 'stats':
        const stats = this.gurtBot.learning?.getStats?.() || {};
        this.bot.chat('Deaths: ' + stats.deaths + ' | Kills: ' + stats.kills + ' | Danger zones: ' + stats.dangerZones);
        break;
      case 'learn':
        this.bot.chat('I have learned from ' + (this.gurtBot.learning?.experience.totalDeaths || 0) + ' deaths and ' + (this.gurtBot.learning?.experience.totalKills || 0) + ' kills');
        break;
      case 'kill':
        this.bot.chat('Ow!');
        break;
      default:
        this.bot.chat('Commands: !status, !stats, !learn');
    }
  }

  handleEntitySpawn(entity) {
    if (!entity || entity === this.bot.entity) return;
    
    if (entity.type === 'player') {
      console.log('[Entity] Player: ' + entity.username);
      this.gurtBot.brain?.onPlayerJoin(entity);
    } else if (entity.type === 'mob') {
      console.log('[Entity] Mob: ' + entity.name);
      this.gurtBot.brain?.onMobSpawn(entity);
    } else if (entity.type === 'animal') {
      console.log('[Entity] Animal: ' + entity.name);
    }
  }

  handleEntityDeath(entity) {
    console.log('[Entity] Died: ' + entity.name);
    if (entity.type === 'mob' && entity.killer?.username === this.bot.username) {
      const weapon = this.gurtBot.learning?.getBestWeapon?.();
      this.gurtBot.learning?.onKill(entity, weapon?.name);
    }
  }

  handlePhysics() {
    const health = this.bot.health;
    if (health < this.gurtBot.lastHealth - 2) {
      this.gurtBot.brain?.onLowHealth(health);
    }
    this.gurtBot.lastHealth = health;
  }

  handleDeath() {
    console.log('[Event] Bot died!');
    const killer = this.findKiller();
    this.gurtBot.learning?.onDeath(killer, this.bot.entity.position);
    this.bot.chat('Ow I died... learning from this...');
  }

  findKiller() {
    const entities = Object.values(this.bot.entities);
    for (const e of entities) {
      if (e.type === 'mob' && e.username !== this.bot.username) {
        const dist = this.bot.entity.position.distanceTo(e.position);
        if (dist < 5) return e.name;
      }
    }
    return 'unknown';
  }
}

module.exports = { EventHandler };
