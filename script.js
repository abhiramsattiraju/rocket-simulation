let ROCKET;
let SCALING;

let SCREEN_WIDTH_SI = 100;
let SCREEN_HEIGHT_SI = 100;

let GRAVITATIONAL_ACCELERATION_SI = 9.81;

let ROCKET_WIDTH_SI = 10;
let ROCKET_HEIGHT_SI = 30;
let ROCKET_MASS_SI = 1000;

let BOOSTER_FORCE_SI = -10000;
let PROPELLANT_TANK_CAPACITY_SI = 2000;
let INITIAL_PROPELLANT_MASS_SI = 500;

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
    constructor (capacity_si, initial_mass_si) {
        this.capacity_si = capacity_si;
        this.mass_si = initial_mass_si;

        this.volume_of_propellant_left_si = this.capacity_si;
    }

    hasPropellant (volume_si) {
        if(this.volume_of_propellant_left_si >= volume_si) {
            return true;
        } else {
            return false;
        }
    }

    consumePropellant (volume_si) {
        this.volume_of_propellant_left_si -= volume_si;

        if(this.volume_of_propellant_left_si <= 0) {
            this.volume_of_propellant_left_si = 0;
        }
    }

    draw () {
        text(`Propellant Left: ${this.volume_of_propellant_left_si.toFixed(2)} m^3`, 10, 20);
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

        this.booster_on = false;
        this.propllantTank = new PropellantTank(PROPELLANT_TANK_CAPACITY_SI, INITIAL_PROPELLANT_MASS_SI);

        this.image = image;
    }

    draw() {
        let frameTime = deltaTime / 1000;

        if(keyIsDown(UP_ARROW)) {
            this.booster_on = true;
        } else {
            this.booster_on = false;
        }

        if(!this.collided_with_ground()) {
            this.force_y_si = ROCKET_MASS_SI * GRAVITATIONAL_ACCELERATION_SI;
            if(this.booster_on) {
                this.force_y_si += BOOSTER_FORCE_SI;
            }
        } else {
            this.velocity_y_si = 0;
            
            if(this.booster_on) {
                this.force_y_si = BOOSTER_FORCE_SI;
            } else {
                this.force_y_si = 0;
            }

            this.y = height - ROCKET_HEIGHT;
        }

        this.velocity_x_si += (this.force_x_si / ROCKET_MASS_SI) * frameTime;
        this.velocity_y_si += (this.force_y_si / ROCKET_MASS_SI) * frameTime;

        this.x += this.velocity_x_si * SCALING.pixelsPerMetreX;
        this.y += this.velocity_y_si * SCALING.pixelsPerMetreY;

        imageMode(CORNER);
        image(this.image, this.x, this.y, ROCKET_WIDTH, ROCKET_HEIGHT);
    }

    collided_with_ground() {
        if(this.y + ROCKET_HEIGHT >= height) {
            return true;
        } else {
            return false;
        }
    }

    drawPropellantTank() {
        this.propllantTank.draw();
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

    ROCKET = new Rocket(width / 2, height - ROCKET_HEIGHT, ROCKET_IMAGE);
}

// Runs continuously in a loop
function draw() {
    background(240);

    ROCKET.draw();
    ROCKET.drawPropellantTank();
}
