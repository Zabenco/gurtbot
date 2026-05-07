// Gather Phase - Collects resources (wood, stone, etc.)

class GatherPhase {
  constructor(bot, brain, memory) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.targetResource = null;
    this.resourceLocations = [];
    this.currentTarget = null;
    this.gatherTimeout = null;
  }

  enter(data) {
    console.log('[GatherPhase] Starting gathering');
    this.targetResource = data.resource || 'wood';
    this.findResourceLocations();
    this.goToNextLocation();
  }

  exit() {
    console.log('[GatherPhase] Stopping gathering');
    this.bot.pathfinder.setGoal(null);
    if (this.gatherTimeout) clearTimeout(this.gatherTimeout);
  }

  tick(data) {
    if (!this.currentTarget) {
      this.findResourceLocations();
      this.goToNextLocation();
      return;
    }

    // At target, start gathering
    this.performGathering();
  }

  findResourceLocations() {
    const pos = this.bot.entity.position;
    const range = 50;
    const blocks = [];

    // Search for resource blocks in range
    for (let x = -range; x <= range; x += 5) {
      for (let y = -10; y <= 20; y += 5) {
        for (let z = -range; z <= range; z += 5) {
          const block = this.bot.blockAt(pos.offset(x, y, z));
          if (block && this.isTargetResource(block.name)) {
            blocks.push({
              position: block.position,
              name: block.name,
              distance: pos.distanceTo(block.position)
            });
          }
        }
      }
    }

    // Sort by distance
    blocks.sort((a, b) => a.distance - b.distance);

    this.resourceLocations = blocks.slice(0, 10); // Keep top 10
    console.log(`[GatherPhase] Found ${blocks.length} ${this.targetResource} blocks nearby`);
  }

  goToNextLocation() {
    if (this.resourceLocations.length === 0) {
      console.log('[GatherPhase] No more locations found');
      this.brain?.trigger('no_resources', { resource: this.targetResource });
      return;
    }

    this.currentTarget = this.resourceLocations.shift();
    console.log(`[GatherPhase] Moving to ${this.currentTarget.name} at ${JSON.stringify(this.currentTarget.position)}`);

    // Navigate to target
    const { GoalNear } = require('mineflayer-pathfinder').goals;
    this.bot.pathfinder.setGoal(new GoalNear(this.currentTarget.position.x, this.currentTarget.position.y, this.currentTarget.position.z, 2));
  }

  performGathering() {
    if (!this.currentTarget) return;

    const blockPos = this.currentTarget.position;
    const block = this.bot.blockAt(blockPos);

    if (!block || block.name === 'air') {
      // Block no longer exists (already broken or not there)
      console.log('[GatherPhase] Block gone, finding next');
      this.currentTarget = null;
      return;
    }

    // Check distance
    const dist = this.bot.entity.position.distanceTo(blockPos);
    if (dist > 4) {
      // Too far, need to get closer
      const { GoalNear } = require('mineflayer-pathfinder').goals;
      this.bot.pathfinder.setGoal(new GoalNear(blockPos.x, blockPos.y, blockPos.z, 2));
      return;
    }

    // Face and break the block
    const face = this.bot.blockAt(blockPos);
    this.bot.lookAt(blockPos);

    // Try to equip correct tool first
    this.equipBestTool(block.name);

    // Use the block (break it)
    this.bot.dig(block).then(() => {
      console.log(`[GatherPhase] Gathered ${block.name}`);
      this.currentTarget = null;
      this.checkInventoryFull();
    }).catch(err => {
      // Can't reach or already gone
      console.log('[GatherPhase] Could not gather:', err.message);
      this.currentTarget = null;
    });
  }

  equipBestTool(blockName) {
    // Find best tool for the block
    const toolMap = {
      'wood': 'axe',
      'log': 'axe',
      'stone': 'pickaxe',
      'cobblestone': 'pickaxe',
      'ore': 'pickaxe',
      'dirt': 'shovel',
      'grass': 'shovel',
    };

    const toolType = toolMap[blockName] || 'pickaxe';
    const item = this.bot.inventory.items().find(i => i.name.includes(toolType));

    if (item) {
      this.bot.equip(item, 'hand');
    }
  }

  checkInventoryFull() {
    const items = this.bot.inventory.items();
    const slots = items.length;
    const maxSlots = 36; // Minecraft inventory has 36 slots

    if (slots >= maxSlots - 2) {
      console.log('[GatherPhase] Inventory getting full');
      this.brain?.trigger('inventory_almost_full', { slots });
    }
  }

  isTargetResource(blockName) {
    const resourceTargets = {
      'wood': ['oak_log', 'birch_log', 'spruce_log', 'jungle_log', 'acacia_log', 'dark_oak_log'],
      'stone': ['stone', 'cobblestone', 'granite', 'diorite', 'andesite'],
      'coal': ['coal_ore', 'deepslate_coal_ore'],
      'iron': ['iron_ore', 'deepslate_iron_ore'],
      'gold': ['gold_ore', 'deepslate_gold_ore'],
      'diamond': ['diamond_ore', 'deepslate_diamond_ore'],
      'cobblestone': ['cobblestone'],
    };

    const targets = resourceTargets[this.targetResource] || [];
    return targets.some(t => blockName?.includes(t));
  }
}

module.exports = { GatherPhase };