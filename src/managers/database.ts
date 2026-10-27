import Utils from './../utils/utils';
import { type Task, type Player, type Inventory } from './../types';

export enum StoreKeys {
    TASK = 'tasks',
    PLAYER = 'player',
    INVENTORY = 'inventories',
    DUNGEON = 'dungeons'
}

export class Database {
    private DB: IDBDatabase | null = null;
    private DBReady: Promise<boolean> = this.initDB();

    constructor() {}

    public get ready() {
        return this.DBReady;
    }

    private initDB() {
        return new Promise<boolean>((resolve) => {
            const request = indexedDB.open('RPG-ToDo', 1);

            request.onupgradeneeded = (event) => {
                if (!request.result.objectStoreNames.contains('tasks')) {
                    request.result.createObjectStore(StoreKeys.TASK, { keyPath: 'id' });
                    request.result.createObjectStore(StoreKeys.PLAYER, { keyPath: 'id'});
                    request.result.createObjectStore(StoreKeys.INVENTORY, { keyPath: 'id' });
                    request.result.createObjectStore(StoreKeys.DUNGEON, { keyPath: 'id' });
                }
            }

            request.onsuccess = (event) => {
                this.DB = request.result;
                resolve(true);
            }

            request.onerror = (event) => {
                console.error('Error opening database:', event);
                resolve(false);
            }
        });
    }

    public getTasks(id?: string) {
        return new Promise<Task[] | undefined>((resolve) => {
            if (!this.DB) {
                console.info('Database not initialized');
                resolve(undefined);
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.TASK, 'readonly');
            const store = transaction.objectStore(StoreKeys.TASK);
            let request: IDBRequest;

            if (id) {
                request = store.get(id);
            } else {
                request = store.getAll();
            }

            request.onsuccess = () => {
                const result = request.result;
                resolve(Array.isArray(result) ? result : [result]);
            }
            request.onerror = (event) => {
                console.error('Error getting task:', event);
                resolve(undefined);
            }
        });
    }

    public addTasks(task: Task[]) {
        return new Promise<boolean>((resolve) => {
            if (!this.DB) {
                resolve(false);
                console.info('Database not initialized');
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.TASK, 'readwrite');
            const store = transaction.objectStore(StoreKeys.TASK);

            for (const t of task) {
                if (t.id === '') {
                    t.id = Utils.generateId();
                }
                store.put(t);
            }

            transaction.oncomplete = () => {
                resolve(true);
            }
            transaction.onerror = (event) => {
                console.error('Error adding tasks:', event);
                resolve(false);
            }
            transaction.onabort = (event) => {
                console.error('Transaction aborted:', event);
                resolve(false);
            }
        });
    }

    public deleteTask(id: string) {
        return new Promise<boolean>((resolve) => {
            if (!this.DB) {
                console.info('Database not initialized');
                resolve(false);
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.TASK, 'readwrite');
            const store = transaction.objectStore(StoreKeys.TASK);
            store.delete(id);

            transaction.oncomplete = () => {
                resolve(true);
            }
            transaction.onerror = (event) => {
                console.error('Error deleting task:', event);
                resolve(false);
            }
            transaction.onabort = (event) => {
                console.error('Transaction aborted:', event);
                resolve(false);
            }
        });
    }

    public getPlayer(id?: string) {
        return new Promise<Player[] | undefined>((resolve) => {
            if (!this.DB) {
                console.info('Database not initialized');
                resolve(undefined);
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.PLAYER, 'readonly');
            const store = transaction.objectStore(StoreKeys.PLAYER);
            let request: IDBRequest;

            if (id) {
                request = store.get(id);
            } else {
                request = store.getAll();
            }

            request.onsuccess = () => {
                const result = request.result;
                resolve(Array.isArray(result) ? result : [result]);
            }
            request.onerror = (event) => {
                console.error('Error getting player:', event);
                resolve(undefined);
            }
        });
    }

    public addPlayer(player: Player[]) {
        return new Promise<boolean>((resolve) => {
            if (!this.DB) {
                resolve(false);
                console.info('Database not initialized');
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.PLAYER, 'readwrite');
            const store = transaction.objectStore(StoreKeys.PLAYER);

            for (const p of player) {
                if (p.id === '') {
                    p.id = Utils.generateId();
                }
                store.put(p);
            }

            transaction.oncomplete = () => {
                resolve(true);
            }
            transaction.onerror = (event) => {
                console.error('Error adding player:', event);
                resolve(false);
            }
            transaction.onabort = (event) => {
                console.error('Transaction aborted:', event);
                resolve(false);
            }
        });
    }

    public deletePlayer(id: string) {
        return new Promise<boolean>((resolve) => {
            if (!this.DB) {
                console.info('Database not initialized');
                resolve(false);
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.PLAYER, 'readwrite');
            const store = transaction.objectStore(StoreKeys.PLAYER);
            store.delete(id);

            transaction.oncomplete = () => {
                resolve(true);
            }
            transaction.onerror = (event) => {
                console.error('Error deleting player:', event);
                resolve(false);
            }
            transaction.onabort = (event) => {
                console.error('Transaction aborted:', event);
                resolve(false);
            }
        });
    }

    public getInventories(id?: string) {
        return new Promise<Inventory[] | undefined>((resolve) => {
            if (!this.DB) {
                console.info('Database not initialized');
                resolve(undefined);
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.INVENTORY, 'readonly');
            const store = transaction.objectStore(StoreKeys.INVENTORY);
            let request: IDBRequest;

            if (id) {
                request = store.get(id);
            } else {
                request = store.getAll();
            }

            request.onsuccess = () => {
                const result = request.result;
                resolve(Array.isArray(result) ? result : [result]);
            }
            request.onerror = (event) => {
                console.error('Error getting inventory:', event);
                resolve(undefined);
            }
        });
    }

    public addInventories(inventories: Inventory[]) {
        return new Promise<boolean>((resolve) => {
            if (!this.DB) {
                resolve(false);
                console.info('Database not initialized');
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.INVENTORY, 'readwrite');
            const store = transaction.objectStore(StoreKeys.INVENTORY);

            for (const i of inventories) {
                if (i.id === '') {
                    i.id = Utils.generateId();
                }
                store.put(i);
            }

            transaction.oncomplete = () => {
                resolve(true);
            }
            transaction.onerror = (event) => {
                console.error('Error adding inventories:', event);
                resolve(false);
            }
            transaction.onabort = (event) => {
                console.error('Transaction aborted:', event);
                resolve(false);
            }
        });
    }

    public deleteInventory(id: string) {
        return new Promise<boolean>((resolve) => {
            if (!this.DB) {
                console.info('Database not initialized');
                resolve(false);
                return;
            }

            const transaction = this.DB.transaction(StoreKeys.INVENTORY, 'readwrite');
            const store = transaction.objectStore(StoreKeys.INVENTORY);
            store.delete(id);

            transaction.oncomplete = () => {
                resolve(true);
            }
            transaction.onerror = (event) => {
                console.error('Error deleting inventory:', event);
                resolve(false);
            }
            transaction.onabort = (event) => {
                console.error('Transaction aborted:', event);
                resolve(false);
            }
        });
    }
}