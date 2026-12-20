/**
 * Returns a random float between a min and max
 * 
 * @param min
 * @param max 
 */
export function randomFloat(min: number, max: number)
{
    return Math.random() * (max - min) + min;
}

/**
 * Returns a random float between a min and max
 * 
 * @param min
 * @param max 
 */
export function randomInt(min: number, max: number)
{
    min = Math.ceil(min);
    max = Math.floor(max);

    return Math.floor(Math.random() * (max - min + 1)) + min;
}