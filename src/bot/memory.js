const fs = require('fs');
const path = require('path');

class Memory {
  constructor(bot) {
    this.bot = bot;
    this.dataDir = path.join(__dirname, '../../data/memory');
    this.data = {};
    this.load();
  }

  load() {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const memFile = path.join(this.dataDir, 'memory.json');
      if (fs.existsSync(memFile)) {
        this.data = JSON.parse(fs.readFileSync(memFile, 'utf8'));
      }
    } catch (e) {
      console.log('[Memory] Load error:', e.message);
    }
  }

  save() {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      fs.writeFileSync(path.join(this.dataDir, 'memory.json'), JSON.stringify(this.data, null, 2));
    } catch (e) {
      console.log('[Memory] Save error:', e.message);
    }
  }

  read(key) {
    return this.data[key] || null;
  }

  write(key, value) {
    this.data[key] = value;
    this.save();
  }

  rememberLocation(type, name, position) {
    const key = type + '_' + name + '_' + Math.floor(position.x/10) + '_' + Math.floor(position.z/10);
    this.data[key] = {
      type, name,
      position: { x: Math.floor(position.x), y: Math.floor(position.y), z: Math.floor(position.z) },
      lastSeen: Date.now()
    };
    this.save();
  }

  findNearest(type, name, position, range = 100) {
    const entries = Object.values(this.data).filter(d => 
      d.type === type && d.name === name && position.distanceTo(d.position) < range
    );
    entries.sort((a, b) => position.distanceTo(a.position) - position.distanceTo(b.position));
    return entries[0] || null;
  }

  rememberPlayer(username) {
    this.data['player_' + username] = {
      lastSeen: Date.now(),
      firstMet: this.data['player_' + username]?.firstMet || Date.now()
    };
    this.save();
  }

  getPlayer(username) {
    return this.data['player_' + username] || null;
  }

  getInventorySummary() {
    const items = this.bot.inventory.items();
    const counts = {};
    items.forEach(item => {
      counts[item.name] = (counts[item.name] || 0) + item.count;
    });
    return Object.entries(counts).map(([name, count]) => name + ' x' + count).join(', ') || 'Empty';
  }

  updateTick() {}
}

module.exports = { Memory };
