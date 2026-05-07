// Learning System - Bot learns from experiences

class Learning {
  constructor(bot, memory) {
    this.bot = bot;
    this.memory = memory;
    this.deaths = [];
    this.kills = [];
    this.dangerZones = [];
    this.safeZones = [];
    this.itemKnowledge = {};
    this.lastPosition = null;
    this.experience = {
      totalDeaths: 0,
      totalKills: 0,
      mobsKilled: {},
      itemsCollected: {},
      buildsCompleted: 0,
      distanceTraveled: 0
    };
    
    this.load();
  }

  load() {
    const data = this.memory.read('learning');
    if (data) {
      this.experience = data.experience || this.experience;
      this.dangerZones = data.dangerZones || [];
      this.safeZones = data.safeZones || [];
      this.kills = data.kills || [];
    }
  }

  save() {
    this.memory.write('learning', {
      experience: this.experience,
      dangerZones: this.dangerZones,
      safeZones: this.safeZones,
      kills: this.kills
    });
  }

  onDeath(killerName, position) {
    const death = {
      killer: killerName || 'unknown',
      position: { x: Math.floor(position.x), y: Math.floor(position.y), z: Math.floor(position.z) },
      health: this.bot.health,
      time: Date.now(),
      timeOfDay: this.bot.time?.timeOfDay || 0
    };
    
    this.deaths.push(death);
    this.experience.totalDeaths++;
    this.addDangerZone(death.position, killerName);
    
    console.log('[Learning] Died to ' + killerName + ' at (' + death.position.x + ', ' + death.position.y + ', ' + death.position.z + ')');
    console.log('[Learning] Total deaths: ' + this.experience.totalDeaths);
    
    this.save();
  }

  onKill(entity, weapon) {
    const kill = {
      entity: entity.name || entity.type,
      position: { x: Math.floor(entity.position.x), y: Math.floor(entity.position.y), z: Math.floor(entity.position.z) },
      weapon: weapon,
      time: Date.now()
    };
    
    this.kills.push(kill);
    this.experience.totalKills++;
    this.experience.mobsKilled[entity.name] = (this.experience.mobsKilled[entity.name] || 0) + 1;
    
    if (weapon) {
      this.itemKnowledge[weapon] = (this.itemKnowledge[weapon] || 0) + 1;
    }
    
    console.log('[Learning] Killed ' + entity.name + ' with ' + (weapon || 'fists') + '. Total kills: ' + this.experience.totalKills);
    
    this.save();
  }

  onCollect(itemName, count) {
    this.experience.itemsCollected[itemName] = (this.experience.itemsCollected[itemName] || 0) + count;
  }

  addDangerZone(position, cause) {
    const existing = this.dangerZones.find(z => z.x === position.x && z.z === position.z);
    
    if (existing) {
      existing.deaths++;
      existing.lastSeen = Date.now();
    } else {
      this.dangerZones.push({
        x: position.x,
        z: position.z,
        radius: 15,
        deaths: 1,
        cause: cause,
        lastSeen: Date.now()
      });
    }
  }

  getDangerLevel(position) {
    let totalDanger = 0;
    
    for (const zone of this.dangerZones) {
      const dist = Math.sqrt(Math.pow(position.x - zone.x, 2) + Math.pow(position.z - zone.z, 2));
      if (dist < zone.radius * 2) {
        const intensity = zone.deaths / (dist + 1);
        totalDanger += Math.min(intensity, 10);
      }
    }
    
    return totalDanger;
  }

  shouldFlee() {
    const recentDeaths = this.deaths.filter(d => Date.now() - d.time < 300000);
    
    if (recentDeaths.length >= 3) {
      console.log('[Learning] Died 3+ times recently - fleeing');
      return true;
    }
    
    if (this.bot.health < 6) {
      return true;
    }
    
    const hostileMobs = Object.values(this.bot.entities).filter(e => e.type === 'mob' && this.isHostile(e.name));
    if (hostileMobs.length >= 3) {
      console.log('[Learning] 3+ hostiles nearby - fleeing');
      return true;
    }
    
    return false;
  }

  isHostile(name) {
    // Hostiles only actual threats
    const hostiles = ["zombie", "skeleton", "creeper", "enderman", "witch", "vindicator", "ravager", "warden", "blaze", "ghast", "wither"];
    return hostiles.some(h => (name || '').includes(h));
  }

  getBestWeapon() {
    const weapons = this.bot.inventory.items().filter(i => 
      (i.name || '').includes('sword') || (i.name || '').includes('axe') || (i.name || '').includes('bow')
    );
    
    const scored = weapons.map(w => ({
      item: w,
      score: (w.name.includes('sword') ? 3 : w.name.includes('axe') ? 2 : 1)
    })).sort((a, b) => b.score - a.score);
    
    return scored[0]?.item || null;
  }

  findSafeDirection(position) {
    const danger = this.getDangerLevel(position);
    if (danger < 1) return null;
    
    const directions = [
      { x: 10, z: 0 }, { x: -10, z: 0 },
      { x: 0, z: 10 }, { x: 0, z: -10 },
      { x: 10, z: 10 }, { x: -10, z: 10 },
      { x: 10, z: -10 }, { x: -10, z: -10 }
    ];
    
    let safest = null;
    let safestScore = Infinity;
    
    for (const dir of directions) {
      const testPos = { x: position.x + dir.x, y: position.y, z: position.z + dir.z };
      const testDanger = this.getDangerLevel(testPos);
      if (testDanger < safestScore) {
        safestScore = testDanger;
        safest = testPos;
      }
    }
    
    return safest;
  }

  getStats() {
    return {
      deaths: this.experience.totalDeaths,
      kills: this.experience.totalKills,
      dangerZones: this.dangerZones.length,
      recommendedAction: this.shouldFlee() ? 'FLEE' : 'EXPLORE'
    };
  }

  decideAction() {
    if (this.bot.health < 8) return 'FIND_FOOD';
    if (this.shouldFlee()) return 'FLEE_TO_SAFETY';
    if (this.bot.inventory.items().length < 3) return 'GATHER';
    return 'EXPLORE';
  }
}

module.exports = { Learning };
