/**
 * Data for a button to be displayed in a popup window.
 */
export class ButtonData
{
    /**
     * @param content The text to be displayed on the button.
     * @param onclick The function to be ran when the button is activated.
     */
    constructor(public content: string = "", public onclick: () => void = () => {})
    {

    }
}