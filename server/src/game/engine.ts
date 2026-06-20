import { v4 as uuidv4 } from 'uuid';
import { GameState, PlayerState, PropertyState, GameSettings, DiceResult } from './types';
import { getMap, MAPS } from './maps';
import { drawHazak, getHazakById, type HazakResult } from './hazak';
import { drawMohakim, type MohakimResult } from './mohakim';

export class GameEngine {
  private state: GameState;
  private settings: GameSettings;
  private log: { message: string; type: string; playerId?: string; turn: number }[] = [];
  private usedTreasures: string[] = [];
  private usedHazak: string[] = [];
  private usedMohakim: string[] = [];
  private spectatingUserIds: Set<string> = new Set();

  constructor(gameId: string, mapId: string, players: { userId: string; username: string; order: number; color: string; tokenIndex?: number }[], settings: Partial<GameSettings> = {}) {
    this.settings = {
      startingCash: 1500,
      turnTimer: 60,
      auctionEnabled: true,
      auctionTimerDuration: 4,
      mortgagesEnabled: true,
      jailEnabled: true,
      fastModeEnabled: false,
      botsEnabled: false,
      botCount: 0,
      incomeMultiplier: 1.0,
      treasureFrequency: 'normal',
      mapId: mapId,
      passGoSalary: 200,
      freeParkingPool: true,
      landingGoBonus: 300,
      freeParkingSkipTurn: true,
      jailPayEnabled: true,
      jailRentEnabled: true,
      ...settings,
    };

    const mapData = getMap(mapId);
    const playerStates: PlayerState[] = players.map((p, i) => ({
      id: uuidv4(),
      userId: p.userId,
      username: p.username,
      order: p.order,
      money: this.settings.startingCash,
      position: 0,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      isBot: false,
      color: p.color,
      tokenIndex: p.tokenIndex ?? i,
      properties: [],
      netWorth: this.settings.startingCash,
      jailFreeCards: 0,
      skipNextTurn: false,
    }));

    const boardSize = mapData.boardSize || 11;
    const propertyStates: PropertyState[] = mapData.spaces
      .filter(s => s.type === 'property' || s.type === 'station' || s.type === 'utility')
      .map(s => ({
        spaceId: s.id,
        ownerId: null,
        houses: 0,
        mortgaged: false,
      }));

    this.state = {
      id: gameId,
      mapId,
      boardSize,
      players: playerStates,
      properties: propertyStates,
      currentTurn: 0,
      phase: 'waiting',
      round: 0,
      turnOrder: playerStates.map(p => p.id),
      diceValue: [0, 0],
      doublesCount: 0,
      pendingDoubleRoll: false,
      pendingHazakMohakim: false,
      hmCardsPulled: 0,
      pendingChoice: null,
      freeParkingPool: 0,
      started: false,
      finished: false,
      winnerId: null,
      lastAction: null,
    };
  }

  getState(): GameState {
    return { ...this.state, players: this.state.players.map(p => ({ ...p })) };
  }

  setSpectatingUserIds(ids: string[]) {
    this.spectatingUserIds = new Set(ids);
  }

  getLog() {
    return [...this.log];
  }

  addLog(message: string, type: string = 'system', playerId?: string) {
    this.log.push({ message, type, playerId, turn: this.state.round });
  }

  getCurrentPlayer(): PlayerState | undefined {
    return this.state.players.find(p => p.id === this.state.turnOrder[this.state.currentTurn]);
  }

  startGame(): GameState {
    if (this.state.started) return this.state;
    this.state.started = true;
    this.state.phase = 'roll';
    this.state.round = 1;
    this.addLog('Game started!', 'system');
    this.addLog(`${this.getCurrentPlayer()?.username}'s turn (Round 1)`, 'turn');
    return this.state;
  }

  rollDice(playerId: string): { state: GameState; dice: DiceResult; events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    if (!player || this.state.phase !== 'roll' || this.state.turnOrder[this.state.currentTurn] !== playerId) {
      throw new Error('Not your turn or not in roll phase');
    }
    if (player.money < 0) {
      throw new Error('You are in debt! Sell properties or trade to recover before playing.');
    }

    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = Math.floor(Math.random() * 6) + 1;
    const isDoubles = die1 === die2;
    const total = die1 + die2;
    this.state.diceValue = [die1, die2];

    this.addLog(`${player.username} rolled ${die1} + ${die2} = ${total}`, 'dice', playerId);
    const diceEvt: any = { type: 'dice-roll', die1, die2, total, playerId, fromPosition: player.position };
    events.push(diceEvt);

    if (player.inJail) {
      return this.handleJailRoll(player, die1, die2, isDoubles, events);
    }

    if (isDoubles) {
      this.state.doublesCount++;
      if (this.state.doublesCount >= 3) {
        this.sendToJail(player);
        this.addLog(`${player.username} rolled 3 doubles in a row and goes to Jail!`, 'jail', playerId);
        this.state.phase = 'action';
        diceEvt.newPosition = player.position;
        diceEvt.fromPosition = player.position;
        events.push({ type: 'sent-to-jail', reason: 'three-doubles', playerId });
        return { state: this.state, dice: { die1, die2, total, isDoubles }, events };
      }
    } else {
      this.state.doublesCount = 0;
    }

    const moveResult = this.movePlayer(player, total, events);
    diceEvt.newPosition = player.position;

    // If sent to jail from landing on go-to-jail, teleport instantly (no animation)
    const wasJailLanding = events.some(e => e.type === 'sent-to-jail' && e.reason === 'landed');
    if (wasJailLanding) {
      diceEvt.fromPosition = player.position;
    }

    if (isDoubles && !player.inJail) {
      if (this.state.phase === ('card-selection' as any)) {
        this.state.pendingDoubleRoll = true;
      } else {
        this.state.phase = 'roll';
      }
      this.addLog(`${player.username} rolled doubles! Roll again.`, 'dice', playerId);
    } else {
      if (this.state.phase !== ('card-selection' as any)) {
        this.state.phase = 'action';
      }
    }

    return { state: this.state, dice: { die1, die2, total, isDoubles }, events };
  }

