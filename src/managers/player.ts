import { type Player, type PlayerClass, type Stats } from './../types'
import { Database } from './../managers/database';
import Utils from './../utils/utils';

interface UpdateData {
    success: boolean;
    type: 'load' | 'update' | 'new' | 'delete'
    player: Player | null
}

export default class PlayerEntity {
    private player: Player | null = null;
    private xpGoal = 0;
    private needsUpdate = false;
    private updating = false;
    private updateCallbacks = new Map<string, (data: UpdateData) => void>();

    constructor(private db: Database) {}

    public async newPlayer(player: Player) {
        if (!player.name.trim()) {
            this.updateCallbacks.forEach((cb) => cb({ success: false, type: 'new', player: player }));
            return false;
        }

        const saveResponse = await this.db.addPlayer([player]);

        if (!saveResponse || !saveResponse.length) {
            this.updateCallbacks.forEach((cb) => cb({ success: false, type: 'new', player: player }));
            return false;
        }

        const getResponse = await this.db.getPlayer(saveResponse[0]);

        if (!getResponse || !getResponse.length) {
            this.updateCallbacks.forEach((cb) => cb({ success: false, type: 'new', player: player }));
            return false;
        }

        this.player = getResponse[0]!;
        this.updateCallbacks.forEach((cb) => cb({ success: true, type: 'new', player: this.player }));
        return true;
    }

    public async deletePlayer() {
        if (!this.player) return false;

        const response = await this.db.deletePlayer(this.player.id);

        if (!response) {
            this.updateCallbacks.forEach((cb) => cb({ success: false, type: 'delete', player: this.player }));
            return false;
        }

        this.player = null;
        this.updateCallbacks.forEach((cb) => cb({ success: true, type: 'delete', player: this.player }));
        return true;
    }

    public async loadPlayer(id?: string) {
        const playerData = await this.db.getPlayer(id);
        if (!playerData || !playerData.length) {
            this.player = null;
            this.xpGoal = 0;

            this.updateCallbacks.forEach((cb) => cb({ success: false, type: 'load', player: this.player }))
            return false;
        }

        this.player = playerData[0]!;
        this.xpGoal = this.calculateXpGoal(this.player.level);

        this.updateCallbacks.forEach((cb) => cb({ success: true, type: 'load', player: this.player }))

        return true;
    }

    private async updatePlayer() {
        if (!this.player) return;
        if (this.updating) {
            this.needsUpdate = true;
            return;
        }
        this.needsUpdate = false;
        this.updating = true;

        const saveResponse = await this.db.addPlayer([this.player]);
        const getResponse = await this.db.getPlayer(this.player.id);

        if (!saveResponse || !getResponse || !getResponse.length) {
            this.player = null;
            this.updateCallbacks.forEach((cb) => cb({ success: false, type: 'update', player: this.player }))
        } else {
            this.player = getResponse[0]!;
            this.updateCallbacks.forEach((cb) => cb({ success: true, type: 'update', player: this.player }));
        }

        this.updating = false;
        if (this.needsUpdate) {
            this.updatePlayer();
        }
    }

    private calculateXpGoal(level: number) {
        const base = 100;
        let result = 0;
        for (let i = 0; i < level; i++) {
            result += base + result * 0.05;
        }

        return Math.floor(result);
    }

    private calculateLevel(experience: number) {
        let level = 1;
        let xp = experience;
        let goal = 100;
        while (xp >= goal) {
            level++;
            xp -= goal;
            goal = Math.floor(100 + goal * 0.05);
        }
        return level;
    }

    public get id() {
        return this.player?.id ?? '';
    }

    public get name() {
        return this.player?.name ?? 'unknown';
    }

    public set name(value: string) {
        if (!this.player) return;
        this.player.name = value;

        this.updatePlayer();
    }

    public get stats() {
        return this.player?.stats ?? { str: -1, dex: -1, int: -1, con: -1 } as Stats;
    }

    public set stats(value: Stats) {
        if (!this.player) return;
        this.player.stats = value;

        this.updatePlayer();
    }

    public get itemIds() {
        return this.player?.itemIds ?? [];
    }

    public set itemIds(value: string[]) {
        if (!this.player) return;
        this.player.itemIds = value;

        this.updatePlayer();
    }

    public get level() {
        return this.player?.level ?? -1;
    }

    public set level(value: number) {
        if (!this.player) return;
        this.player.level = Math.max(1, Math.floor(value));
        this.player.experience = this.calculateXpGoal(this.player.level - 1);
        this.xpGoal = this.calculateXpGoal(this.player.level);

        this.updatePlayer();
    }

    public get experience() {
        return this.player?.experience ?? -1;
    }

    public set experience(value: number) {
        if (!this.player) return;
        this.player.experience = Math.max(0, Math.floor(value));
        this.player.level = this.calculateLevel(this.player.experience);
        this.xpGoal = this.calculateXpGoal(this.player.level);

        this.updatePlayer();
    }

    public get class(): PlayerClass | 'unknown' {
        return this.player?.class ?? 'unknown';
    }

    public set class(value: PlayerClass) {
        if (!this.player) return;
        this.player.class = value;

        this.updatePlayer();
    }

    public get canEnterDungeon() {
        return this.player?.canEnterDungeon ?? false;
    }

    public set canEnterDungeon(value: boolean) {
        if (!this.player) return;
        this.player.canEnterDungeon = value;

        this.updatePlayer();
    }

    public get rawData(): Player {
        return JSON.parse(JSON.stringify(this.player));
    }

    public set rawData(value: Player) {
        if (!this.player || this.player.id !== value.id) return;
        this.player = value;

        this.updatePlayer();
    }

    public onUpdate(callback: (data: UpdateData) => void) {
        const id = Utils.generateId();
        this.updateCallbacks.set(id, callback);

        return id;
    }

    public get nextLevelUpAt() {
        return this.xpGoal;
    }

    public removeOnUpdate(id: string) {
        this.updateCallbacks.delete(id);
    }
}