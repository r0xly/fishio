import { Game } from "../game";

/**
 * Handles all keyboard and pointer input for the local player.
 */
export class InputController
{
    /** A set of all keys that are currently pressed down. */
    private keysDown = new Set();

    /** The current horizontal input axis. -1 for left, +1 for right, 0 for none. */
    private horizontalAxis = 0;

    /** The current vertical input axis. -1 for up, +1 for down, 0 for none. */
    private verticalAxis = 0;

    /** The current state of the pointer. */
    pointer = 
    { 
        x: 0, 
        y: 0, 
        down: false 
    }

    constructor(game: Game)
    {
        const app = game.pixi;

        app.stage.addEventListener("pointermove", ({ globalX, globalY }) => 
        {
            this.pointer.x = globalX;
            this.pointer.y = globalY;
        });

        app.stage.addEventListener("pointerdown", (event) => 
        {
            this.pointer.down = true;
        });

        app.stage.addEventListener("pointerup", (event) => 
        {
            this.pointer.down = false;
        });

        window.addEventListener("keyup", ({ key })=>
        {
            this.keysDown.delete(key);

            if (key === "w")
                this.verticalAxis = this.keysDown.has("s") ? 1 : 0;
            else if (key === "d")
                this.horizontalAxis = this.keysDown.has("a") ? -1 : 0;
            else if (key === "a")
                this.horizontalAxis = this.keysDown.has("d") ? 1 : 0;
            else if (key === "s")
                this.verticalAxis = this.keysDown.has("w") ? -1 : 0;
        });

        window.addEventListener("contextmenu", (event) => 
        {
            event.preventDefault();
        });

        window.addEventListener("keydown", ({ key }) => 
        {
            this.keysDown.add(key);

            if (key === "w")
                this.verticalAxis = -1;
            else if (key === "s")
                this.verticalAxis = 1;
            else if (key === "a")
                this.horizontalAxis = -1;
            else if (key === "d")
                this.horizontalAxis = 1;
        });
    }

    /**
     * Checks whether a key is currently pressed down.
     * 
     * @param key The key to check.
     * 
     * @returns True if the key is pressed down.
     */
    isKeyDown(key: string)
    {
        return this.keysDown.has(key);
    }

    /**
     * @returns The current horizontal input axis (-1 to 1).
     */
    getHorizontalAxis()
    {
        return this.horizontalAxis;
    }

    /**
     * @returns The current vertical input axis (-1 to 1).
     */
    getVerticalAxis()
    {
        return this.verticalAxis;
    }
}