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

    requestAgentData,

    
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
    agentData,
    agentAdded,
    agentRemoved,
    syncAgentPositions,
}