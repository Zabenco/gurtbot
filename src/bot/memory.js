// Memory - Persistent storage for bot knowledge

const fs = require('fs');
const path = require('path');

class Memory {
  constructor(bot) {
    this.bot = bot;
    this.dataDir = path.join(__dirname, '../../data/memory');
    this.knownLocations = [];
    this.knownPlayers = {};
    this.chatLog = [];
    this.exploredAreas = [];
    this.buildsInProgress = [];
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.dataDir)) {
        const data = fs.readFileSync(path.join(this.dataDir, 'memory.json'), 'utf8');
        const parsed = JSON.parse(data);
        this.knownLocations = parsed.knownLocations || [];
        this.knownPlayers = parsed.knownPlayers || {};
        this.exploredAreas = parsed.exploredAreas || [];
      }
    } catch (e) {
      console.log('[Memory] No saved memory found, starting fresh');
    }
  }

  save() {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const data = {
      knownLocations: this.knownLocations,
      knownPlayers: this.knownPlayers,
      exploredAreas: this.exploredAreas,
    };
    fs.writeFileSync(path.join(this.dataDir, 'memory.json'), JSON.stringify(data, null, 2));
  }

  rememberLocation(type, name, position) {
    const existing = this.knownLocations.findIndex(l =>
      l.type === type && l.name === name &&
      l.position.x === Math.floor(position.x) &&
      l.position.z === Math.floor(position.z)
    );

    if (existing >= 0) {
      this.knownLocations[existing].lastSeen = Date.now();
    } else {
      this.knownLocations.push({
        type,
        name,
        position: { x: Math.floor(position.x), y: Math.floor(position.y), z: Math.floor(position.z) },
        firstSeen: Date.now(),
        lastSeen: Date.now(),
      });
    }

    this.save();
  }

  findNearestLocation(type, name, position, range = 100) {
    const matches = this.knownLocations.filter(l =>
      (!type || l.type === type) &&
      (!name || l.name === name) &&
      position.distanceTo(l.position) <= range
    ).sort((a, b) =>
      position.distanceTo(a.position) - position.distanceTo(b.position)
    );

    return matches[0] || null;
  }

  rememberPlayer(username, data = {}) {
    this.knownPlayers[username] = {
      lastSeen: Date.now(),
      firstMet: this.knownPlayers[username]?.firstMet || Date.now(),
      ...data,
    };
    this.save();
  }

  getPlayer(username) {
    return this.knownPlayers[username] || null;
  }

  addChatLog(username, message) {
    this.chatLog.push({
      username,
      message,
      time: Date.now(),
    });

    // Keep last 100 messages
    if (this.chatLog.length > 100) {
      this.chatLog.shift();
    }
  }

  markAreaExplored(x, z) {
    const existing = this.exploredAreas.findIndex(a => a.x === x && a.z === z);
    if (existing < 0) {
      this.exploredAreas.push({ x, z, exploredAt: Date.now() });
      this.save();
    }
  }

  isAreaExplored(x, z, radius = 10) {
    return this.exploredAreas.some(a =>
      Math.abs(a.x - x) <= radius && Math.abs(a.z - z) <= radius
    );
  }

  getInventorySummary() {
    const items = this.bot.inventory.items();
    const counts = {};
    items.forEach(item => {
      counts[item.name] = (counts[item.name] || 0) + item.count;
    });
    return Object.entries(counts).map(([name, count]) => `${name} x${count}`).join(', ') || 'Empty';
  }

  updateInventory() {
    // Called when inventory changes
  }

  recordKill(entity) {
    console.log(`[Memory] Recorded kill: ${entity.name || entity.type}`);
  }

  updateTick() {
    // Periodic memory cleanup or update
  }

  clearMemory() {
    this.knownLocations = [];
    this.knownPlayers = {};
    this.chatLog = [];
    this.exploredAreas = [];
    this.save();
    console.log('[Memory] Memory cleared');
  }
}

module.exports = { Memory };