  private handleJailRoll(player: PlayerState, die1: number, die2: number, isDoubles: boolean, events: any[]) {
    const diceEvt = events.find(e => e.type === 'dice-roll');
    if (isDoubles) {
      player.inJail = false;
      player.jailTurns = 0;
      this.addLog(`${player.username} rolled doubles! Out of Jail!`, 'jail', player.id);
      const total = die1 + die2;
      this.movePlayer(player, total, events);
      this.state.phase = 'action';
      events.push({ type: 'jail-escape', method: 'doubles', playerId: player.id });
      if (diceEvt) diceEvt.newPosition = player.position;
    } else {
      player.jailTurns++;
      if (player.jailTurns >= 3) {
        player.money -= 50;
        player.inJail = false;
        player.jailTurns = 0;
        this.addLog(`${player.username} paid $50 to leave Jail`, 'jail', player.id);
        const total = die1 + die2;
        this.movePlayer(player, total, events);
        this.state.phase = 'action';
        events.push({ type: 'jail-escape', method: 'payment', playerId: player.id });
        if (diceEvt) diceEvt.newPosition = player.position;
      } else {
        this.addLog(`${player.username} stays in Jail (${player.jailTurns}/3)`, 'jail', player.id);
        this.state.phase = 'action';
        events.push({ type: 'jail-stay', playerId: player.id });
        if (diceEvt) diceEvt.newPosition = player.position;
      }
    }
    return { state: this.state, dice: { die1, die2, total: die1 + die2, isDoubles }, events };
  }

  private getTotalSpaces(): number {
    return this.state.boardSize * 4 - 4;
  }

  private movePlayer(player: PlayerState, steps: number, events: any[]) {
    const mapData = getMap(this.state.mapId);
    const totalSpaces = this.getTotalSpaces();
    const oldPos = player.position;
    player.position = (player.position + steps) % totalSpaces;

    if (player.position < oldPos && oldPos + steps >= totalSpaces) {
      player.money += this.settings.passGoSalary;
      this.addLog(`${player.username} passed GO and collects $${this.settings.passGoSalary}`, 'salary', player.id);
      events.push({ type: 'pass-go', playerId: player.id, amount: this.settings.passGoSalary });
    }

    events.push({ type: 'move', playerId: player.id, from: oldPos, to: player.position });

    const space = mapData.spaces[player.position];

    if (space.type === 'go') {
      player.money += this.settings.landingGoBonus;
      this.addLog(`${player.username} landed on GO and collects $${this.settings.landingGoBonus}`, 'salary', player.id);
      events.push({ type: 'land-go', playerId: player.id, amount: this.settings.landingGoBonus });
    }

    return this.handleLanding(player, space, events);
  }

  private handleLanding(player: PlayerState, space: any, events: any[]) {
    this.addLog(`${player.username} landed on ${space.name}`, 'land', player.id);

    switch (space.type) {
      case 'property':
      case 'station':
      case 'utility':
        return this.handlePropertyLanding(player, space, events);
      case 'chance':
      case 'hazak':
      case 'treasure':
      case 'mohakim':
        this.state.phase = 'card-selection' as any;
        events.push({ type: 'card-selection', playerId: player.id, spaceType: space.type });
        return { events };
      case 'hazak-mohakim':
        this.state.pendingHazakMohakim = true;
        this.state.hmCardsPulled = 0;
        this.state.phase = 'card-selection' as any;
        events.push({ type: 'card-selection', playerId: player.id, spaceType: 'hazak-mohakim' });
        return { events };
      case 'go-to-jail':
        this.sendToJail(player);
        events.push({ type: 'sent-to-jail', reason: 'landed', playerId: player.id });
        return { events };
      case 'free-parking':
        if (this.settings.freeParkingPool && this.state.freeParkingPool > 0) {
          player.money += this.state.freeParkingPool;
          this.addLog(`${player.username} collects $${this.state.freeParkingPool} from Free Parking!`, 'bonus', player.id);
          events.push({ type: 'free-parking', playerId: player.id, amount: this.state.freeParkingPool });
          this.state.freeParkingPool = 0;
        }
        if (this.settings.freeParkingSkipTurn) {
          player.skipNextTurn = true;
          this.addLog(`${player.username} rests at Free Parking and skips next turn`, 'jail', player.id);
          events.push({ type: 'free-parking-skip', playerId: player.id });
        }
        return { events };
      default:
        return { events };
    }
  }

  private handlePropertyLanding(player: PlayerState, space: any, events: any[]) {
    const prop = this.state.properties.find(p => p.spaceId === space.id);
    if (!prop) return { events };

    if (prop.ownerId === null) {
      this.addLog(`${space.name} is unowned`, 'land', player.id);
      const canAfford = player.money >= space.price;
      if (!canAfford) {
        this.addLog(`${player.username} cannot afford ${space.name} ($${space.price})`, 'system', player.id);
      }
      events.push({ type: 'buy-decision', playerId: player.id, spaceId: space.id, price: space.price, canAfford });
      return { events, buyDecision: true };
    }

    if (prop.ownerId !== player.id && !prop.mortgaged) {
      const owner = this.state.players.find(p => p.id === prop.ownerId);
      if (owner && owner.inJail && !this.settings.jailRentEnabled) {
        this.addLog(`${owner.username} is in jail and cannot collect rent`, 'system', player.id);
        return { events };
      }
      const rent = this.calculateRent(player, space, prop);
      player.money -= rent;
      if (owner) {
        owner.money += rent;
        this.addLog(`${player.username} paid $${rent} rent to ${owner.username} for ${space.name}`, 'rent', player.id);
        events.push({ type: 'rent-paid', fromPlayerId: player.id, toPlayerId: owner.id, amount: rent, spaceId: space.id });
      }
      this.checkBankruptcy(player);
    }

    return { events };
  }

