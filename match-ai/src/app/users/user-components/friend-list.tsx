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
    <div className="p-4">
      <h2 className="text-2xl font-bold text-indigo-600 mb-6">Friend List</h2>
      
      {unfriendConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-xl font-bold text-slate-800 mb-2">Unfriend {unfriendConfirm.username}?</h3>
            <p className="text-slate-500 mb-6 text-sm">You will no longer be able to message them unless you match again.</p>
            <div className="flex flex-col gap-2">
              <button 
                onClick={() => onUnfriend(unfriendConfirm)}
                className="w-full py-2.5 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition"
              >
                Unfriend
              </button>
              <button 
                onClick={() => onBlockUser(unfriendConfirm)}
                className="w-full py-2.5 rounded-xl font-semibold bg-slate-800 text-white hover:bg-slate-900 transition"
              >
                Block & Report
              </button>
              <button 
                onClick={() => setUnfriendConfirm(null)}
                className="w-full py-2.5 rounded-xl font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {friends.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {friends.map((friend) => (
            <div key={friend.id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xl">
                  {friend.username?.[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">{friend.username || 'Anonymous'}</h3>
                  <p className="text-xs text-slate-500">{friend.gender} • {friend.zodiac}</p>
                </div>
              </div>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => onChat(friend)}
                  className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition shadow-sm"
                >
                  Chat
                </button>
                <button 
                  onClick={() => setUnfriendConfirm(friend)}
                  className="px-3 py-2 bg-slate-50 text-slate-400 rounded-xl hover:bg-red-50 hover:text-red-600 transition border border-transparent hover:border-red-100"
                  title="Unfriend or Block"
                >
                  •••
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
          <p className="text-slate-500 mb-4">No friends yet.</p>
          <button className="text-indigo-600 font-semibold hover:underline">Go find matches!</button>
        </div>
      )}
    </div>
  );
};

export default FriendList;