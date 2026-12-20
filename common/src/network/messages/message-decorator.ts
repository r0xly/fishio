import { BaseMessage } from "./base-message";
import { MessageId } from "./message-id";

/** A mapping of a message id to the message class associated with it. Used when parsing and deserializing received messages. */
export const messageRegistry: Record<string, any> = {};

/**
 * A decorator that registers a message class to the message registry under the given message id and automatically sets its `messageId` field.
 * 
 * @param messageId The message id the class is being registered under.
 */
export const Message = (messageId: MessageId) => 
{
    return <T extends { new(...args: any[]): {} }>(constructor: T) => 
    {
        messageRegistry[messageId] = constructor;

        return class extends constructor 
        {
            constructor(...args: any[]) 
            {
                super(...args);
                (this as any).messageId = messageId;
            }
        };
    };
};

//export const Message = () =>
//{
    //return (constructor: any) =>
    //{
        //messageRegistry[constructor.messageId] = constructor;
    //}
//} 