  calculateRent(player: PlayerState, space: any, prop: PropertyState): number {
    let rent = 0;
    if (space.type === 'property') {
      if (prop.houses > 0) {
        rent = space.rent[prop.houses] || space.rent[space.rent.length - 1];
      } else {
        const mapData = getMap(this.state.mapId);
        const groupProps = mapData.spaces.filter((s: any) => s.group === space.group && s.type === 'property');
        const ownedInGroup = groupProps.filter((s: any) => {
          const p = this.state.properties.find((gp: any) => gp.spaceId === s.id);
          return p && p.ownerId === prop.ownerId;
        }).length;
        rent = ownedInGroup === groupProps.length ? space.rent[0] * 2 : space.rent[0];
      }
    } else if (space.type === 'station') {
      const stations = this.state.properties.filter(p => {
        const s = getMap(this.state.mapId).spaces.find((sp: any) => sp.id === p.spaceId);
        return s && s.type === 'station' && p.ownerId === prop.ownerId;
      }).length;
      rent = 25 * Math.pow(2, stations - 1);
    } else if (space.type === 'utility') {
      const utils = this.state.properties.filter(p => {
        const s = getMap(this.state.mapId).spaces.find((sp: any) => sp.id === p.spaceId);
        return s && s.type === 'utility' && p.ownerId === prop.ownerId;
      }).length;
      const totalRoll = this.state.diceValue[0] + this.state.diceValue[1];
      rent = utils === 1 ? 4 * totalRoll : 10 * totalRoll;
    }
    return Math.floor(rent * this.settings.incomeMultiplier);
  }


  private pullHazakCard(player: PlayerState, events: any[], forceCardId?: string) {
    const card = forceCardId ? (getHazakById(forceCardId) || drawHazak(this.usedHazak)) : drawHazak(this.usedHazak);
    this.usedHazak.push(card.id);
    const result = card.execute(player, this.state);
    this.applyCardResult(player, result, events);
    this.addLog(`حظك / ${card.titleEn}: ${card.text}`, 'hazak', player.id);
    events.push({ type: 'hazak', playerId: player.id, cardId: card.id, title: card.title, titleEn: card.titleEn, text: card.text, textAr: card.textAr, result, phase: this.state.phase });
    this.checkBankruptcy(player);
    return { events };
  }

  private pullMohakimCard(player: PlayerState, events: any[], chainDepth: number = 0) {
    if (chainDepth > 5) return { events };
    const card = drawMohakim(this.usedMohakim);
    this.usedMohakim.push(card.id);
    const result = card.execute(player, this.state);
    this.applyCardResult(player, result, events);
    this.addLog(`محاكمة / ${card.titleEn}: ${card.text}`, 'mohakim', player.id);
    events.push({ type: 'mohakim', playerId: player.id, cardId: card.id, title: card.title, titleEn: card.titleEn, text: card.text, textAr: card.textAr, result, phase: this.state.phase });
    this.checkBankruptcy(player);

    if (result.drawExtraMohakim && result.drawExtraMohakim > 0) {
      for (let i = 0; i < result.drawExtraMohakim; i++) {
        this.pullMohakimCard(player, events, chainDepth + 1);
      }
    }
    if (result.drawExtraBoth) {
      this.pullHazakCard(player, events);
      this.pullMohakimCard(player, events, chainDepth + 1);
    }

    return { events };
  }

  private pullBothCards(player: PlayerState, events: any[]) {
    const hazakCard = drawHazak(this.usedHazak);
    this.usedHazak.push(hazakCard.id);
    const hazakResult = hazakCard.execute(player, this.state);
    this.applyCardResult(player, hazakResult, events);

    const mohakimCard = drawMohakim(this.usedMohakim);
    this.usedMohakim.push(mohakimCard.id);
    const mohakimResult = mohakimCard.execute(player, this.state);
    this.applyCardResult(player, mohakimResult, events);

    this.addLog(`حظك + محاكمة: ${hazakCard.titleEn} & ${mohakimCard.titleEn}`, 'hazak-mohakim', player.id);
    events.push({
      type: 'hazak-mohakim',
      playerId: player.id,
      hazak: { cardId: hazakCard.id, title: hazakCard.title, titleEn: hazakCard.titleEn, text: hazakCard.text, textAr: hazakCard.textAr, result: hazakResult },
      mohakim: { cardId: mohakimCard.id, title: mohakimCard.title, titleEn: mohakimCard.titleEn, text: mohakimCard.text, textAr: mohakimCard.textAr, result: mohakimResult },
    });
    this.checkBankruptcy(player);
    return { events };
  }

  pullCard(playerId: string, deckType: 'hazak' | 'mohakim', forceCardId?: string): { state: GameState; events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    if (!player) return { state: this.state, events };
    if (!forceCardId && this.state.phase !== ('card-selection' as any)) return { state: this.state, events };

    const posBefore = player.position;

    if (deckType === 'hazak') {
      this.pullHazakCard(player, events, forceCardId);
    } else {
      this.pullMohakimCard(player, events);
    }

    const playerMoved = player.position !== posBefore;
    const newSpace = playerMoved ? getMap(this.state.mapId).spaces[player.position] : null;
    const landingNeedsAction = newSpace && (newSpace.type === 'property' || newSpace.type === 'station' || newSpace.type === 'utility' || newSpace.type === 'hazak' || newSpace.type === 'mohakim' || newSpace.type === 'hazak-mohakim' || newSpace.type === 'go-to-jail');

    if (landingNeedsAction && (this.state.phase === 'buy-decision' as any || this.state.phase === 'card-selection' as any)) {
      if (this.state.pendingHazakMohakim) {
        this.state.hmCardsPulled++;
        if (this.state.hmCardsPulled >= 2) {
          this.state.pendingHazakMohakim = false;
          this.state.hmCardsPulled = 0;
        }
      }
      return { state: this.state, events };
    }

    if (this.state.pendingHazakMohakim) {
      this.state.hmCardsPulled++;
      if (this.state.hmCardsPulled >= 2) {
        this.state.pendingHazakMohakim = false;
        this.state.hmCardsPulled = 0;
        if (this.state.pendingDoubleRoll) {
          this.state.pendingDoubleRoll = false;
          this.state.phase = 'roll';
        } else if (this.state.phase !== ('free-move' as any)) {
          this.state.phase = 'action';
        }
      }
    } else {
      if (this.state.pendingDoubleRoll) {
        this.state.pendingDoubleRoll = false;
        this.state.phase = 'roll';
      } else if (this.state.phase !== ('free-move' as any)) {
        this.state.phase = 'action';
      }
    }
    return { state: this.state, events };
  }

