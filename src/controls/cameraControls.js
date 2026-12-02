
export class CollisionSystem {
    constructor(obstacles, boundary = 16, radius = 1.8) {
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
        return this.obstacles.some((obstacle) => {
            const dx = x - obstacle.x;
            const dz = z - obstacle.z;

            const distance = Math.sqrt(dx * dx + dz * dz);

            return distance < this.radius + obstacle.radius;
        });
    }

    isBlocked(x, z) {
        return (
            !this.isInsideBounds(x, z) ||
            this.collidesWithObstacle(x, z)
        );
    }
}
