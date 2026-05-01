import React, { useState, useEffect, useRef } from "react";
import { supabase, logActivity } from "../../../../utils/supabase";

// This component handles the interactive chat session between users.
// It uses Supabase for message storage and real-time updates.
const ChatInterface = ({ friend, onBack }: { friend: any, onBack: () => void }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [user, setUser] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to the bottom of the chat when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);
    };
    fetchUser();
  }, []);

  useEffect(() => {
    if (!user || !friend) return;

    // 1. Create the channel for this specific private chat
    const channelId = [user.id, friend.id].sort().join('-');
    const channel = supabase.channel(`chat:${channelId}`);

    // 2. Set up Realtime listeners BEFORE calling subscribe()
    channel
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `receiver_id=eq.${user.id}` 
        },
        async (payload) => {
          if (payload.new.sender_id === friend.id) {
            setMessages((prev) => [...prev, payload.new]);
          }
        }
      );

    // 3. Now call subscribe()
    channel.subscribe();

    // 4. Fetch initial message history
    const fetchHistory = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${friend.id}),and(sender_id.eq.${friend.id},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true })
        .limit(50);

      if (data) setMessages(data);
    };

    fetchHistory();

    // 5. Cleanup: Use removeChannel for a more thorough cleanup
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, friend?.id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !friend) return;

    const messageContent = newMessage.trim();
    setNewMessage(""); 

    const { data, error } = await supabase.from('messages').insert([
      {
        content: messageContent,
        sender_id: user.id,
        receiver_id: friend.id,
      },
    ]).select().single();

    if (error) {
      console.error("Error sending message:", error.message);
      alert("Failed to send message.");
    } else if (data) {
      setMessages((prev) => [...prev, data]);
      await logActivity(user.id, "chat_message_sent", { receiver_id: friend.id });
    }
  };

  if (!friend) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500 mb-4">No friend selected for chat.</p>
        <button 
          onClick={onBack}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
        >
          Back to Friends
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto">
      {/* Header */}
      <header className="flex items-center gap-4 p-4 border-b border-gray-100 bg-white sticky top-0 z-10">
        <button 
          onClick={onBack} 
          className="p-2 hover:bg-gray-100 rounded-full transition text-slate-600"
          title="Back to Friends"
        >
          ←
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
            {friend.username[0].toUpperCase()}
          </div>
          <h3 className="font-semibold text-slate-800">Chat with {friend.username}</h3>
        </div>
      </header>
      
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
            <p>No messages yet.</p>
            <p className="text-sm">Say hi to {friend.username}! 👋</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.sender_id === user?.id;
            return (
              <div 
                key={msg.id || index} 
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className={`max-w-[85%] sm:max-w-[70%] p-3 rounded-2xl shadow-sm break-words ${
                  isMe 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-white text-slate-800 rounded-tl-none border border-gray-100'
                }`}>
                  {msg.content}
                </div>
                <span className="text-[10px] text-slate-400 mt-1 px-1">
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-100 flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 p-3 bg-slate-100 rounded-xl border-none focus:ring-2 focus:ring-indigo-500 outline-none transition text-sm"
        />
        <button 
          type="submit" 
          disabled={!newMessage.trim()}
          className={`px-6 py-2 rounded-xl font-semibold transition-all ${
            newMessage.trim() 
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md' 
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          Send
        </button>
      </form>
    </div>
  );
};

export default ChatInterface;