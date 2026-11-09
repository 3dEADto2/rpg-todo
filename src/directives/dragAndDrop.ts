import type { VNode } from 'vue';

export const vDrag = {
    mounted: (el: HTMLElement, binding: any) => {
        el.dataset.draggable = 'true';
    }
}

const controllers = new WeakMap<HTMLElement, AbortController>();
export const vDragContainer = {
    mounted: (containerEl: HTMLElement, binding: any) => {
        const onUpdate = typeof binding?.value === 'function' ? binding.value : null;

        let activeDragEl: HTMLElement | null = null;
        let activeDragClone: HTMLElement | null = null;
        let activeDragHover: HTMLElement | null = null;
        let activeDragTarget: HTMLElement | null = null;

        const controller = new AbortController();
        const options = { signal: controller.signal };

        const draggableElements = Array.from(containerEl.querySelectorAll('[data-draggable="true"]'))
                                    .filter((el) => el instanceof HTMLElement);
        
        draggableElements.forEach((dragEl, index) => {
            dragEl.dataset['drag.index'] = index.toString();

            dragEl.addEventListener('mousedown', (event) => {
                document.body.style.userSelect = 'none';

                const dragRect = dragEl.getBoundingClientRect();

                const hover = document.createElement('div');
                document.body.appendChild(hover);
                hover.style.pointerEvents = 'none';
                hover.dataset['drag.hover'] = 'true';
                hover.style.position = 'absolute';
                hover.style.left = `${dragRect.left}px`;
                hover.style.top = `${dragRect.top}px`;
                hover.style.width = `${dragRect.width}px`;
                hover.style.height = `${dragRect.height}px`;
                hover.style.zIndex = '999';
                hover.classList.add('border-2', 'border-gray-300', 'border-dashed');

                const clone = dragEl.cloneNode(true) as HTMLElement;
                document.body.appendChild(clone);
                clone.style.pointerEvents = 'none';
                clone.style.position = 'absolute';
                clone.style.opacity = '0.75';
                clone.style.left = `${dragRect.left}px`;
                clone.style.top = `${dragRect.top}px`;
                clone.style.width = `${dragRect.width}px`;
                clone.style.height = `${dragRect.height}px`;
                clone.style.zIndex = '1000';

                dragEl.style.opacity = '0';

                activeDragEl = dragEl;
                activeDragClone = clone;
                activeDragHover = hover;
            })

            dragEl.addEventListener('mouseenter', (event) => {
                if (!activeDragClone || !activeDragHover) return;

                activeDragTarget = dragEl;

                const dragRect = dragEl.getBoundingClientRect();
                activeDragHover.style.left = `${dragRect.left}px`;
                activeDragHover.style.top = `${dragRect.top}px`;
                activeDragHover.style.width = `${dragRect.width}px`;
                activeDragHover.style.height = `${dragRect.height}px`;

                dragEl.style.opacity = '0';
            });

            dragEl.addEventListener('mouseleave', (event) => {
                if (!activeDragClone || !activeDragHover || dragEl === activeDragEl) return;

                dragEl.style.opacity = '1';

                if (activeDragTarget !== dragEl) return;
                activeDragTarget = null;
            });
        })

        window.addEventListener('mousemove', (event) => {
            if (!activeDragClone) return;

            const windowHeight = window.innerHeight;
            const windowWidth = window.innerWidth;

            const dragRect = activeDragClone.getBoundingClientRect();
            let newLeft = event.clientX - dragRect.width / 2;
            let newTop = event.clientY - dragRect.height / 2;

            newLeft = Math.max(0, Math.min(newLeft, windowWidth - dragRect.width));
            newTop = Math.max(0, Math.min(newTop, windowHeight - dragRect.height));

            activeDragClone.style.left = `${newLeft}px`;
            activeDragClone.style.top = `${newTop}px`;
        }, options)

        window.addEventListener('mouseup', (event) => {
            document.body.style.userSelect = '';

            if (activeDragTarget && activeDragEl) {
                const sourceIndex = Number(activeDragEl.dataset['drag.index']);
                const targetIndex = Number(activeDragTarget.dataset['drag.index']);

                try {
                    if (onUpdate && !isNaN(targetIndex) && !isNaN(sourceIndex)) {
                        onUpdate({ sourceIndex, targetIndex });
                    }
                } catch (e) {
                    console.error('DragContainer function needs parameter of "{ sourceIndex: number, targetIndex: number }"');
                }

                activeDragTarget.style.opacity = '1';
                activeDragTarget = null;
            }
            if (activeDragEl) {
                activeDragEl.style.opacity = '1';
                activeDragEl = null;
            }
            if (activeDragClone) {
                document.body.removeChild(activeDragClone);
                activeDragClone = null;
            }
            if (activeDragHover) {
                document.body.removeChild(activeDragHover);
                activeDragHover = null;
            }
        }, options)

        window.addEventListener('dragstart', (event) => {
            event.preventDefault();
            const element = event.target;

            if (!(element instanceof HTMLElement) || (element.dataset.draggable !== 'true' && element.dataset['drag.hover'] !== 'true')) return;

            event.preventDefault();
        }, options)
    },
    unmounted: (containerEl: HTMLElement) => {
        const controller = controllers.get(containerEl);
        if (controller) {
            controller.abort();
            controllers.delete(containerEl);
        }
    }
}