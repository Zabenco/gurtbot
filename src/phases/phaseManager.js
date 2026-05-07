// Phase Manager - Handles behavior phase transitions

const IDLE_PHASE = require('./idle');
const EXPLORE_PHASE = require('./explore');
const GATHER_PHASE = require('./gather');
const BUILD_PHASE = require('./build');
const COMBAT_PHASE = require('./combat');
const TASK_PHASE = require('./task');

class PhaseManager {
  constructor(bot, brain, memory) {
    this.bot = bot;
    this.brain = brain;
    this.memory = memory;
    this.currentPhase = 'idle';
    this.phaseData = {};
    this.previousPhase = null;

    this.phases = {
      idle: new IDLE_PHASE(bot, brain, memory),
      explore: new EXPLORE_PHASE(bot, brain, memory),
      gather: new GATHER_PHASE(bot, brain, memory),
      build: new BUILD_PHASE(bot, brain, memory),
      combat: new COMBAT_PHASE(bot, brain, memory),
      task: new TASK_PHASE(bot, brain, memory),
    };

    console.log('[PhaseManager] Initialized with phases:', Object.keys(this.phases).join(', '));
  }

  setPhase(phaseName, data = {}) {
    if (!this.phases[phaseName]) {
      console.log('[PhaseManager] Unknown phase:', phaseName);
      return;
    }

    if (this.currentPhase === phaseName && !data.force) {
      // Already in this phase, just update data
      this.phaseData = data;
      return;
    }

    console.log(`[PhaseManager] Transitioning from ${this.currentPhase} to ${phaseName}`);
    this.previousPhase = this.currentPhase;
    this.currentPhase = phaseName;
    this.phaseData = data;

    // Exit current phase
    if (this.phases[this.previousPhase]?.exit) {
      this.phases[this.previousPhase].exit();
    }

    // Enter new phase
    if (this.phases[phaseName].enter) {
      this.phases[phaseName].enter(data);
    }
  }

  tick() {
    const phase = this.phases[this.currentPhase];
    if (phase && phase.tick) {
      phase.tick(this.phaseData);
    }
  }

  getCurrentPhase() {
    return this.currentPhase;
  }

  getPhaseData() {
    return this.phaseData;
  }

  forcePhase(phaseName) {
    this.setPhase(phaseName, {}, true);
  }

  restorePrevious() {
    if (this.previousPhase) {
      this.setPhase(this.previousPhase, {});
    }
  }

  getPhaseStatus() {
    const phase = this.phases[this.currentPhase];
    return {
      name: this.currentPhase,
      data: this.phaseData,
      previous: this.previousPhase,
      canTransition: phase?.canTransition?.() ?? true,
    };
  }
}

module.exports = { PhaseManager };