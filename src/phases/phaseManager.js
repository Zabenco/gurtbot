const { IdlePhase } = require('./idle');
const { ExplorePhase } = require('./explore');
const { GatherPhase } = require('./gather');
const { BuildPhase } = require('./build');
const { CombatPhase } = require('./combat');
const { TaskPhase } = require('./task');

class PhaseManager {
  constructor(bot, brain, memory, learning) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.learning = learning;
    this.currentPhase = 'idle';
    this.phaseData = {};
    
    brain.phaseManager = this;
    
    this.phases = {
      idle: new IdlePhase(bot, brain, memory, learning, this),
      explore: new ExplorePhase(bot, brain, memory, learning, this),
      gather: new GatherPhase(bot, brain, memory, learning, this),
      build: new BuildPhase(bot, brain, memory, learning, this),
      combat: new CombatPhase(bot, brain, memory, learning, this),
      task: new TaskPhase(bot, brain, memory, learning, this)
    };
    
    console.log('[PhaseManager] Phases:', Object.keys(this.phases).join(', '));
  }

  setPhase(name, data = {}) {
    if (!this.phases[name]) {
      console.log('[PhaseManager] Unknown phase:', name);
      return;
    }
    
    console.log('[PhaseManager] -> ' + name);
    const prev = this.currentPhase;
    this.currentPhase = name;
    this.phaseData = data;
    
    if (prev !== name && this.phases[prev]?.exit) this.phases[prev].exit();
    if (this.phases[name].enter) this.phases[name].enter(data);
  }

  tick() {
    const phase = this.phases[this.currentPhase];
    if (phase?.tick) phase.tick(this.phaseData);
  }
}

module.exports = { PhaseManager };
