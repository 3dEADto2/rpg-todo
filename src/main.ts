import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

import { vDrag, vDragContainer } from './directives/dragAndDrop'

import { library } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
        faX,
        faStar as faStarSolid,
        faFloppyDisk,
        faPenToSquare,
        faTrash,
        faCalendar,
        faCircleChevronLeft,
        faCircleChevronRight,
        faHeart,
        faBoltLightning,
        faWandMagicSparkles,
        faHandFist,
        faChevronDown,
        faSpinner,
        faLock,
        faLockOpen,
        faDungeon,
        faAnglesRight,
        faAnglesLeft,
        faPlus,
        faFilter,
        faSquare as faSquareSolid,
        faSquareCheck as faSquareCheckSolid
    } from '@fortawesome/free-solid-svg-icons'
import { faStar, faSquare, faSquareCheck } from '@fortawesome/free-regular-svg-icons'

library.add(
            faX,
            faStarSolid,
            faStar,
            faFloppyDisk,
            faPenToSquare,
            faTrash,
            faCalendar,
            faCircleChevronLeft,
            faCircleChevronRight,
            faHeart,
            faBoltLightning,
            faWandMagicSparkles,
            faHandFist,
            faChevronDown,
            faSpinner,
            faLock,
            faLockOpen,
            faDungeon,
            faAnglesRight,
            faAnglesLeft,
            faPlus,
            faFilter,
            faSquare,
            faSquareSolid,
            faSquareCheck,
            faSquareCheckSolid
        )

const app = createApp(App)

app.component('font-awesome-icon', FontAwesomeIcon);

app.directive('drag', vDrag);
app.directive('drag-container', vDragContainer);

app.use(createPinia())
app.use(router)

app.mount('#app')
