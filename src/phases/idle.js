// Idle Phase - Default passive behavior

class IdlePhase {
  constructor(bot, brain, memory) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.lookTarget = null;
    this.idleActions = ['look_around', 'check_surroundings', 'wait', 'check_inventory'];
    this.currentAction = 'wait';
    this.actionTimer = 0;
    this.maxIdleTime = 30000; // 30 seconds before forcing something
    this.lastActionTime = Date.now();
  }

  enter(data) {
    console.log('[IdlePhase] Entering idle state');
    this.lookTarget = null;
    this.currentAction = 'wait';
    this.startIdleBehavior();
  }

  exit() {
    console.log('[IdlePhase] Exiting idle state');
    this.stopIdleBehavior();
  }

  tick(data) {
    const now = Date.now();
    const idleTime = now - this.lastActionTime;

    // If idle too long, trigger explore
    if (idleTime > this.maxIdleTime) {
      this.brain?.trigger('long_idle', {});
      this.lastActionTime = now;
    }

    // Perform idle actions
    this.performIdleAction();
  }

  startIdleBehavior() {
    // Start looking around
    this.startLooking();
  }

  stopIdleBehavior() {
    // Stop any ongoing idle animations
  }

  performIdleAction() {
    switch (this.currentAction) {
      case 'look_around':
        this.lookAround();
        break;
      case 'check_surroundings':
        this.checkSurroundings();
        break;
      case 'wait':
        // Just wait, do nothing
        break;
      case 'check_inventory':
        this.checkInventory();
        break;
    }

    // Occasionally switch idle actions
    if (Math.random() < 0.01) {
      this.currentAction = this.idleActions[Math.floor(Math.random() * this.idleActions.length)];
    }
  }

  lookAround() {
    const pos = this.bot.entity.position;
    const yaw = Math.random() * Math.PI * 2;
    const pitch = (Math.random() - 0.5) * Math.PI * 0.5;

    // Look in random direction
    this.bot.look(yaw, pitch, false);
  }

  checkSurroundings() {
    // Check for nearby entities, blocks, dangers
    const nearby = this.bot.nearestEntity();

    if (nearby) {
      // Something interesting nearby
      if (nearby.type === 'player') {
        this.brain?.react('player_nearby', { username: nearby.username });
      } else if (nearby.type === 'mob') {
        this.brain?.react('mob_nearby', { name: nearby.name });
      }
    }

    // Check block below for dangerous blocks
    const block = this.bot.blockAt(this.bot.entity.position.offset(0, -1, 0));
    if (block && this.isDangerousBlock(block.name)) {
      this.brain?.react('dangerous_block', { block: block.name });
    }
  }

  checkInventory() {
    const inventory = this.bot.inventory.items();
    if (inventory.length === 0) {
      // Empty inventory, should gather
      this.brain?.trigger('inventory_empty', {});
    }
  }

  isDangerousBlock(blockName) {
    const dangerousBlocks = ['lava', 'fire', 'cactus'];
    return dangerousBlocks.some(d => blockName?.includes(d));
  }
}

module.exports = { IdlePhase };