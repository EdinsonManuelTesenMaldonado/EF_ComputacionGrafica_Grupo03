
export class MovementSystem {
    constructor(robot, keyboard, collisionSystem) {
        this.robot = robot;
        this.keyboard = keyboard;
        this.collisionSystem = collisionSystem;
        this.lastAnimation = null;
    }

    update(delta) {
        if (!this.robot.loaded || !this.robot.object) return;

        let directionX = this.keyboard.horizontal;
        let directionZ = this.keyboard.vertical;

        const moving = directionX !== 0 || directionZ !== 0;
        const running = this.keyboard.running;

        if (!moving) {
            this.changeAnimation('idle');
            return;
        }

        const length = Math.hypot(directionX, directionZ);

        directionX /= length;
        directionZ /= length;

        const speed = running
            ? this.robot.runSpeed
            : this.robot.speed;

        const moveX = directionX * speed * delta;
        const moveZ = directionZ * speed * delta;

        const position = this.robot.position;

        const nextX = position.x + moveX;
        const nextZ = position.z + moveZ;

        if (!this.collisionSystem.isBlocked(nextX, nextZ)) {
            position.x = nextX;
            position.z = nextZ;
        } else {
            if (!this.collisionSystem.isBlocked(nextX, position.z)) {
                position.x = nextX;
            }

            if (!this.collisionSystem.isBlocked(position.x, nextZ)) {
                position.z = nextZ;
            }
        }

        this.robot.object.rotation.y = Math.atan2(
            directionX,
            directionZ
        );

        this.changeAnimation(running ? 'running' : 'walking');
    }

    changeAnimation(name) {
        if (this.lastAnimation === name) return;

        this.robot.playAnimation(name);
        this.lastAnimation = name;
    }
}