  private applyCardResult(player: PlayerState, result: HazakResult | MohakimResult, events: any[]) {
    const totalSpaces = this.getTotalSpaces();
    let didMove = false;

    if (result.moneyChange !== 0) {
      if (result.moneyChange < 0 && this.settings.freeParkingPool) {
        this.state.freeParkingPool += Math.abs(result.moneyChange);
        events.push({ type: 'tax-to-parking', playerId: player.id, amount: Math.abs(result.moneyChange) });
      }
      player.money += result.moneyChange;
    }

    if ('moveTo' in result && result.moveTo !== undefined) {
      if (result.moveTo < player.position) {
        player.money += this.settings.passGoSalary;
        events.push({ type: 'pass-go', playerId: player.id, amount: this.settings.passGoSalary });
      }
      player.position = result.moveTo;
      didMove = true;
    }

    if ('moveBy' in result && result.moveBy !== undefined) {
      const oldPos = player.position;
      player.position = (player.position + result.moveBy + totalSpaces) % totalSpaces;
      didMove = true;
    }

    if ('goToJail' in result && result.goToJail) {
      this.sendToJail(player);
      events.push({ type: 'sent-to-jail', reason: 'card', playerId: player.id });
      didMove = false;
    }

    if ('jailFreeCard' in result && result.jailFreeCard) {
      player.jailFreeCards++;
    }

    if ('collectFromEachPlayer' in result && result.collectFromEachPlayer) {
      this.state.players.forEach(other => {
        if (other.id !== player.id && !other.bankrupt) {
          other.money -= result.collectFromEachPlayer!;
          player.money += result.collectFromEachPlayer!;
          events.push({ type: 'collect-from-player', fromId: other.id, toId: player.id, amount: result.collectFromEachPlayer });
        }
      });
    }

    if ('payEachPlayer' in result && result.payEachPlayer) {
      this.state.players.forEach(other => {
        if (other.id !== player.id && !other.bankrupt) {
          player.money -= result.payEachPlayer!;
          other.money += result.payEachPlayer!;
          events.push({ type: 'pay-each-player', fromId: player.id, toId: other.id, amount: result.payEachPlayer });
        }
      });
    }

    if ('moveToGo' in result && result.moveToGo) {
      player.position = 0;
      player.money += this.settings.passGoSalary;
      events.push({ type: 'pass-go', playerId: player.id, amount: this.settings.passGoSalary });
      didMove = true;
    }

    if ('skipTurn' in result && result.skipTurn) {
      player.skipNextTurn = true;
      this.addLog(`${player.username} must skip their next turn!`, 'system', player.id);
      events.push({ type: 'skip-turn-card', playerId: player.id });
    }

    if ('freeMove' in result && result.freeMove) {
      this.state.phase = 'free-move' as any;
      events.push({ type: 'free-move', playerId: player.id });
    }

    if ('choosePlayerPay' in result && result.choosePlayerPay) {
      this.state.phase = 'choose-player' as any;
      this.state.pendingChoice = { type: 'player-pay', amount: result.choosePlayerPay };
      events.push({ type: 'choose-player', playerId: player.id, choiceType: 'player-pay', amount: result.choosePlayerPay });
    }

    if ('choosePropertyGive' in result && result.choosePropertyGive) {
      if (player.properties.length === 0) {
        this.sendToJail(player);
        events.push({ type: 'sent-to-jail', playerId: player.id, reason: 'card', jailTurnsLeft: player.jailTurns });
        this.addLog(`${player.username} has no properties — sent to jail!`, 'system', player.id);
      } else {
        this.state.phase = 'choose-player' as any;
        this.state.pendingChoice = { type: 'property-give' };
        events.push({ type: 'choose-player', playerId: player.id, choiceType: 'property-give' });
      }
    }

    if (didMove) {
      events.push({ type: 'move', playerId: player.id, from: 0, to: player.position });
      const mapData = getMap(this.state.mapId);
      const space = mapData.spaces[player.position];
      this.handleLanding(player, space, events);
    }
  }

  private sendToJail(player: PlayerState) {
    player.position = this.state.boardSize - 1;
    player.inJail = true;
    player.jailTurns = 0;
    this.addLog(`${player.username} is sent to Jail!`, 'jail', player.id);
  }

  pickSpace(playerId: string, spaceId: number): { events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    if (!player || this.state.phase !== ('free-move' as any)) {
      throw new Error('Not in free-move phase');
    }
    const mapData = getMap(this.state.mapId);
    if (spaceId < 0 || spaceId >= mapData.spaces.length) {
      throw new Error('Invalid space');
    }
    const oldPos = player.position;
    player.position = spaceId;
    events.push({ type: 'move', playerId: player.id, from: oldPos, to: spaceId });
    this.addLog(`${player.username} moved to ${mapData.spaces[spaceId].name}`, 'system', player.id);
    this.handleLanding(player, mapData.spaces[spaceId], events);
    if (this.state.phase !== ('buy-decision' as any) && this.state.phase !== ('card-selection' as any) && this.state.phase !== ('free-move' as any)) {
      this.state.phase = 'action' as any;
    }
    return { events };
  }

