const { GoalNear } = require('mineflayer-pathfinder').goals;

class GatherPhase {
  constructor(bot, brain, memory, learning, pm) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.learning = learning;
    this.pm = pm;
    this.resource = 'oak_log';
    this.target = null;
  }

  enter(data) {
    this.resource = data.resource || 'wood' || 'oak_log';
    console.log('[Gather] Gathering', this.resource);
    this.findResource();
  }

  tick() {
    if (!this.target) {
      this.findResource();
      return;
    }
    
    const dist = this.bot.entity.position.distanceTo(this.target.position);
    
    if (dist > 4) {
      try {
        this.bot.pathfinder.setGoal(new GoalNear(this.target.position.x, this.target.position.y, this.target.position.z, 2));
      } catch(e) {}
    } else if (dist <= 3) {
      this.gatherBlock();
    }
  }

  findResource() {
    const pos = this.bot.entity.position;
    const range = 30;
    let closest = null;
    let closestDist = Infinity;
    
    for (let x = -range; x <= range; x += 5) {
      for (let y = -10; y <= 10; y += 5) {
        for (let z = -range; z <= range; z += 5) {
          const block = this.bot.blockAt(pos.offset(x, y, z));
          if (block && (block.name || '').includes(this.resource)) {
            const d = pos.distanceTo(block.position);
            if (d < closestDist) {
              closest = block;
              closestDist = d;
            }
          }
        }
      }
    }
    
    this.target = closest;
    if (this.target) {
      console.log('[Gather] Target:', this.target.name, 'at', closestDist.toFixed(0), 'blocks');
    } else {
      console.log('[Gather] No', this.resource, 'found nearby');
      this.pm.setPhase('idle');
    }
  }

  async gatherBlock() {
    if (!this.target) return;
    
    try {
      const block = this.bot.blockAt(this.target.position);
      if (!block || block.name === 'air') {
        this.target = null;
        return;
      }
      
      this.bot.lookAt(block.position);
      await this.bot.dig(block);
      console.log('[Gather] Gathered', block.name);
      this.target = null;
      
      this.learning?.onCollect?.(block.name, 1);
      
      // Inventory full?
      if (this.bot.inventory.items().length > 30) {
        this.pm.setPhase('idle');
      }
    } catch(e) {
      console.log('[Gather] Error:', e.message);
      this.target = null;
    }
  }
}

module.exports = { GatherPhase };
