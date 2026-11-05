import { type Item, type Dungeon, TaskDifficulty, type Monster } from './../types';

export class Storage {
    public static items: Item[] = [
        {
            id: 'wooden_sword',
            type: 'weapon',
            name: 'Wooden Sword',
            description: 'A basic wooden sword.',
            stats: {
                str: 3,
                dex: 0,
                int: 0,
                con: 0
            }
        },
        {
            id: 'stone_sword',
            type: 'weapon',
            name: 'Stone Sword',
            description: 'A basic stone sword.',
            stats: {
                str: 5,
                dex: 0,
                int: 0,
                con: 0
            }
        },
        {
            id: 'golden_sword',
            type: 'weapon',
            name: 'Golden Sword',
            description: 'A golden sword with special powers!',
            stats: {
                str: 5,
                dex: 0,
                int: 0,
                con: 0
            },
            buffs: [
                {
                    title: 'Golden Luck',
                    description: 'Adds a +3 str bonus with 25% chance.',
                    apply: (stats) => {
                        if (Math.random() < 0.25) {
                            stats.str += 3;
                        }
                        return stats;
                    }
                }
            ]
        }
    ]

    public static dungeons: Dungeon[] = [
        {
            id: 'dungeon_1',
            title: 'Muddy Cave',
            description: 'A small muddy cave.',
            difficulty: TaskDifficulty.EASY,
            statRequirement: 11,
            rewards: [
                {
                    type: 'item',
                    dropChance: 0.5,
                    itemId: 'wooden_sword'
                },
                {
                    type: 'gold',
                    dropChance: 1,
                    amount: 10
                }
            ],
            monsters: [
                {
                    monsterId: 'worm_easy',
                    lvl: 1,
                    quantity: 3
                },
                {
                    monsterId: 'slime_easy',
                    lvl: 1,
                    quantity: 1
                }
            ]
        },
        {
            id: 'dungeon_2',
            title: 'Dark Forest',
            description: 'A dense and dark forest.',
            difficulty: TaskDifficulty.MEDIUM,
            statRequirement: 12,
            rewards: [
                {
                    type: 'item',
                    dropChance: 1,
                    itemId: 'wooden_sword'
                },
                {
                    type: 'gold',
                    dropChance: 1,
                    amount: 30
                }
            ],
            monsters: [
                {
                    monsterId: 'worm_easy',
                    lvl: 2,
                    quantity: 2
                },
                {
                    monsterId: 'slime_easy',
                    lvl: 2,
                    quantity: 3
                }
            ]
        },
        {
            id: 'dungeon_3',
            title: 'Canyon',
            description: 'A deep and dark canyon.',
            difficulty: TaskDifficulty.MEDIUM,
            statRequirement: 17,
            rewards: [
                {
                    type: 'item',
                    dropChance: 0.25,
                    itemId: 'golden_sword'
                },
                {
                    type: 'gold',
                    dropChance: 1,
                    amount: 50
                },
                {
                    type: 'gold',
                    dropChance: 0.5,
                    amount: 20
                }
            ],
            monsters: [
                {
                    monsterId: 'slime_easy',
                    lvl: 4,
                    quantity: 10,
                },
                {
                    monsterId: 'knight_medium',
                    lvl: 2,
                    quantity: 1
                }
            ]
        }
    ]
    
    public static monsters: Monster[] = [
            {
                id: 'worm_easy',
                name: 'Worm',
                stats: {
                    con: 1,
                    dex: 0,
                    str: 1,
                    int: 0
                },
            },
            {
                id: 'slime_easy',
                name: 'Slime',
                stats: {
                    con: 2,
                    dex: 1,
                    str: 0,
                    int: 0
                }
            },
            {
                id: 'knight_medium',
                name: 'Lucky Knight',
                stats: {
                    con: 3,
                    dex: 1,
                    str: 5,
                    int: 0
                },
                itemIds: ['golden_sword']
            }
    ]
}