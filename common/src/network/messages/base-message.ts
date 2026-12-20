import { MessageId } from "./message-id";

/**
 * The base template for Message classes for both Server and Client messages. 
 */
export abstract class BaseMessage
{
    /** A unique identifier for the message. This will be automatically set by the message decorator. */    
    messageId: MessageId;

    /** Converts the message into a bit stream. */
    abstract serialize(): ArrayBuffer;

    /**
     * Constructs a message object using a buffer. If there is incomplete or missing data, this method will throw a message deserialization exception. 
     * 
     * @param buffer A buffer containing the serialized data of the message
     */
    static deserialize(buffer: ArrayBuffer): BaseMessage
    {
        throw new Error(`Could not deserialize ${BaseMessage.name}. Method not implemented.`)
    }
}