  choosePlayer(playerId: string, targetPlayerId: string): { events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    if (!player || this.state.phase !== ('choose-player' as any) || !this.state.pendingChoice) {
      throw new Error('Not in choose-player phase');
    }
    const target = this.state.players.find(p => p.id === targetPlayerId);
    if (!target || target.id === player.id || target.bankrupt) {
      throw new Error('Invalid target player');
    }

    const choice = this.state.pendingChoice;

    if (choice.type === 'player-pay') {
      const amount = choice.amount || 0;
      player.money -= amount;
      target.money += amount;
      this.addLog(`${player.username} pays $${amount} to ${target.username} (card effect)`, 'system', player.id);
      events.push({ type: 'player-pay-choice', fromId: player.id, toId: target.id, amount });
      this.checkBankruptcy(player);
    } else if (choice.type === 'property-give') {
      this.state.pendingChoice = { ...choice, targetPlayerId };
      this.state.phase = 'choose-property' as any;
      events.push({ type: 'choose-property', playerId: player.id, targetPlayerId: target.id });
      return { events };
    }

    this.state.pendingChoice = null;
    this.state.phase = 'action' as any;
    return { events };
  }

  choosePropertyGive(playerId: string, spaceId: number): { events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    if (!player || this.state.phase !== ('choose-property' as any) || !this.state.pendingChoice) {
      throw new Error('Not in choose-property phase');
    }
    const targetPlayerId = this.state.pendingChoice.targetPlayerId;
    if (!targetPlayerId) throw new Error('No target player');

    const prop = this.state.properties.find(p => p.spaceId === spaceId);
    if (!prop || prop.ownerId !== player.id) {
      throw new Error('You do not own this property');
    }

    const target = this.state.players.find(p => p.id === targetPlayerId);
    if (!target) throw new Error('Target player not found');

    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[spaceId];
    prop.ownerId = targetPlayerId;
    prop.houses = 0;

    this.addLog(`${player.username} gave ${space.name} to ${target.username}`, 'system', player.id);
    events.push({ type: 'property-give-choice', fromId: player.id, toId: target.id, spaceId });

    this.state.pendingChoice = null;
    this.state.phase = 'action' as any;
    return { events };
  }

  payJailFine(playerId: string): { events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    if (!player || !player.inJail) {
      throw new Error('Player is not in jail');
    }
    if (!this.settings.jailPayEnabled) {
      throw new Error('Paying to leave jail is disabled in this game');
    }
    if (player.money < 50) {
      throw new Error('Cannot afford $50 to leave jail');
    }
    player.money -= 50;
    if (this.settings.freeParkingPool) {
      this.state.freeParkingPool += 50;
    }
    player.inJail = false;
    player.jailTurns = 0;
    this.addLog(`${player.username} paid $50 to leave Jail`, 'jail', playerId);
    events.push({ type: 'jail-escape', method: 'payment', playerId });
    this.state.phase = 'action';
    return { events };
  }

  useJailFreeCard(playerId: string): { events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    if (!player || !player.inJail || player.jailFreeCards <= 0) {
      throw new Error('No Get Out of Jail Free card available');
    }
    player.jailFreeCards--;
    player.inJail = false;
    player.jailTurns = 0;
    this.addLog(`${player.username} used a Get Out of Jail Free card!`, 'jail', playerId);
    events.push({ type: 'jail-escape', method: 'card', playerId });
    this.state.phase = 'action';
    return { events };
  }

  buyProperty(playerId: string, spaceId: number): { state: GameState; success: boolean; events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    const prop = this.state.properties.find(p => p.spaceId === spaceId);
    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[spaceId];

    if (!player || !prop || !space || prop.ownerId !== null || space.price == null || player.money < space.price) {
      return { state: this.state, success: false, events };
    }

    if (player.position !== spaceId) {
      return { state: this.state, success: false, events };
    }

    player.money -= space.price;
    prop.ownerId = playerId;
    player.properties.push(spaceId);

    this.addLog(`${player.username} bought ${space.name} for $${space.price}`, 'buy', playerId);
    events.push({ type: 'property-bought', playerId, spaceId, price: space.price });
    return { state: this.state, success: true, events };
  }

  buildHouse(playerId: string, spaceId: number): { state: GameState; success: boolean; events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    const prop = this.state.properties.find(p => p.spaceId === spaceId);
    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[spaceId];

    // Max 3 houses (level 3), then hotel at level 4. No level 5.
    if (!player || !prop || !space || prop.ownerId !== playerId || prop.houses >= 4 || space.houseCost == null) {
      return { state: this.state, success: false, events };
    }

    const groupProps = mapData.spaces.filter((s: any) => s.group === space.group && s.type === 'property');
    const ownedInGroup = groupProps.every((s: any) => {
      const p = this.state.properties.find((gp: any) => gp.spaceId === s.id);
      return p && p.ownerId === playerId;
    });

    if (!ownedInGroup) {
      return { state: this.state, success: false, events };
    }

    const nextLevel = prop.houses + 1;
    if (nextLevel >= 2) {
      const minRequired = nextLevel - 1;
      const allMeetReq = groupProps.every((s: any) => {
        const p = this.state.properties.find((gp: any) => gp.spaceId === s.id);
        return p && p.houses >= minRequired;
      });
      if (!allMeetReq) {
        return { state: this.state, success: false, events };
      }
    }

    if (player.money < space.houseCost) {
      return { state: this.state, success: false, events };
    }

    player.money -= space.houseCost;
    prop.houses++;
    const label = prop.houses === 4 ? 'hotel' : 'house';
    this.addLog(`${player.username} built a ${label} on ${space.name} for $${space.houseCost}`, 'build', playerId);
    events.push({ type: 'house-built', playerId, spaceId, houses: prop.houses });
    return { state: this.state, success: true, events };
  }

  mortgageProperty(playerId: string, spaceId: number): { state: GameState; success: boolean; events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    const prop = this.state.properties.find(p => p.spaceId === spaceId);
    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[spaceId];

    if (!player || !prop || !space || prop.ownerId !== playerId || prop.mortgaged || space.price == null) {
      return { state: this.state, success: false, events };
    }

    if (prop.houses > 0 && !this.settings.fastModeEnabled) {
      return { state: this.state, success: false, events }; // Must sell houses first
    }

    const value = Math.floor(space.price * 0.5);
    player.money += value;
    prop.mortgaged = true;
    this.addLog(`${player.username} mortgaged ${space.name} for $${value}`, 'mortgage', playerId);
    events.push({ type: 'property-mortgaged', playerId, spaceId, value });
    return { state: this.state, success: true, events };
  }

