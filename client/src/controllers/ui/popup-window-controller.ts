import { PopupWindow } from "./popup-window";

/** A flex container that holds the popup window element. When the popup is not visisble, the display is set to none. */
const popupContainer = document.getElementById("popup-window-container") as HTMLDivElement;

/** The popup window div. */
const popupWindow = document.getElementById("popup-window") as HTMLDivElement;

/** A paragraph element containing the text to be dispalyed on the popup window. */
const popupText = document.getElementById("popup-text") as HTMLParagraphElement;

/** A div containg all the buttons in the popup window. */
const popupButtonsContainer = document.getElementById("popup-buttons-container") as HTMLDivElement;

/**
 * Controls the popup window elements in the DOM.
 */
export class PopupWindowController
{
    /** Whether a popup window is currently visible. */
    private windowVisible = false;

    constructor()
    {

    }

    /**
     * Shows a popup window. Warning: this popup will blur the entire screen and should only be used for displaying important information.
     * 
     * @param window The popup window data.
     */
    showWindow(window: PopupWindow)
    {
        if (this.windowVisible === true)
        {
            this.clearWindow();
        }

        popupContainer.style.display = "flex";
        popupText.innerHTML = window.content;
        
        for (const buttonData of window.buttonDatas)
        {
            const buttonElement = document.createElement("button");
            buttonElement.innerHTML = buttonData.content;
            buttonElement.onclick = buttonData.onclick;

            popupButtonsContainer.appendChild(buttonElement);
        }
    }

    /**
     * Hides the popup window and removes all of its buttons.
     */
    clearWindow()
    {
        const buttons = popupButtonsContainer.querySelectorAll("button");

        for (const button of buttons)
        {
            button.remove();
        }

        popupContainer.style.display = "none";
        this.windowVisible = false;
    }
}