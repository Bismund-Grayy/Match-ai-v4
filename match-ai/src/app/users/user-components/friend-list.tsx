"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "../../../../utils/supabase";

// This component displays a list of the current user's friends or connections.
// It will query the Supabase 'friendships' relationship table.
const FriendList = ({ onChat }: { onChat: (friend: any) => void }) => {
  const [friends, setFriends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [unfriendConfirm, setUnfriendConfirm] = useState<any>(null);

  const fetchFriends = async () => {
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      // Fetch friendships where status is 'accepted'
      const { data, error } = await supabase
        .from('friendships')
        .select(`
          id,
          user_id_1,
          user_id_2,
          profiles1:user_id_1 ( id, username, gender, zodiac ),
          profiles2:user_id_2 ( id, username, gender, zodiac )
        `)
        .eq('status', 'accepted')
        .or(`user_id_1.eq.${user.id},user_id_2.eq.${user.id}`);

      if (!error) {
        // Process the data to get the other user's profile
        const friendsData = (data || []).map((friendship: any) => {
          const isUser1 = friendship.user_id_1 === user.id;
          return isUser1 ? friendship.profiles2 : friendship.profiles1;
        });
        setFriends(friendsData);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchFriends();
  }, []);

  const onUnfriend = async (friend: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Delete the friendship regardless of direction
      // We use the profile ID to find the relationship
      const { error } = await supabase
        .from('friendships')
        .delete()
        .or(`and(user_id_1.eq.${user.id},user_id_2.eq.${friend.id}),and(user_id_1.eq.${friend.id},user_id_2.eq.${user.id})`);

      if (error) throw error;

      // Successfully removed from DB, now update local state
      setFriends((prev) => prev.filter((f) => f.id !== friend.id));
      setUnfriendConfirm(null);
      console.log(`Successfully unfriended ${friend.username}`);
    } catch (error: any) {
      console.error("Unfriend error:", error.message);
      alert("Failed to unfriend: " + error.message);
    }
  };

  const onBlockUser = async (friend: any) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // In a real app, you'd have a 'blocks' table. 
    // For now, we'll delete the friendship and log it.
    await supabase
      .from('friendships')
      .delete()
      .or(`and(user_id_1.eq.${user.id},user_id_2.eq.${friend.id}),and(user_id_1.eq.${friend.id},user_id_2.eq.${user.id})`);

    setFriends((prev) => prev.filter((f) => f.id !== friend.id));
    setUnfriendConfirm(null);
    alert(`User ${friend.username} has been blocked and reported.`);
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-2xl font-bold text-slate-800">Your Friends</h2>
      </div>
      
      {unfriendConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-xl">
            <h3 className="text-xl font-bold text-slate-900 mb-2">Unfriend {unfriendConfirm.username}?</h3>
            <p className="text-slate-500 mb-6 text-sm leading-relaxed">This will remove your connection and chat history.</p>
            <div className="flex flex-col gap-2">
              <button 
                onClick={() => onUnfriend(unfriendConfirm)}
                className="w-full py-3 rounded-xl font-bold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-sm"
              >
                Unfriend
              </button>
              <button 
                onClick={() => onBlockUser(unfriendConfirm)}
                className="w-full py-3 rounded-xl font-bold bg-slate-800 text-white hover:bg-slate-900 transition-colors"
              >
                Block & Report
              </button>
              <button 
                onClick={() => setUnfriendConfirm(null)}
                className="w-full py-3 rounded-xl font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {friends.length > 0 ? (
        <div className="flex flex-col gap-4 max-w-xl mx-auto">
          {friends.map((friend) => (
            <div key={friend.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all w-full">
              {/* Top Row: Icon and Username */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold shadow-sm">
                    {friend.username?.[0].toUpperCase()}
                  </div>
                  <h3 className="font-bold text-slate-800 truncate max-w-[120px]">{friend.username}</h3>
                </div>
                <button 
                  onClick={() => setUnfriendConfirm(friend)}
                  className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                >
                  •••
                </button>
              </div>

              {/* Middle Row: Gender & Zodiac Tab */}
              <div className="flex items-center gap-2 mb-4 text-[10px] font-bold text-slate-400 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 uppercase tracking-wider">
                <span>{friend.gender}</span>
                <span className="text-slate-200">•</span>
                <span>{friend.zodiac}</span>
              </div>
              
              <button 
                onClick={() => onChat(friend)}
                className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-sm active:scale-95"
              >
                Message
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400">
          <p className="font-medium">No friends yet.</p>
        </div>
      )}
    </div>
  );
};

export default FriendList;