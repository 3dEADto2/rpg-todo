import { type Monster, type Player, type Item, type Stats } from './../types';
import { Storage } from './storage';

interface AttackResult {
    physical: number | undefined;
    magical: number | undefined;
    damage: number;
}

interface FightRoundLog {
    round: number;
    player: {
        health: number;
        stats: Stats;
        attackResult?: AttackResult;
    },
    monster: {
        health: number;
        stats: Stats;
        attackResult?: AttackResult;
    }
}

export class BattleManager {
    public static simulateBattle(player: Player, monsters: Monster[]) {
        const battleLogs: { monster: Monster, log: FightRoundLog[] }[] = [];

        for (const monster of monsters) {
            const log = BattleManager.simulateFight(player, monster);
            battleLogs.push({ monster, log });
        }

        return battleLogs;
    }

    public static simulateFight(player: Player, monster: Monster) {
        const fightLog: FightRoundLog[] = [];

        // stats with item stat bonuses applied
        const pVarStats = { ...player.stats };

        const mVarStats = { ...monster.stats };

        // get actual items
        const playerItems: Item[] = player.itemIds?.reduce((items, itemId) => {
            const item = Storage.items.find((item) => itemId === item.id);
            if (item) {
                items.push(item);
            }
            return items;
        }, [] as Item[]) ?? [];
        const monsterItems: Item[] = monster.itemIds?.reduce((items, itemId) => {
            const item = Storage.items.find((item) => itemId === item.id);
            if (item) {
                items.push(item);
            }
            return items;
        }, [] as Item[]) ?? [];

        // apply item stat bonuses
        for (const item of playerItems) {
            const { con: iCon, dex: iDex, str: iStr, int: iInt } = item.stats;
            pVarStats.con += iCon;
            pVarStats.dex += iDex;
            pVarStats.str += iStr;
            pVarStats.int += iInt;
        }
        for (const item of monsterItems) {
            const { con: iCon, dex: iDex, str: iStr, int: iInt } = item.stats;
            mVarStats.con += iCon;
            mVarStats.dex += iDex;
            mVarStats.str += iStr;
            mVarStats.int += iInt;
        }

        // calculate fight health
        let playerHealth = pVarStats.con * 2;
        let monsterHealth = mVarStats.con * 2;

        // log initial fight state
        fightLog.push({
            round: 0,
            player: {
                health: playerHealth,
                stats: pVarStats
            },
            monster: {
                health: monsterHealth,
                stats: mVarStats
            }
        });

        // simulate fight until health of either reaches 0
        let rounds = 0;
        while (playerHealth > 0 && monsterHealth > 0) {
            rounds++;

            // calculate stats with item buffs applied
            const finalPlayerStats = playerItems.reduce((finalStats, item) => {
                if (!item.buffs) return finalStats;

                return item.buffs.reduce((buffedStats, buff) => {
                    return buff.apply(buffedStats);
                }, finalStats)
            }, { ...pVarStats })
            const finalMonsterStats = monsterItems.reduce((finalStats, item) => {
                if (!item.buffs) return finalStats;

                return item.buffs.reduce((buffedStats, buff) => {
                    return buff.apply(buffedStats);
                }, finalStats)
            }, { ...mVarStats })

            // simulate attacks for this round
            const playerAttackResult = BattleManager.simulateAttack(finalPlayerStats, finalMonsterStats);
            const monsterAttackResult = BattleManager.simulateAttack(finalMonsterStats, finalPlayerStats);

            // apply attack results to health
            playerHealth -= monsterAttackResult.damage;
            monsterHealth -= playerAttackResult.damage;

            // log fight state for this round
            fightLog.push({
                round: rounds,
                player: {
                    health: playerHealth,
                    stats: finalPlayerStats,
                    attackResult: playerAttackResult
                },
                monster: {
                    health: monsterHealth,
                    stats: finalMonsterStats,
                    attackResult: monsterAttackResult
                }
            });

            if (rounds > 100) {
                break;
            }
        }

        return fightLog;
    }

    public static calcPhysicalAttack(attacker: Stats, defender: Stats) {
        const { str } = attacker;
        const { con } = defender;

        const blocked = Math.ceil( con / 5 );
        const damage = Math.max(str - blocked, 1);
        
        return damage;
    }

    public static calcMagicalAttack(attacker: Stats, defender: Stats) {
        const { int: iAtk } = attacker;
        const { int: iDef } = defender;

        const blocked = Math.ceil(iDef / 3);
        const damage = Math.max(iAtk - blocked, 0);

        return damage;
    }

    public static calcMissed(attacker: Stats, defender: Stats) {
        const { dex: dAtk } = attacker;
        const { dex: dDef } = defender;

        const missedChance = Math.min(Math.max(dDef - dAtk, 1), 10) * 3;
        
        return Math.random() * 100 < missedChance;
    }

    public static simulateAttack(attacker: Stats, defender: Stats) {
        const result: AttackResult = {
            physical: undefined,
            magical: undefined,
            damage: 0,
        }

        if (!BattleManager.calcMissed(attacker, defender)) {
            result.physical = BattleManager.calcPhysicalAttack(attacker, defender);
            result.damage += result.physical;
        }

        if (!BattleManager.calcMissed(attacker, defender)) {
            result.magical = BattleManager.calcMagicalAttack(attacker, defender);
            result.damage += result.magical;
        }

        return result;
    }
}