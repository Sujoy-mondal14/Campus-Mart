import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function FloatingChatButton() {
  const { unreadChats } = useAuth();

  return (
    <Link
      to="/chat"
      aria-label="Open campus chat"
      className="fixed bottom-6 right-6 z-30 flex items-center gap-2 px-4 py-3 rounded-full bg-black text-white border-2 border-blue-600 shadow-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600"
    >
      <MessageCircle className="w-5 h-5 text-blue-400" />
      <span className="text-sm font-semibold">Chat</span>
      {unreadChats > 0 && (
        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
          {unreadChats > 99 ? '99+' : unreadChats}
        </span>
      )}
    </Link>
  );
}
