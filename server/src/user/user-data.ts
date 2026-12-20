/** Data associated with a connected user. */
export interface UserData 
{
    /** The name displayed by the player. */
    displayName: string,

    /** A unqiue 18 character identifier for the user.  */
    userId: string,

    /** True if the User is playing unauthenticated.  */
    guest: boolean,
}