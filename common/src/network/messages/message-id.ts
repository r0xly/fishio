export const enum MessageId 
{
    undefined,

    /**
     * Client to Server.
     */
    setPlayerLocation,

    claimCollectable,

    eatAgent,
    eatPlayer,

    respawn,

    sprintTick,

    
    /**
     * Server to client.
     */
    playersData,
    playerJoined,
    playerLeft,

    syncHumanoids,
    humanoidAdded,
    humanoidRemoved,

    collectablesData,
    collectableAdded,
    collectableRemoved,

    agentsData,
    agentSpawned,
    agentDespawned,
    agentPositions,
}