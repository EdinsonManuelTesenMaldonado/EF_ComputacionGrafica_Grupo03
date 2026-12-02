
export class Keyboard {
    constructor() {
        this.keys = {};

        window.addEventListener('keydown', (event) => {
            this.keys[event.key.toLowerCase()] = true;
        });

        window.addEventListener('keyup', (event) => {
            this.keys[event.key.toLowerCase()] = false;
        });

        window.addEventListener('blur', () => {
            this.keys = {};
        });
    }

    get horizontal() {
        return (
            Number(this.keys['d'] || this.keys['arrowright']) -
            Number(this.keys['a'] || this.keys['arrowleft'])
        );
    }

    get vertical() {
        return (
            Number(this.keys['s'] || this.keys['arrowdown']) -
            Number(this.keys['w'] || this.keys['arrowup'])
        );
    }

    get running() {
        return Boolean(this.keys['shift']);
    }
}
