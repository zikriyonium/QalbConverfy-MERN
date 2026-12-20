import ChatBubble from './ChatBubble'

export default function ReceiverMessage({ message, onReact }) {
  return <ChatBubble message={message} onReact={onReact} />
}