  sellHouse(playerId: string, spaceId: number): { state: GameState; success: boolean; events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    const prop = this.state.properties.find(p => p.spaceId === spaceId);
    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[spaceId];

    if (!player || !prop || !space || prop.ownerId !== playerId || prop.houses <= 0 || space.houseCost == null) {
      return { state: this.state, success: false, events };
    }

    const value = Math.floor(space.houseCost * 0.5);
    player.money += value;
    prop.houses--;
    const label = prop.houses === 4 ? 'hotel' : prop.houses === 0 ? 'none' : `${prop.houses} house${prop.houses > 1 ? 's' : ''}`;
    this.addLog(`${player.username} sold a house on ${space.name} for $${value}`, 'build', playerId);
    events.push({ type: 'house-sold', playerId, spaceId, houses: prop.houses, value });
    return { state: this.state, success: true, events };
  }

  unmortgageProperty(playerId: string, spaceId: number): { state: GameState; success: boolean; events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    const prop = this.state.properties.find(p => p.spaceId === spaceId);
    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[spaceId];

    if (!player || !prop || !space || prop.ownerId !== playerId || !prop.mortgaged || space.price == null) {
      return { state: this.state, success: false, events };
    }

    const cost = Math.floor(space.price * 0.55);
    if (player.money < cost) {
      return { state: this.state, success: false, events };
    }

    player.money -= cost;
    prop.mortgaged = false;
    this.addLog(`${player.username} unmortgaged ${space.name} for $${cost}`, 'mortgage', playerId);
    events.push({ type: 'property-unmortgaged', playerId, spaceId, cost });
    return { state: this.state, success: true, events };
  }

  private checkBankruptcy(player: PlayerState) {
    if (player.money < 0) {
      this.addLog(`${player.username} is in debt!`, 'warning', player.id);
    }
  }

  declareBankruptcy(playerId: string): { state: GameState; events: any[] } {
    const events: any[] = [];
    const player = this.state.players.find(p => p.id === playerId);
    if (!player) return { state: this.state, events };

    player.bankrupt = true;
    this.state.properties.forEach(p => {
      if (p.ownerId === playerId) {
        p.ownerId = null;
        p.houses = 0;
        p.mortgaged = false;
      }
    });
    player.properties = [];

    this.addLog(`${player.username} is BANKRUPT!`, 'bankruptcy', playerId);
    events.push({ type: 'bankruptcy', playerId });

    const alivePlayers = this.state.players.filter(p => !p.bankrupt);
    if (alivePlayers.length <= 1) {
      this.endGame(alivePlayers[0]?.id || null);
    }

    return { state: this.state, events };
  }

  endGame(winnerId: string | null) {
    this.state.finished = true;
    this.state.phase = 'game-over';
    this.state.winnerId = winnerId;
    const winner = this.state.players.find(p => p.id === winnerId);
    if (winner) {
      this.addLog(`${winner.username} wins the game!`, 'winner', winner.id);
    }
  }

  addPlayer(userId: string, username: string, color: string, tokenIndex?: number): { playerId: string; events: any[] } {
    const events: any[] = [];
    const id = uuidv4();
    const totalSpaces = this.getTotalSpaces();
    const newPlayer: PlayerState = {
      id,
      userId,
      username,
      order: this.state.players.length,
      money: this.settings.startingCash,
      position: 0,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      isBot: false,
      color,
      tokenIndex: tokenIndex ?? this.state.players.length,
      properties: [],
      netWorth: this.settings.startingCash,
      jailFreeCards: 0,
      skipNextTurn: false,
    };
    this.state.players.push(newPlayer);
    this.state.turnOrder.push(id);
    this.addLog(`${username} joined the game!`, 'turn', id);
    events.push({ type: 'player-joined', playerId: id, username });
    return { playerId: id, events };
  }

  nextTurn(): { state: GameState; events: any[] } {
    const events: any[] = [];
    this.state.doublesCount = 0;

    if (this.state.phase === 'roll') {
      return { state: this.state, events };
    }

    let skipCount = 0;
    do {
      this.state.currentTurn = (this.state.currentTurn + 1) % this.state.turnOrder.length;
      const p = this.state.players.find(pp => pp.id === this.state.turnOrder[this.state.currentTurn]);
      if (p?.bankrupt) continue;
      if (p?.skipNextTurn) {
        p.skipNextTurn = false;
        this.addLog(`${p.username} skips turn (Free Parking)`, 'turn', p.id);
        events.push({ type: 'turn-skip', playerId: p.id, round: this.state.round });
        skipCount++;
        continue;
      }
      break;
    } while (true);

    if (this.state.currentTurn === 0) {
      this.state.round++;
    }

    this.state.phase = 'roll';
    const currentPlayer = this.getCurrentPlayer();
    if (currentPlayer) {
      this.addLog(`${currentPlayer.username}'s turn (Round ${this.state.round})`, 'turn', currentPlayer.id);
      events.push({ type: 'turn-change', playerId: currentPlayer.id, round: this.state.round });
    }

    this.state.lastAction = null;

    const alivePlayers = this.state.players.filter(p => !p.bankrupt);
    if (alivePlayers.length <= 1) {
      this.endGame(alivePlayers[0]?.id || null);
    }

    return { state: this.state, events };
  }

  private currentAuction: {
    spaceId: number;
    bidders: string[];
    bids: Record<string, number>;
    leaderId: string | null;
    currentBid: number;
    timeLeft: number;
    timer: ReturnType<typeof setInterval> | null;
    onTick: ((timeLeft: number) => void) | null;
    onFinalize: ((events: any[]) => void) | null;
  } | null = null;

