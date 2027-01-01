let ROCKET;
let SCALING;

let SCREEN_WIDTH_SI = 100;
let SCREEN_HEIGHT_SI = 100;

let GRAVITATIONAL_ACCELERATION_SI = 9.81;

let ROCKET_WIDTH_SI = 0.6;
let ROCKET_HEIGHT_SI = 2;
let ROCKET_MASS_SI = 1000;

let BOOSTER_FORCE_SI = -30000;
let INITIAL_PROPELLANT_MASS_SI = 900;
let PROPELLANT_CONSUMPTION_RATE_SI = 8;

let ROCKET_DRAG_COEFFICIENT = 0.3;
let AIR_DENSITY_SEA_LEVEL_SI = 1.225;
let SCALE_HEIGHT_SI = 8500;  // The height where air density drops by 63%.

let RESTORING_TORQUE_CONSTANT = 11;

let ROCKET_IMAGE;
let ROCKET_WIDTH;
let ROCKET_HEIGHT;

class Scaling {
    constructor () {
        this.pixelsPerMetreX = width / SCREEN_WIDTH_SI;
        this.pixelsPerMetreY = height / SCREEN_HEIGHT_SI;
    }
}

class PropellantTank {
    constructor (initial_mass_si) {
        this.mass_si = initial_mass_si;

        this.mass_of_propellant_left_si = this.mass_si;
    }

    hasPropellant (mass_si) {
        if(this.mass_of_propellant_left_si >= mass_si) {
            return true;
        } else {
            return false;
        }
    }

    isEmpty() {
        if(this.mass_of_propellant_left_si <= 0) {
            return true;
        } else {
            return false;
        }
    }

    consumePropellant (mass_si) {
        this.mass_of_propellant_left_si -= mass_si;

        if(this.mass_of_propellant_left_si <= 0) {
            this.mass_of_propellant_left_si = 0;
        }
    }

    draw () {
        text(`Propellant Left: ${this.mass_of_propellant_left_si.toFixed(2)} kg`, 10, 20);
    }
}

class Rocket {
    constructor (x, y, image) {
        this.x = x;
        this.y = y;
        this.velocity_x_si = 0;
        this.velocity_y_si = 0;
        this.force_x_si = 0;
        this.force_y_si = 0;
        this.angle_radians = 0;  // Angle of the rocket: Positive is anticlockwise.
        this.angular_velocity_si = 0;
        this.torque_si = 0;

        angleMode(RADIANS);

        this.booster_on = false;
        this.propellantTank = new PropellantTank(INITIAL_PROPELLANT_MASS_SI);
        this.mass_si = ROCKET_MASS_SI + this.propellantTank.mass_si;

        // Multiply this with velocity^2 * density of air to get the drag force.
        this.drag_multiplier = 0.5 * ROCKET_DRAG_COEFFICIENT *
                               Math.PI * Math.pow(ROCKET_WIDTH_SI / 2, 2);

        this.setMomentOfInertia();

        this.image = image;
    }

    setMomentOfInertia() {
        this.moment_of_inertia_si = (1 / 12) * this.mass_si * (3 * Math.pow(ROCKET_WIDTH_SI / 2, 2) + Math.pow(ROCKET_HEIGHT_SI, 2));
    }

