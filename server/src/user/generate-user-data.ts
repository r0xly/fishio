import { UserData } from "./user-data";

/** The quanity of guest users created. */
let guestsCreated = 0;

/**
 * Generates a temporary UserData object for an unauthenticated Player.
 * 
 * @param displayName
 */
export function generateGuestUserData(displayName: string)
{
    const user: UserData =
    {
        displayName: displayName,
        userId: `guest-${guestsCreated}`,
        guest: true,
    } 

    guestsCreated += 1;

    return user;
}