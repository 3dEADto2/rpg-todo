export interface Stats {
    str: number;
    dex: number;
    int: number;
    con: number;
}

export type PlayerClass = 'warrior' | 'mage' | 'tank';

export interface Entity {
    id: string;
    name: string;
    stats: Stats;
    itemIds?: string[];
}

export interface Player extends Entity {
    level: number;
    experience: number;
    class: PlayerClass;
    canEnterDungeon: boolean;
}

export interface Monster extends Entity {}

export interface ItemBuff {
    apply: (stats: Stats) => Stats;
    title: string;
    description: string;
}

export interface Item {
    id: string;
    type: 'weapon' | 'shield' | 'armor' | 'accessory';
    name: string;
    description: string;
    stats: Stats;
    buffs?: ItemBuff[]
}

export enum TaskDifficulty {
    EASY = 0,
    NORMAL = 1,
    MEDIUM = 2,
    HARD = 3,
    VERY_HARD = 4,
}
export interface Task {
    id: string;
    title: string;
    text: string;
    status: boolean;
    difficulty: TaskDifficulty;
    dueDate: Date;
}

export interface DungeonReward {
    type: 'item' | 'gold';
    dropChance: number;
}

export interface DungeonRewardItem extends DungeonReward {
    type: 'item';
    itemId: string;
}

export interface DungeonRewardGold extends DungeonReward {
    type: 'gold';
    amount: number;
}

export interface Dungeon {
    id: string;
    title: string;
    description: string;
    difficulty: TaskDifficulty;
    statRequirement: number;
    rewards: (DungeonReward | DungeonRewardItem | DungeonRewardGold)[];
    monsters: { monsterId: string, lvl: number, quantity: number }[];
}