    draw() {
        let frameTime = deltaTime / 1000;

        if(keyIsDown(UP_ARROW)) {
            if(!this.propellantTank.isEmpty()) {
                this.booster_on = true;
            }
        } else {
            this.booster_on = false;
        }

        if(keyIsDown(LEFT_ARROW)) {
            this.angle_radians += 0.05;
        }
        if(keyIsDown(RIGHT_ARROW)) {
            this.angle_radians -= 0.05;
        }

        if(this.propellantTank.isEmpty()) {
            this.booster_on = false;
        }

        this.setMomentOfInertia();

        // We take the torque due to drag as a restoring torque.
        this.torque_si = -RESTORING_TORQUE_CONSTANT * this.angle_radians;

        this.angular_velocity_si += (this.torque_si / this.moment_of_inertia_si) * frameTime;
        this.angle_radians += this.angular_velocity_si * frameTime;

        if(!this.collided_with_ground()) {
            this.force_y_si = this.mass_si * GRAVITATIONAL_ACCELERATION_SI;
            this.force_x_si = 0;

            if(this.booster_on) {
                this.force_y_si += this.boosterForceY();
                this.force_x_si += this.boosterForceX();
            }

            this.force_y_si += this.calculateDragForce();
        } else {
            if(this.velocity_y_si > 0) {
                console.log("Rocket has collided with the ground. Velocity: " + this.velocity_y_si.toFixed(2) + " m/s");
            }

            this.velocity_y_si = 0;
            this.velocity_x_si = 0;
            this.force_x_si = 0;
            this.force_y_si = 0;
            this.angle_radians = 0;
            this.angular_velocity_si = 0;
            this.torque_si = 0;
            
            if(this.booster_on) {
                this.force_y_si = this.boosterForceY();
                this.force_x_si = this.boosterForceX();
            }

            this.y = height - ROCKET_HEIGHT/2;
        }

        if(this.booster_on) {
            this.propellantTank.consumePropellant(PROPELLANT_CONSUMPTION_RATE_SI * frameTime);
            this.mass_si = ROCKET_MASS_SI + this.propellantTank.mass_of_propellant_left_si;
        }

        this.velocity_x_si += (this.force_x_si / this.mass_si) * frameTime;
        this.velocity_y_si += (this.force_y_si / this.mass_si) * frameTime;

        this.x += this.velocity_x_si * SCALING.pixelsPerMetreX * frameTime;
        this.y += this.velocity_y_si * SCALING.pixelsPerMetreY * frameTime;

        imageMode(CENTER);

        push();
        translate(this.x, this.y);
        rotate(-this.angle_radians);
        image(this.image, 0, 0, ROCKET_WIDTH, ROCKET_HEIGHT);
        pop();

        this.displayMass();
        this.displayAltitude();
        this.displayVelocity();
        this.displayDragForce();
    }

    boosterForceX() {
        return BOOSTER_FORCE_SI * Math.sin(this.angle_radians);
    }

    boosterForceY() {
        return BOOSTER_FORCE_SI * Math.cos(this.angle_radians);
    }

    collided_with_ground() {
        if(this.y + ROCKET_HEIGHT/2 >= height) {
            return true;
        } else {
            return false;
        }
    }

    getAltitude() {
        return (-this.y - ROCKET_HEIGHT/2 + height)/SCALING.pixelsPerMetreY;
    }

    calculateDragForce() {
        let airDensity = AIR_DENSITY_SEA_LEVEL_SI * Math.E ** (-this.getAltitude() / SCALE_HEIGHT_SI);
        // Math.abs ensures that the drag force is in the correct direction always - be it an ascending or falling rocket.
        return this.drag_multiplier * this.velocity_y_si * -Math.abs(this.velocity_y_si) * airDensity;
    }

    drawPropellantTank() {
        this.propellantTank.draw();
    }

    displayMass() {
        text(`(Rocket + Propellant) Mass: ${this.mass_si.toFixed(2)} kg`, 10, 40);
    }

    displayAltitude() {
        text(`Altitude: ${this.getAltitude().toFixed(2)} m`, 10, 60);
    }

    displayVelocity() {
        text(`Velocity: ${this.velocity_y_si.toFixed(2)} m/s`, 10, 80);
    }

    displayDragForce() {
        text(`Drag Force: ${this.calculateDragForce().toFixed(2)} N`, 10, 100);
    }
}

function preload() {
    ROCKET_IMAGE = loadImage('/rocket.png');
}

// Runs once when the sketch starts
function setup() {
    createCanvas(600, 600);

    SCALING = new Scaling();
    ROCKET_WIDTH = ROCKET_WIDTH_SI * SCALING.pixelsPerMetreX;
    ROCKET_HEIGHT = ROCKET_HEIGHT_SI * SCALING.pixelsPerMetreY;

    ROCKET = new Rocket(width / 2, height - (ROCKET_HEIGHT/2), ROCKET_IMAGE);
}

// Runs continuously in a loop
function draw() {
    background(240);

    ROCKET.draw();
    ROCKET.drawPropellantTank();
}