  startAuction(spaceId: number, triggeredByPlayerId: string, onTick?: (timeLeft: number) => void, onFinalize?: (events: any[]) => void): { state: GameState; events: any[] } {
    const events: any[] = [];
    const prop = this.state.properties.find(p => p.spaceId === spaceId);
    if (!prop || prop.ownerId !== null) return { state: this.state, events };

    const aliveBidders = this.state.players.filter(p => !p.bankrupt).map(p => p.id);
    if (aliveBidders.length < 2) return { state: this.state, events };

    const timerDuration = this.settings.auctionTimerDuration || 4;

    this.currentAuction = {
      spaceId,
      bidders: aliveBidders,
      bids: {},
      leaderId: null,
      currentBid: 1,
      timeLeft: timerDuration,
      timer: null,
      onTick: onTick || null,
      onFinalize: onFinalize || null,
    };

    this.state.phase = 'auction';
    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[spaceId];
    this.addLog(`Auction started for ${space?.name || `#${spaceId}`}!`, 'system');
    events.push({
      type: 'auction-start',
      spaceId,
      bidders: aliveBidders,
      currentBid: 1,
      timeLeft: timerDuration,
    });

    this.currentAuction.timer = setInterval(() => {
      this.tickAuction();
    }, 1000);

    return { state: this.state, events };
  }

  private tickAuction() {
    if (!this.currentAuction) return;
    this.currentAuction.timeLeft--;
    const events: any[] = [];
    events.push({ type: 'auction-tick', timeLeft: this.currentAuction.timeLeft });

    if (this.currentAuction.onTick) {
      this.currentAuction.onTick(this.currentAuction.timeLeft);
    }

    if (this.currentAuction.timeLeft <= 0) {
      this.finalizeAuction(events);
      if (this.currentAuction === null && events.length > 0 && this.currentAuction === null) {
        // finalizeAuction already cleared it, use events from the call
      }
    }
  }

  processAuctionBid(playerId: string, amount: number): { state: GameState; events: any[] } {
    const events: any[] = [];
    const auction = this.currentAuction;
    if (!auction) return { state: this.state, events };
    if (!auction.bidders.includes(playerId)) return { state: this.state, events };

    const player = this.state.players.find(p => p.id === playerId);
    if (!player || player.money < amount) return { state: this.state, events };
    if (amount <= auction.currentBid) return { state: this.state, events };

    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[auction.spaceId];

    auction.currentBid = amount;
    auction.leaderId = playerId;
    auction.bids[playerId] = amount;
    auction.timeLeft = this.settings.auctionTimerDuration || 4;

    this.addLog(`${player.username} bids $${amount} for ${space?.name || `#${auction.spaceId}`}`, 'system', playerId);
    events.push({
      type: 'auction-bid',
      playerId,
      amount,
      spaceId: auction.spaceId,
      leaderId: auction.leaderId,
      allBids: { ...auction.bids },
    });
    return { state: this.state, events };
  }

  processAuctionPass(playerId: string): { state: GameState; events: any[] } {
    const events: any[] = [];
    const auction = this.currentAuction;
    if (!auction) return { state: this.state, events };
    if (!auction.bidders.includes(playerId)) return { state: this.state, events };

    auction.bidders = auction.bidders.filter(id => id !== playerId);
    delete auction.bids[playerId];

    if (auction.leaderId === playerId) {
      auction.leaderId = auction.bidders.length > 0 ? auction.bidders[auction.bidders.length - 1] : null;
      if (auction.leaderId) {
        auction.currentBid = auction.bids[auction.leaderId] || 1;
      }
    }

    if (auction.bidders.length <= 1) {
      return this.finalizeAuction(events);
    }

    const passedPlayer = this.state.players.find(p => p.id === playerId);
    this.addLog(`${passedPlayer?.username || 'A player'} passes on auction`, 'system', playerId);
    events.push({
      type: 'auction-pass',
      playerId,
      leaderId: auction.leaderId,
      allBids: { ...auction.bids },
      bidders: [...auction.bidders],
    });
    return { state: this.state, events };
  }

  private finalizeAuction(events: any[]): { state: GameState; events: any[] } {
    const auction = this.currentAuction;
    if (!auction) return { state: this.state, events };

    if (auction.timer) {
      clearInterval(auction.timer);
      auction.timer = null;
    }

    const prop = this.state.properties.find(p => p.spaceId === auction.spaceId);
    if (!prop) { this.currentAuction = null; this.state.phase = 'action'; return { state: this.state, events }; }

    const mapData = getMap(this.state.mapId);
    const space = mapData.spaces[auction.spaceId];

    if (auction.leaderId && auction.bidders.includes(auction.leaderId)) {
      const winner = this.state.players.find(p => p.id === auction.leaderId);
      if (winner && winner.money >= auction.currentBid) {
        const finalAmount = auction.currentBid;
        winner.money -= finalAmount;
        prop.ownerId = winner.id;
        winner.properties.push(auction.spaceId);
        this.addLog(`${winner.username} wins auction for ${space?.name || `#${auction.spaceId}`} with $${finalAmount}!`, 'buy', winner.id);
        events.push({ type: 'auction-won', playerId: winner.id, spaceId: auction.spaceId, amount: finalAmount });
      } else {
        this.addLog(`Auction ended - no valid bids for ${space?.name || `#${auction.spaceId}`}`, 'system');
        events.push({ type: 'auction-ended', spaceId: auction.spaceId, sold: false });
      }
    } else {
      this.addLog(`Auction ended - no bids for ${space?.name || `#${auction.spaceId}`}`, 'system');
      events.push({ type: 'auction-ended', spaceId: auction.spaceId, sold: false });
    }

    this.currentAuction = null;
    this.state.phase = 'action';

    if (auction.onFinalize) {
      auction.onFinalize(events);
    }

    return { state: this.state, events };
  }

  executeTrade(fromPlayerId: string, toPlayerId: string, offeredMoney: number, requestedMoney: number, offeredProps: number[], requestedProps: number[]): void {
    const from = this.state.players.find(p => p.id === fromPlayerId);
    const to = this.state.players.find(p => p.id === toPlayerId);
    if (!from || !to) return;

    from.money -= offeredMoney;
    from.money += requestedMoney;
    to.money -= requestedMoney;
    to.money += offeredMoney;

    offeredProps.forEach(spaceId => {
      const idx = from.properties.indexOf(spaceId);
      if (idx !== -1) from.properties.splice(idx, 1);
      to.properties.push(spaceId);
      const prop = this.state.properties.find(p => p.spaceId === spaceId);
      if (prop) prop.ownerId = to.id;
    });
    requestedProps.forEach(spaceId => {
      const idx = to.properties.indexOf(spaceId);
      if (idx !== -1) to.properties.splice(idx, 1);
      from.properties.push(spaceId);
      const prop = this.state.properties.find(p => p.spaceId === spaceId);
      if (prop) prop.ownerId = from.id;
    });
  }

  getAvailableActions(playerId: string): string[] {
    const player = this.state.players.find(p => p.id === playerId);
    if (!player || player.bankrupt) return [];
    if (player.money < 0) {
      const actions: string[] = ['sell'];
      if (this.settings.mortgagesEnabled) actions.push('mortgage');
      actions.push('trade');
      actions.push('declare-bankruptcy');
      return actions;
    }
    if (this.state.phase === 'roll' && this.state.turnOrder[this.state.currentTurn] === playerId) {
      return ['roll'];
    }
    if (this.state.phase === 'action' && this.state.turnOrder[this.state.currentTurn] === playerId) {
      const actions = ['end-turn'];
      if (this.settings.mortgagesEnabled) actions.push('mortgage');
      const buildable = this.getBuildableProperties(playerId);
      if (buildable.length > 0) actions.push('build');
      if (this.settings.auctionEnabled) actions.push('auction');
      return actions;
    }
    return [];
  }

  getBuildableProperties(playerId: string): any[] {
    const player = this.state.players.find(p => p.id === playerId);
    if (!player) return [];

    const mapData = getMap(this.state.mapId);
    const buildable: any[] = [];

    mapData.spaces.forEach((space: any) => {
      if (space.type !== 'property') return;
      const prop = this.state.properties.find(p => p.spaceId === space.id);
      if (!prop || prop.ownerId !== playerId || prop.houses >= 4) return;

      const groupProps = mapData.spaces.filter((s: any) => s.group === space.group && s.type === 'property');
      const ownedInGroup = groupProps.every((s: any) => {
        const p = this.state.properties.find((gp: any) => gp.spaceId === s.id);
        return p && p.ownerId === playerId;
      });

      if (ownedInGroup && player.money >= space.houseCost) {
        const nextLevel = prop.houses + 1;
        if (nextLevel >= 2) {
          const minRequired = nextLevel - 1;
          const allMeetReq = groupProps.every((s: any) => {
            const p = this.state.properties.find((gp: any) => gp.spaceId === s.id);
            return p && p.houses >= minRequired;
          });
          if (!allMeetReq) return;
        }
        buildable.push({ spaceId: space.id, name: space.name, houses: prop.houses, cost: space.houseCost });
      }
    });

    return buildable;
  }

  getSaveData(): { state: GameState; settings: GameSettings; log: any[]; usedTreasures: string[]; usedHazak: string[]; usedMohakim: string[] } {
    return {
      state: this.state,
      settings: this.settings,
      log: this.log,
      usedTreasures: this.usedTreasures,
      usedHazak: this.usedHazak,
      usedMohakim: this.usedMohakim,
    };
  }

  static fromSaveData(data: { state: GameState; settings: GameSettings; log: any[]; usedTreasures: string[]; usedHazak?: string[]; usedMohakim?: string[] }, gameId: string): GameEngine {
    const state = data.state;
    const settings = data.settings;
    state.id = gameId;

    const engine = new GameEngine(gameId, state.mapId, [], settings);
    engine.state = state;
    engine.log = data.log || [];
    engine.usedTreasures = data.usedTreasures || [];
    engine.usedHazak = data.usedHazak || [];
    engine.usedMohakim = data.usedMohakim || [];
    return engine;
  }

  getPublicState(): any {
    const mapData = getMap(this.state.mapId);
    return {
      id: this.state.id,
      mapId: this.state.mapId,
      boardSize: this.state.boardSize,
      spaces: mapData.spaces,
      currentTurn: this.state.currentTurn,
      phase: this.state.phase,
      round: this.state.round,
      diceValue: this.state.diceValue,
      freeParkingPool: this.state.freeParkingPool,
      started: this.state.started,
      finished: this.state.finished,
      winnerId: this.state.winnerId,
      players: this.state.players.filter(p => !this.spectatingUserIds.has(p.userId)).map(p => ({
        id: p.id,
        userId: p.userId,
        username: p.username,
        order: p.order,
        money: p.money,
        position: p.position,
        inJail: p.inJail,
        jailTurns: p.jailTurns,
        jailFreeCards: p.jailFreeCards,
        skipNextTurn: p.skipNextTurn,
        bankrupt: p.bankrupt,
        color: p.color,
        tokenIndex: p.tokenIndex,
        properties: p.properties.map(pid => {
          const prop = this.state.properties.find(pp => pp.spaceId === pid);
          const space = getMap(this.state.mapId).spaces[pid];
          return {
            spaceId: pid,
            name: space?.name || '',
            houses: prop?.houses || 0,
            mortgaged: prop?.mortgaged || false,
            color: space?.color || '',
          };
        }),
        netWorth: p.money + p.properties.reduce((sum, pid) => {
          const prop = this.state.properties.find(pp => pp.spaceId === pid);
          const space = getMap(this.state.mapId).spaces[pid];
          return sum + (space?.price || 0) + (prop?.houses || 0) * (space?.houseCost || 0);
        }, 0),
      })),
      turnOrder: this.state.turnOrder,
      properties: this.state.properties.map(p => ({
        spaceId: p.spaceId,
        ownerId: p.ownerId,
        houses: p.houses,
        mortgaged: p.mortgaged,
      })),
      settings: this.settings,
      pendingChoice: this.state.pendingChoice,
    };
  }
}
