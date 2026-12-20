import { ButtonData } from "./button-data";

/**
 * A popup window that displays content and buttons to the player.
 */
export class PopupWindow
{
    /** All the buttons added to the window. */
    buttonDatas: ButtonData[] = [];

    /**
     * @param content The text to be displayed on the window.
     */
    constructor(public content: string = "")
    {

    }

    /**
     * Adds one or more buttons to the window.
     * 
     * @param buttonData The buttons to add.
     * 
     * @returns The popup window for chaining.
     */
    addButton(...buttonData: ButtonData[])
    {
        this.buttonDatas.push(...buttonData);
        return this;
    }
}