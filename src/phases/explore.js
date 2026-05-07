// Explore Phase - Wander and discover the world

const { PathBuilder } = require('mineflayer-pathfinder').pathfinder;

class ExplorePhase {
  constructor(bot, brain, memory) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.goal = null;
    this.exploreRadius = 100;
    this.exploreInterval = null;
    this.lastPosition = null;
    this.stuckCount = 0;
  }

  enter(data) {
    console.log('[ExplorePhase] Starting exploration');
    this.setNewExploreGoal();
    this.startExploring();
  }

  exit() {
    console.log('[ExplorePhase] Stopping exploration');
    this.stopExploring();
    if (this.goal) {
      this.bot.pathfinder.setGoal(null);
    }
  }

  tick(data) {
    // Check if we've reached our goal
    if (this.goal && this.bot.pathfinder.isGoalReached()) {
      this.onGoalReached();
    }

    // Check if stuck
    this.checkIfStuck();

    // Look for interesting things while exploring
    this.lookForInterest();
  }

  setNewExploreGoal() {
    const pos = this.bot.entity.position;
    const randomX = pos.x + (Math.random() - 0.5) * this.exploreRadius * 2;
    const randomZ = pos.z + (Math.random() - 0.5) * this.exploreRadius * 2;
    const y = this.findBestY(randomX, randomZ);

    this.goal = { x: Math.floor(randomX), y, z: Math.floor(randomZ) };
    console.log(`[ExplorePhase] New goal: ${JSON.stringify(this.goal)}`);

    // Set pathfinder goal
    const { GoalFollow } = require('mineflayer-pathfinder').goals;
    this.bot.pathfinder.setGoal(new GoalFollow(this.goal.x, this.goal.y, this.goal.z, false));
  }

  findBestY(x, z) {
    // Find a good Y level (try to stay on ground level)
    const world = this.bot.world;
    const groundY = 64; // Default ground level, will check actual

    // Get block at various heights
    for (let y = 100; y > 50; y--) {
      const block = this.bot.blockAt({ x, y, z });
      if (block && block.name !== 'air') {
        return y + 1;
      }
    }
    return groundY + 1;
  }

  startExploring() {
    this.exploreInterval = setInterval(() => {
      if (!this.goal) {
        this.setNewExploreGoal();
      }
    }, 10000); // Check goal every 10 seconds
  }

  stopExploring() {
    if (this.exploreInterval) {
      clearInterval(this.exploreInterval);
      this.exploreInterval = null;
    }
  }

  onGoalReached() {
    console.log('[ExplorePhase] Reached goal');

    // Mark this area as explored in memory
    this.memory?.markAreaExplored(this.goal.x, this.goal.z);

    // Set new goal
    this.setNewExploreGoal();
    this.stuckCount = 0;
  }

  checkIfStuck() {
    const currentPos = this.bot.entity.position;
    if (this.lastPosition) {
      const distance = Math.sqrt(
        Math.pow(currentPos.x - this.lastPosition.x, 2) +
        Math.pow(currentPos.z - this.lastPosition.z, 2)
      );

      if (distance < 0.1) {
        this.stuckCount++;
        if (this.stuckCount > 10) {
          console.log('[ExplorePhase] Stuck! Trying new goal');
          this.setNewExploreGoal();
          this.stuckCount = 0;
        }
      } else {
        this.stuckCount = 0;
      }
    }
    this.lastPosition = { x: currentPos.x, y: currentPos.y, z: currentPos.z };
  }

  lookForInterest() {
    // Check for visible points of interest
    const entities = this.bot.entities;

    for (const entity of Object.values(entities)) {
      if (!entity || entity === this.bot.entity) continue;

      const dist = this.bot.entity.position.distanceTo(entity.position);
      if (dist > 30) continue;

      // Found something interesting
      if (entity.type === 'player') {
        this.brain?.react('player_spotted', { username: entity.username, distance: dist });
      } else if (entity.type === 'object') {
        // Chests, furnaces, etc
        this.memory?.rememberLocation('object', entity.name, entity.position);
      }
    }

    // Check for rare blocks nearby
    const nearbyBlocks = this.getBlocksInRange(5);
    const interestingBlocks = ['diamond_ore', 'gold_ore', 'iron_ore', 'emerald_ore', 'chest'];
    const found = nearbyBlocks.find(b => interestingBlocks.some(ib => b.name?.includes(ib)));

    if (found) {
      console.log(`[ExplorePhase] Found interesting block: ${found.name}`);
      this.memory?.rememberLocation('resource', found.name, found.position);
      this.brain?.react('resource_found', { type: found.name, position: found.position });
    }
  }

  getBlocksInRange(range) {
    const pos = this.bot.entity.position;
    const blocks = [];

    for (let x = -range; x <= range; x++) {
      for (let y = -range; y <= range; y++) {
        for (let z = -range; z <= range; z++) {
          const block = this.bot.blockAt(pos.offset(x, y, z));
          if (block && block.name !== 'air') {
            blocks.push(block);
          }
        }
      }
    }
    return blocks;
  }
}

module.exports = { ExplorePhase };