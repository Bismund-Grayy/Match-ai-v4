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
    <div className="flex flex-col h-[calc(100vh-12rem)] max-w-4xl mx-auto bg-white rounded-[2rem] overflow-hidden border border-slate-100 shadow-xl shadow-slate-200/50">
      {/* 👤 Header */}
      <header className="flex items-center justify-between px-8 py-6 border-b border-slate-50 bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-5">
          <button 
            onClick={onBack} 
            className="group p-3 hover:bg-slate-100 rounded-2xl transition-all text-slate-400 hover:text-indigo-600 active:scale-90"
            title="Back to Friends"
          >
            <span className="text-xl font-bold">←</span>
          </button>
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white text-xl font-black shadow-lg shadow-indigo-100">
                {friend.username[0].toUpperCase()}
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-4 border-white rounded-full"></div>
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg leading-tight">{friend.username}</h3>
              <p className="text-green-500 text-xs font-bold uppercase tracking-wider">Online</p>
            </div>
          </div>
        </div>
        
        <button className="p-3 text-slate-300 hover:text-slate-600 transition-colors">
          <span className="text-2xl">⋮</span>
        </button>
      </header>
      
      {/* 💬 Messages Container */}
      <div className="flex-1 overflow-y-auto px-8 py-10 space-y-8 bg-slate-50/30">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
            <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 font-black text-2xl animate-bounce">
              HI
            </div>
            <div>
              <p className="text-slate-900 font-black text-xl">Start the conversation!</p>
              <p className="text-slate-400 font-medium text-sm mt-1">Break the ice with {friend.username}</p>
            </div>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.sender_id === user?.id;
            const showTime = index === 0 || 
              new Date(msg.created_at).getTime() - new Date(messages[index-1].created_at).getTime() > 300000;

            return (
              <div key={msg.id || index} className="space-y-2">
                {showTime && (
                  <div className="flex justify-center my-6">
                    <span className="px-4 py-1 bg-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-widest rounded-full">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
                <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                  <div className={`group relative max-w-[80%] sm:max-w-[65%] px-6 py-4 rounded-[2rem] shadow-sm ${
                    isMe 
                      ? 'bg-indigo-600 text-white rounded-tr-none shadow-indigo-100' 
                      : 'bg-white text-slate-800 rounded-tl-none border border-slate-100 shadow-slate-100'
                  }`}>
                    <p className="text-[15px] leading-relaxed font-medium">{msg.content}</p>
                    <span className={`absolute bottom-2 ${isMe ? '-left-12' : '-right-12'} opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-slate-400 font-bold`}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ⌨️ Input Area */}
      <div className="p-6 bg-white border-t border-slate-50">
        <form onSubmit={handleSendMessage} className="relative flex items-center gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={`Message ${friend.username}...`}
              className="w-full pl-6 pr-14 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-indigo-100 focus:bg-white focus:ring-4 focus:ring-indigo-50/50 outline-none transition-all text-[15px] font-medium placeholder:text-slate-400"
            />
            <button 
              type="button"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-300 hover:text-indigo-600 transition-all active:scale-90"
            >
              MSG
            </button>
          </div>
          <button 
            type="submit" 
            disabled={!newMessage.trim()}
            className={`p-4 rounded-2xl transition-all duration-300 active:scale-90 ${
              newMessage.trim() 
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700' 
                : 'bg-slate-100 text-slate-300 cursor-not-allowed'
            }`}
          >
            <svg className="w-6 h-6 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;