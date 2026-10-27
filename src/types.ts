export interface Stats {
    str: number;
    dex: number;
    int: number;
    con: number;
}

export interface Player {
    id: string;
    username: string;
    level: number;
    experience: number;
    stats: Stats;
}

export interface Item {
    id: string;
    type: 'weapon' | 'shield' | 'armor' | 'accessory';
    name: string;
    description: string;
    stats: Stats;
}

export interface Task {
    id: string;
    title: string;
    text: string;
    status: boolean;
}

export interface Inventory {
    id: string;
    itemIds: string[];
}