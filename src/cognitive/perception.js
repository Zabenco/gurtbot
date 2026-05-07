// Perception - World sensing and interpretation

class Perception {
  constructor(bot) {
    this.bot = bot;
    this.lastUpdate = 0;
    this.updateInterval = 500; // Update every 500ms
    this.cachedEntities = [];
    this.cachedBlocks = [];
  }

  async update() {
    const now = Date.now();
    if (now - this.lastUpdate < this.updateInterval) return;

    this.lastUpdate = now;
    this.updateEntities();
    this.updateDangers();
  }

  updateEntities() {
    const entities = Object.values(this.bot.entities || {});
    this.cachedEntities = entities.filter(e => e && e !== this.bot.entity);
  }

  updateDangers() {
    // Check for environmental dangers
    const pos = this.bot.entity.position;

    // Lava nearby
    const lavaCheck = this.bot.blockAt(pos.offset(0, -0.5, 0));
    if (lavaCheck && lavaCheck.name?.includes('lava')) {
      this.trigger('lava_below', {});
    }

    // Fire nearby
    const fireCheck = this.bot.blockAt(pos);
    if (fireCheck && fireCheck.name === 'fire') {
      this.trigger('fire_nearby', {});
    }

    // Water/Lava in adjacent
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue;
          const block = this.bot.blockAt(pos.offset(x, y, z));
          if (block && (block.name?.includes('lava') || block.name === 'fire')) {
            this.trigger('danger_block_nearby', { block: block.name, position: block.position });
          }
        }
      }
    }
  }

  getNearbyEntities(type = null, range = 30) {
    const pos = this.bot.entity.position;
    return this.cachedEntities.filter(e => {
      if (!e) return false;
      const dist = pos.distanceTo(e.position);
      if (dist > range) return false;
      if (type && e.type !== type) return false;
      return true;
    });
  }

  getNearbyPlayers(range = 30) {
    return this.getNearbyEntities('player', range);
  }

  getNearbyMobs(range = 30) {
    return this.getNearbyEntities('mob', range);
  }

  getNearestEntity(type = null, range = 30) {
    const nearby = this.getNearbyEntities(type, range);
    if (nearby.length === 0) return null;

    const pos = this.bot.entity.position;
    return nearby.reduce((closest, e) => {
      const dist = pos.distanceTo(e.position);
      const closestDist = pos.distanceTo(closest.position);
      return dist < closestDist ? e : closest;
    });
  }

  getBlocksInRange(blockNames, range = 10) {
    const pos = this.bot.entity.position;
    const blocks = [];

    for (let x = -range; x <= range; x++) {
      for (let y = -range; y <= range; y++) {
        for (let z = -range; z <= range; z++) {
          const block = this.bot.blockAt(pos.offset(x, y, z));
          if (block && block.name !== 'air') {
            if (blockNames.some(name => block.name?.includes(name))) {
              blocks.push(block);
            }
          }
        }
      }
    }

    return blocks;
  }

  getResourceBlocks(resourceType, range = 30) {
    const resourceMap = {
      wood: ['log'],
      stone: ['stone', 'cobblestone'],
      coal: ['coal_ore'],
      iron: ['iron_ore'],
      gold: ['gold_ore'],
      diamond: ['diamond_ore'],
    };

    const targets = resourceMap[resourceType] || [];
    return this.getBlocksInRange(targets, range);
  }

  canSeeBlock(position) {
    const block = this.bot.blockAt(position);
    return block && block.name !== 'air';
  }

  getBlockInDirection(direction) {
    const pos = this.bot.entity.position;
    const yaw = this.bot.entity.yaw;

    let offsetX = 0, offsetZ = 0;
    if (direction === 'ahead') {
      offsetX = -Math.sin(yaw);
      offsetZ = -Math.cos(yaw);
    } else if (direction === 'behind') {
      offsetX = Math.sin(yaw);
      offsetZ = Math.cos(yaw);
    } else if (direction === 'left') {
      offsetX = -Math.cos(yaw);
      offsetZ = Math.sin(yaw);
    } else if (direction === 'right') {
      offsetX = Math.cos(yaw);
      offsetZ = -Math.sin(yaw);
    }

    return this.bot.blockAt(pos.offset(Math.floor(offsetX), 0, Math.floor(offsetZ)));
  }

  trigger(event, data = {}) {
    // Fire event to brain
  }
}

module.exports = { Perception };