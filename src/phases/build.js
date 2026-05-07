// Build Phase - Constructs structures

class BuildPhase {
  constructor(bot, brain, memory) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.structure = null;
    this.blueprint = [];
    this.currentBlock = 0;
    this.buildPosition = null;
  }

  enter(data) {
    console.log('[BuildPhase] Starting build');
    this.structure = data.structure || 'house';
    this.buildPosition = data.position || this.bot.entity.position.offset(3, 0, 3);
    this.loadBlueprint();
  }

  exit() {
    console.log('[BuildPhase] Stopping build');
    this.bot.pathfinder.setGoal(null);
  }

  tick(data) {
    if (this.blueprint.length === 0) {
      console.log('[BuildPhase] No blueprint loaded');
      return;
    }

    if (this.currentBlock >= this.blueprint.length) {
      console.log('[BuildPhase] Build complete!');
      this.brain?.trigger('build_complete', { structure: this.structure });
      return;
    }

    // Build next block
    const target = this.blueprint[this.currentBlock];
    this.buildBlock(target);
  }

  loadBlueprint() {
    // Pre-defined blueprints
    const blueprints = {
      house: [
        // Floor
        { x: 0, y: 0, z: 0, block: 'oak_planks' },
        { x: 1, y: 0, z: 0, block: 'oak_planks' },
        { x: 0, y: 0, z: 1, block: 'oak_planks' },
        { x: 1, y: 0, z: 1, block: 'oak_planks' },
        // Walls
        { x: 0, y: 1, z: 0, block: 'oak_log' },
        { x: 2, y: 1, z: 0, block: 'oak_log' },
        { x: 0, y: 1, z: 2, block: 'oak_log' },
        { x: 2, y: 1, z: 2, block: 'oak_log' },
        // Ceiling
        { x: 0, y: 2, z: 0, block: 'oak_planks' },
        { x: 1, y: 2, z: 0, block: 'oak_planks' },
        { x: 2, y: 2, z: 0, block: 'oak_planks' },
        { x: 0, y: 2, z: 1, block: 'oak_planks' },
        { x: 1, y: 2, z: 1, block: 'oak_planks' },
        { x: 2, y: 2, z: 1, block: 'oak_planks' },
        { x: 0, y: 2, z: 2, block: 'oak_planks' },
        { x: 1, y: 2, z: 2, block: 'oak_planks' },
        { x: 2, y: 2, z: 2, block: 'oak_planks' },
      ],
      tower: [
        // Base
        { x: 0, y: 0, z: 0, block: 'cobblestone' },
        { x: 1, y: 0, z: 0, block: 'cobblestone' },
        { x: 0, y: 0, z: 1, block: 'cobblestone' },
        { x: 1, y: 0, z: 1, block: 'cobblestone' },
        // Pillars
        { x: 0, y: 1, z: 0, block: 'cobblestone' },
        { x: 1, y: 1, z: 0, block: 'cobblestone' },
        { x: 0, y: 1, z: 1, block: 'cobblestone' },
        { x: 1, y: 1, z: 1, block: 'cobblestone' },
        { x: 0, y: 2, z: 0, block: 'cobblestone' },
        { x: 1, y: 2, z: 0, block: 'cobblestone' },
        { x: 0, y: 2, z: 1, block: 'cobblestone' },
        { x: 1, y: 2, z: 1, block: 'cobblestone' },
        { x: 0, y: 3, z: 0, block: 'cobblestone' },
        { x: 1, y: 3, z: 0, block: 'cobblestone' },
        { x: 0, y: 3, z: 1, block: 'cobblestone' },
        { x: 1, y: 3, z: 1, block: 'cobblestone' },
      ],
      bridge: [
        { x: 0, y: 0, z: 0, block: 'oak_planks' },
        { x: 1, y: 0, z: 0, block: 'oak_planks' },
        { x: 2, y: 0, z: 0, block: 'oak_planks' },
        { x: 3, y: 0, z: 0, block: 'oak_planks' },
        { x: 4, y: 0, z: 0, block: 'oak_planks' },
      ]
    };

    this.blueprint = blueprints[this.structure] || [];
    console.log(`[BuildPhase] Loaded blueprint for ${this.structure}: ${this.blueprint.length} blocks`);
  }

  buildBlock(target) {
    const worldPos = {
      x: Math.floor(this.buildPosition.x + target.x),
      y: Math.floor(this.buildPosition.y + target.y),
      z: Math.floor(this.buildPosition.z + target.z)
    };

    // Check distance
    const dist = this.bot.entity.position.distanceTo(worldPos);
    if (dist > 5) {
      // Need to get closer
      const { GoalNear } = require('mineflayer-pathfinder').goals;
      this.bot.pathfinder.setGoal(new GoalNear(worldPos.x, worldPos.y, worldPos.z, 3));
      return;
    }

    // Find the block in inventory
    const item = this.bot.inventory.items().find(i => i.name === target.block);
    if (!item) {
      console.log(`[BuildPhase] Missing block: ${target.block}`);
      this.currentBlock++;
      this.brain?.trigger('missing_block', { block: target.block });
      return;
    }

    // Equip the block
    this.bot.equip(item, 'hand');

    // Place the block
    const placePos = { x: worldPos.x, y: worldPos.y - 1, z: worldPos.z };
    this.bot.placeBlock(placePos, 'down').then(() => {
      console.log(`[BuildPhase] Placed ${target.block} at ${JSON.stringify(worldPos)}`);
      this.currentBlock++;
    }).catch(err => {
      console.log(`[BuildPhase] Could not place block: ${err.message}`);
      this.currentBlock++; // Skip this block
    });
  }

  addToBlueprint(block) {
    this.blueprint.push(block);
  }

  removeLastBlock() {
    if (this.blueprint.length > 0) {
      this.blueprint.pop();
      this.currentBlock = Math.max(0, this.currentBlock - 1);
    }
  }
}

module.exports = { BuildPhase };