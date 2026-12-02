
export class CollisionSystem {
    constructor(obstacles, boundary = 58, radius = 0.35) {
        this.obstacles = obstacles;
        this.boundary = boundary;
        this.radius = radius;
    }

    isInsideBounds(x, z) {
        return (
            Math.abs(x) <= this.boundary &&
            Math.abs(z) <= this.boundary
        );
    }

    collidesWithObstacle(x, z) {
        return this.obstacles.some(obstacle => {
            const dx = x - obstacle.x;
            const dz = z - obstacle.z;

            const distance = Math.hypot(dx, dz);
            const minimumDistance = this.radius + obstacle.radius;

            return distance < minimumDistance;
        });
    }

    isBlocked(x, z) {
        return (
            !this.isInsideBounds(x, z) ||
            this.collidesWithObstacle(x, z)
        );
    }
}
