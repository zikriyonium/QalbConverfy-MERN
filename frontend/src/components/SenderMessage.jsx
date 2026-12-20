import ChatBubble from './ChatBubble'

export default function SenderMessage(props) {
  return <ChatBubble {...props} mine />
}
