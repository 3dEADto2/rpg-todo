import Utils from './../utils/utils';

export interface Toast {
    id: string;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    duration?: number;
}

export class ToastManager {
    private queue: Toast[] = [];
    private toastActive = false;

    private toastUpdateCallbacks = new Map<string, ((toast: Toast | undefined) => void)>();

    constructor() {}

    private processQueue() {
        if (this.toastActive || !this.queue.length) return;
        this.toastActive = true;

        const toast = this.queue.shift();
        if (!toast) {
            this.toastActive = false;
            return;
        }

        this.toastUpdateCallbacks.forEach((callback) => callback(toast));

        setTimeout(() => {
            this.toastUpdateCallbacks.forEach((callback) => callback(undefined));
            this.toastActive = false;

            setTimeout(() => this.processQueue(), 0);
        }, toast.duration ?? 1000)

    }

    public addToast(toast: Toast) {
        this.queue.push(toast);

        this.processQueue();
    }

    public onToastUpdate(callback: (toast: Toast | undefined) => void) {
        const toastId = Utils.generateId();
        this.toastUpdateCallbacks.set(toastId, callback);
        return toastId;
    }

    public removeToastUpdate(toastId: string) {
        this.toastUpdateCallbacks.delete(toastId);
    }
}