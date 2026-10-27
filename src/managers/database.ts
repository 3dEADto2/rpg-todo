import Utils from './../utils/utils';

export interface Task {
    id: string;
    title: string;
    text: string;
    status: boolean;
}

export class Database {
    private DB: IDBDatabase | null = null;

    constructor() {
        this.initTasks();
    }

    initTasks() {
        const request = indexedDB.open('RPG-ToDo', 1);

        request.onupgradeneeded = (event) => {
            if (!request.result.objectStoreNames.contains('tasks')) {
                request.result.createObjectStore('tasks', { keyPath: 'id' });
                request.result.createObjectStore('player', { keyPath: 'id'});
                request.result.createObjectStore('inventory', { keyPath: 'id' });
                request.result.createObjectStore('dungeons', { keyPath: 'id' });
            }
        }

        request.onsuccess = (event) => {
            this.DB = request.result;
        }
        request.onerror = (event) => {
            console.error('Error opening database:', event);
        }
    }

    addTask(task: Task) {
        if (!this.DB) return;
        task.id = Utils.generateId();

        const transaction = this.DB.transaction('tasks', 'readwrite');
        const store = transaction.objectStore('tasks');
        store.add(task);

        transaction.oncomplete = () => {
            console.log('Task added successfully', task);
        }
        transaction.onerror = (event) => {
            console.error('Error adding task:', event);
        }
    }
}