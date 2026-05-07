# GurtBot - Minecraft AI Assistant

An autonomous Minecraft bot powered by OpenClaw AI. Built with Node.js and Mineflayer.

## Status: Phase 1 Complete ✅

The bot framework is built and has been tested. It successfully connects to a Minecraft 1.21.4 Paper server, spawns, and can chat.

## Quick Start

### Prerequisites
- Node.js 18+
- Java 17+ (for Minecraft server)
- npm

### Installation

```bash
cd ~/minecraft-bot
npm install
```

### Start the Minecraft Server

```bash
cd server
./start.sh
```

Or manually:
```bash
cd server
java -Xmx2G -Xms1G -jar server.jar --nogui
```

### Run the Bot

```bash
cd ~/minecraft-bot
node src/index.js
```

### Test Connection (quick verification)

```bash
cd ~/minecraft-bot
node test-final.js
```

## Project Structure

```
minecraft-bot/
├── src/
│   ├── index.js              # Main entry point
│   ├── bot/
│   │   ├── events.js         # Event handling
│   │   ├── memory.js         # Persistent memory
│   │   └── config.json       # Bot configuration
│   ├── phases/               # Behavior phases
│   │   ├── phaseManager.js   # Phase coordinator
│   │   ├── idle.js          # Default passive behavior
│   │   ├── explore.js        # Exploration
│   │   ├── gather.js         # Resource gathering
│   │   ├── build.js          # Construction
│   │   └── combat.js         # Combat
│   ├── cognitive/             # AI decision making
│   │   ├── brain.js         # Main brain
│   │   └── perception.js     # World sensing
│   └── tasks/                # Task system
│       └── taskManager.js    # Task queue
├── server/                    # Minecraft server files
│   ├── server.jar           # Paper 1.21.4 server
│   ├── start.sh             # Start script
│   └── world/               # World data
├── test-final.js             # Quick connection test
└── README.md
```

## Architecture

### Phase System

The bot operates in different **phases** that control its behavior:

| Phase | Description |
|-------|-------------|
| `idle` | Default state - looks around, waits |
| `explore` | Wanders and discovers terrain |
| `gather` | Collects resources (wood, stone, etc.) |
| `build` | Constructs structures |
| `combat` | Fights enemies |

### Cognitive System

The **brain** makes high-level decisions:
- Evaluates situations (threats, health, resources)
- Updates mood based on context
- Reacts to events (player mentions, danger, etc.)
- Triggers phase transitions

### Perception

The **perception** module continuously monitors:
- Nearby entities (players, mobs, animals)
- Environmental dangers (lava, fire)
- Resource blocks
- World state changes

### Memory

The bot remembers:
- Locations of resources
- Known players
- Explored areas
- Chat history

## Commands (in-game chat)

Players can interact with the bot:

| Command | Action |
|---------|--------|
| `!status` | Bot status |
| `!come` | Bot comes to you |
| `!stop` | Bot stops current action |
| `!fight` | Enter combat mode |
| `!build <type>` | Build structure (house, tower, bridge) |
| `!gather <resource>` | Gather resource (wood, stone, coal, etc.) |
| `!inventory` | Show inventory |
| `!help` | Show commands |

## Planned Phases (In Progress)

### Phase 2: Combat Enhancement
- [x] Basic combat phase
- [ ] Weapon selection
- [ ] Dodge/evade behaviors
- [ ] Target prioritization

### Phase 3: Advanced Building
- [x] Blueprint system
- [ ] Multi-story structures
- [ ] Automated base building

### Phase 4: Task System
- [x] Task queue
- [ ] Resource gathering automation
- [ ] Trading with players

### Phase 5: Multi-Bot Coordination
- [ ] Multiple bot support
- [ ] Role assignment
- [ ] Swarm behaviors

## Server Configuration

- **Version:** Paper 1.21.4
- **Port:** 25565
- **Mode:** Offline (for testing)
- **Location:** `server/server.jar`

## Testing

```bash
# Quick bot connection test
node test-final.js
```

## Known Issues

- Health/Food events may fire before fully populated (cosmetic, doesn't affect functionality)
- Server needs manual start on some systems

## License

MIT

---

*Powered by OpenClaw AI* 🤖